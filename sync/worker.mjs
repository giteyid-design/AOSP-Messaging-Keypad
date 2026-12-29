import { page, browserScript } from "./pairing-web.mjs";
import { manifest, appIcon, serviceWorker } from "./pwa.mjs";

const headers = {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self'; connect-src 'self'; img-src 'self' blob:; manifest-src 'self'; worker-src 'self'; media-src blob:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Frame-Options":"DENY","Permissions-Policy":"camera=(), microphone=(), geolocation=()"};
const json = (body,status=200) => Response.json(body,{status,headers});
const error = (status,message) => json({error:message},status);
const valid = (x,n=43) => typeof x==="string" && x.length===n && /^[A-Za-z0-9_-]+$/.test(x);
const now = () => Math.floor(Date.now()/1000);
let lastMaintenance=-1;
async function hash(s) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))), b=>b.toString(16).padStart(2,"0")).join("");
}
async function equal(a,b) {
  const x=await hash(a), y=await hash(b);
  let diff=0; for(let i=0;i<x.length;i++) diff|=x.charCodeAt(i)^y.charCodeAt(i);
  return diff===0;
}
async function body(request, max=4096) {
  if (!(request.headers.get("Content-Type")||"").startsWith("application/json")) throw 415;
  const reader=request.body?.getReader(); if(!reader) throw 400;
  let length=0; const chunks=[];
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>max){await reader.cancel();throw 413;}chunks.push(value);}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=="object"||Array.isArray(data))throw 400;return data;}catch{throw 400;}
}
async function auth(request,env) {
  const token=(request.headers.get("Authorization")||"").replace(/^Bearer /,"");
  if(!valid(token)) return null;
  return env.DB.prepare("SELECT id,kind,name FROM linked_devices WHERE token_hash=? AND revoked_at IS NULL").bind(await hash(token)).first();
}
export default {
 async fetch(request,env) {
  const url=new URL(request.url), path=url.pathname, method=request.method;
  try {
   if(method==="GET" && path==="/health"){
    await env.DB.prepare("SELECT 1 AS ok").first();
    return json({status:"ok",phase:"encrypted-sms",syncEnabled:true});
   }
   if(method==="GET" && path==="/") return new Response(page,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
   if(method==="GET" && path==="/pairing.js") return new Response(browserScript,{headers:{...headers,"Content-Type":"text/javascript; charset=utf-8"}});
   if(method==="GET" && path==="/manifest.webmanifest")return new Response(JSON.stringify(manifest),{headers:{...headers,"Content-Type":"application/manifest+json"}});
   if(method==="GET" && path==="/sw.js")return new Response(serviceWorker,{headers:{...headers,"Content-Type":"text/javascript; charset=utf-8","Service-Worker-Allowed":"/"}});
   if(method==="GET" && (path==="/icon-192.png"||path==="/icon-512.png"))return new Response(appIcon(path),{headers:{...headers,"Content-Type":"image/png","Cache-Control":"public, max-age=86400"}});
   if(!path.startsWith("/api/"))return error(404,"Not found");
   if(request.headers.has("Origin") && request.headers.get("Origin")!==url.origin)return error(403,"Origin denied");
   if(method==="POST" && path==="/api/enroll"){
    if(!valid(env.OWNER_SETUP_SECRET,64) || !/^[a-f0-9]{64}$/.test(env.OWNER_SETUP_SECRET))return error(503,"Owner enrollment is not configured");
    const b=await body(request);
    if(typeof b.setup!=="string"||b.setup.length!==64||!await equal(b.setup,env.OWNER_SETUP_SECRET)||!valid(b.token))return error(403,"Enrollment denied");
    const digest=await hash(b.token);
    await env.DB.prepare("INSERT OR IGNORE INTO linked_devices(id,kind,name,token_hash,created_at) VALUES('phone','phone','Sonim',?,?)").bind(digest,now()).run();
    const owner=await env.DB.prepare("SELECT token_hash FROM linked_devices WHERE id='phone' AND revoked_at IS NULL").first();
    return owner&&owner.token_hash===digest?json({id:"phone"}):error(409,"Phone already enrolled");
   }
   if(method==="POST" && path==="/api/pair/redeem"){
    const b=await body(request);
    if(!valid(b.ticket,22)||!valid(b.token)||typeof b.name!=="string"||b.name.length<1||b.name.length>60)return error(400,"Invalid pairing request");
    const ticket=await hash(b.ticket), token=await hash(b.token), id=crypto.randomUUID();
    // Unique ticket_hash plus a single conditional INSERT makes concurrent redemption single-use.
    const inserted=await env.DB.prepare("INSERT OR IGNORE INTO linked_devices(id,kind,name,token_hash,ticket_hash,created_at) SELECT ?,'browser',?,?,ticket_hash,? FROM pairing_tickets WHERE ticket_hash=? AND expires_at>? AND EXISTS(SELECT 1 FROM linked_devices WHERE id='phone' AND revoked_at IS NULL)").bind(id,b.name,token,now(),ticket,now()).run();
    if(!inserted.meta.changes){
      const same=await env.DB.prepare("SELECT id FROM linked_devices WHERE ticket_hash=? AND token_hash=? AND revoked_at IS NULL").bind(ticket,token).first();
      return same?json({id:same.id}):error(403,"Pairing code expired or used");
    }
    return json({id});
   }
   const device=await auth(request,env);
   if(!device)return error(401,"Not linked");
   if(method==="GET"&&path==="/api/diagnostics"){
    const storage=await env.DB.prepare("SELECT used FROM mms_budget WHERE id=1").first();
    const state=await env.DB.prepare("SELECT last_upload FROM sms_sync_state WHERE id=1").first();
    const presence=await env.DB.prepare("SELECT last_seen,remote_enabled FROM phone_presence WHERE id=1").first();
    return json({used:storage?.used||0,capacity:268435456,lastUpload:state?.last_upload||null,lastSeen:presence?.last_seen||null,remoteEnabled:!!presence?.remote_enabled});
   }
   if(method==="GET"&&path==="/api/session")return json({id:device.id,kind:device.kind,name:device.name,syncEnabled:true});
   if(method==="GET"&&path==="/api/read"){
    const raw=url.searchParams.get("after")||"0";
    if(!/^\d{1,15}$/.test(raw))return error(400,"Invalid cursor");
    const rows=await env.DB.prepare("SELECT seq,record_id,is_read FROM message_read_state WHERE seq>? ORDER BY seq LIMIT 200").bind(Number(raw)).all();
    return json({records:rows.results});
   }
   if(method==="POST"&&path==="/api/read"){
    const b=await body(request,20000);
    if(!Array.isArray(b.records)||b.records.length>100||b.records.some(r=>!r||!valid(r.id)||typeof r.read!=="boolean"||(device.kind==="browser"&&!r.read)))return error(400,"Invalid read receipts");
    if(!b.records.length)return json({ok:true});
    const browser=device.kind==="browser";
    await env.DB.batch(b.records.map(r=>env.DB.prepare(
     "INSERT INTO message_read_state(record_id,is_read,phone_pending) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM encrypted_sms WHERE record_id=?) AND NOT EXISTS(SELECT 1 FROM message_read_state WHERE record_id=? AND (is_read=1 OR is_read=?)) ON CONFLICT(record_id) DO UPDATE SET seq=excluded.seq,is_read=excluded.is_read,phone_pending=excluded.phone_pending WHERE message_read_state.is_read=0 AND excluded.is_read=1"
    ).bind(r.id,r.read?1:0,browser?1:0,r.id,r.id,r.read?1:0)));
    const accepted=[];
    for(let i=0;i<b.records.length;i+=50){
      const ids=b.records.slice(i,i+50).map(r=>r.id);
      const found=await env.DB.prepare("SELECT record_id FROM message_read_state WHERE record_id IN ("+ids.map(()=>"?").join(",")+")").bind(...ids).all();
      accepted.push(...found.results.map(r=>r.record_id));
    }
    return json({ok:true,accepted});
   }
   if(method==="GET"&&path==="/api/sms"){
    const raw=url.searchParams.get("after")||"0";
    if(!/^\d{1,15}$/.test(raw))return error(400,"Invalid cursor");
    const rows=await env.DB.prepare("SELECT seq,record_id,ciphertext FROM encrypted_sms WHERE seq>? ORDER BY seq LIMIT 100").bind(Number(raw)).all();
    const state=await env.DB.prepare("SELECT last_upload FROM sms_sync_state WHERE id=1").first();
    return json({records:rows.results,lastUpload:state?.last_upload||null});
   }
   if(method==="GET"&&path==="/api/outbox"){
    const presence=await env.DB.prepare("SELECT last_seen,remote_enabled FROM phone_presence WHERE id=1").first();
    if(device.kind!=="browser")return error(403,"Browser required");
    const rows=await env.DB.prepare("SELECT o.id,o.state,o.created_at,o.updated_at,o.ciphertext,r.status AS receipt FROM sms_outbox o LEFT JOIN outbox_receipts r ON r.command_id=o.id WHERE o.device_id=? ORDER BY o.created_at DESC LIMIT 8").bind(device.id).all();
    const capability=await env.DB.prepare("SELECT multi_mms FROM phone_capabilities WHERE id=1").first();
    return json({multiMms:!!capability?.multi_mms,commands:rows.results,online:!!presence&&presence.last_seen>now()-120,enabled:!!presence?.remote_enabled});
   }
   if(method==="POST"&&path==="/api/outbox/chunk"){
    if(device.kind!=="browser")return error(403,"Browser required");
    const b=await body(request,100000);
    if(!valid(b.id,22)||!Number.isInteger(b.idx)||b.idx<0||b.idx>19||typeof b.data!=="string"||b.data.length<40||b.data.length>87500||!/^[A-Za-z0-9_-]+$/.test(b.data))return error(400,"Invalid outgoing chunk");
    const presence=await env.DB.prepare("SELECT remote_enabled FROM phone_presence WHERE id=1").first();
    if(!presence?.remote_enabled)return error(409,"Desktop sending disabled");
    const part=await hash("outgoing:"+device.id+":"+b.id);
    const existing=await env.DB.prepare("SELECT state FROM sms_outbox WHERE id=? AND device_id=?").bind(b.id,device.id).first();
    if(existing&&existing.state!=="queued"){const saved=await env.DB.prepare("SELECT ciphertext FROM mms_chunks WHERE part_id=? AND idx=?").bind(part,b.idx).first();return saved?.ciphertext===b.data?json({ok:true}):error(409,"Command already processed");}
    await env.DB.batch([
      env.DB.prepare("INSERT INTO outgoing_attachment_gc(part_id,command_id,device_id,touched_at) VALUES(?,?,?,?) ON CONFLICT(part_id) DO UPDATE SET touched_at=excluded.touched_at").bind(part,b.id,device.id,now()),
      env.DB.prepare("INSERT INTO mms_chunks(part_id,idx,ciphertext) VALUES(?,?,?) ON CONFLICT(part_id,idx) DO NOTHING").bind(part,b.idx,b.data)
    ]);
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/outbox"){
    if(device.kind!=="browser")return error(403,"Browser required");
    const b=await body(request,12000);
    if(!valid(b.id,22)||typeof b.data!=="string"||b.data.length<40||b.data.length>10000||!/^[A-Za-z0-9_-]+$/.test(b.data))return error(400,"Invalid encrypted command");
    const prior=await env.DB.prepare("SELECT device_id,state,ciphertext FROM sms_outbox WHERE id=?").bind(b.id).first();
    if(prior)return prior.device_id===device.id&&prior.ciphertext===b.data?json({id:b.id,state:prior.state}):error(409,"Command ID conflict");
    const presence=await env.DB.prepare("SELECT remote_enabled FROM phone_presence WHERE id=1").first();
    if(!presence?.remote_enabled)return error(409,"Enable desktop sending on the phone first");
    const inserted=await env.DB.prepare("INSERT OR IGNORE INTO sms_outbox(id,device_id,ciphertext,state,created_at,updated_at) SELECT ?,?,?,'queued',?,? WHERE (SELECT count(*) FROM sms_outbox WHERE created_at>?)<100 AND EXISTS(SELECT 1 FROM linked_devices WHERE id=? AND revoked_at IS NULL)").bind(b.id,device.id,b.data,now(),now(),now()-3600,device.id).run();
    return inserted.meta.changes?json({id:b.id,state:"queued"}):error(429,"Send limit reached or device revoked");
   }
   if(method==="GET"&&path==="/api/contacts"){
    const row=await env.DB.prepare("SELECT revision,updated_at FROM contact_snapshot WHERE id=1").first();
    if(!row)return json({revision:null});
    if(url.searchParams.get("revision")===row.revision)return json({revision:row.revision,unchanged:true});
    const full=await env.DB.prepare("SELECT revision,ciphertext,updated_at FROM contact_snapshot WHERE id=1").first();
    return json(full||{revision:null});
   }
   if(method==="GET"&&path==="/api/mms/part"){
    const id=url.searchParams.get("id"), raw=url.searchParams.get("idx");
    if(!valid(id)||!/^\d{1,2}$/.test(raw||"")||Number(raw)>31)return error(400,"Invalid attachment request");
    const row=await env.DB.prepare("SELECT c.ciphertext FROM mms_chunks c JOIN mms_parts p ON p.id=c.part_id WHERE c.part_id=? AND c.idx=? AND c.idx<p.chunks").bind(id,Number(raw)).first();
    return row?json(row):error(404,"Attachment not available");
   }
   if(device.kind!=="phone")return error(403,"Phone authorization required");
   if(method==="GET"&&path==="/api/phone/read"){
    const rows=await env.DB.prepare("SELECT record_id FROM message_read_state WHERE phone_pending=1 ORDER BY seq LIMIT 100").all();
    return json({records:rows.results});
   }
   if(method==="POST"&&path==="/api/phone/read/ack"){
    const b=await body(request,12000);
    if(!Array.isArray(b.ids)||b.ids.length>100||b.ids.some(id=>!valid(id)))return error(400,"Invalid acknowledgements");
    if(b.ids.length)await env.DB.batch(b.ids.map(id=>env.DB.prepare("UPDATE message_read_state SET phone_pending=0 WHERE record_id=? AND phone_pending=1").bind(id)));
    return json({ok:true});
   }
   if(method==="GET"&&path==="/api/phone/outbox/chunk"){
    const id=url.searchParams.get("id"),raw=url.searchParams.get("idx");
    if(!valid(id,22)||!/^\d{1,2}$/.test(raw||"")||Number(raw)>19)return error(400,"Invalid outgoing chunk");
    const command=await env.DB.prepare("SELECT device_id FROM sms_outbox WHERE id=? AND state='claimed'").bind(id).first();
    if(!command)return error(404,"Command unavailable");
    const part=await hash("outgoing:"+command.device_id+":"+id);
    const row=await env.DB.prepare("SELECT ciphertext FROM mms_chunks WHERE part_id=? AND idx=?").bind(part,Number(raw)).first();
    return row?json(row):error(404,"Chunk unavailable");
   }
   if(method==="POST"&&path==="/api/mms/status"){
    const b=await body(request);
    if(!valid(b.id)||!Number.isInteger(b.bytes)||b.bytes<1||b.bytes>2097152)return error(400,"Invalid attachment");
    const chunks=Math.ceil(b.bytes/65536);
    const rows=await env.DB.prepare("SELECT idx FROM mms_chunks WHERE part_id=? AND idx<?").bind(b.id,chunks).all();
    const existing=new Set(rows.results.map(r=>r.idx));
    const missing=[];let required=0;
    for(let i=0;i<chunks;i++)if(!existing.has(i)){missing.push(i);required+=Math.ceil((Math.min(65536,b.bytes-i*65536)+28)*4/3);}
    const budget=await env.DB.prepare("SELECT used FROM mms_budget WHERE id=1").first();
    const remaining=Math.max(0,268435456-budget.used);
    return json({missing,remaining,required,blocked:required>remaining});
   }
   if(method==="POST"&&path==="/api/mms/chunk"){
    const b=await body(request,100000);
    if(!valid(b.id)||!Number.isInteger(b.idx)||b.idx<0||b.idx>31||typeof b.data!=="string"||b.data.length<40||b.data.length>87500||!/^[A-Za-z0-9_-]+$/.test(b.data))return error(400,"Invalid attachment chunk");
    const existing=await env.DB.prepare("SELECT 1 AS ok FROM mms_chunks WHERE part_id=? AND idx=?").bind(b.id,b.idx).first();
    if(!existing)await env.DB.prepare("INSERT INTO mms_chunks(part_id,idx,ciphertext) VALUES(?,?,?) ON CONFLICT(part_id,idx) DO NOTHING").bind(b.id,b.idx,b.data).run();
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/mms/complete"){
    const b=await body(request);
    if(!valid(b.id)||!Number.isInteger(b.chunks)||b.chunks<1||b.chunks>32||!Number.isInteger(b.bytes)||b.bytes<1||b.bytes>2097152||Math.ceil(b.bytes/65536)!==b.chunks)return error(400,"Invalid attachment manifest");
    const count=await env.DB.prepare("SELECT count(*) AS n FROM mms_chunks WHERE part_id=? AND idx<?").bind(b.id,b.chunks).first();
    if(count.n!==b.chunks)return error(409,"Missing chunks");
    await env.DB.prepare("INSERT INTO mms_parts(id,chunks,bytes) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING").bind(b.id,b.chunks,b.bytes).run();
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/contacts"){
    const b=await body(request,800000);
    if(!valid(b.revision)||typeof b.data!=="string"||b.data.length<40||b.data.length>750000||!/^[A-Za-z0-9_-]+$/.test(b.data))return error(400,"Invalid encrypted phonebook");
    await env.DB.prepare("INSERT INTO contact_snapshot(id,revision,ciphertext,updated_at) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,ciphertext=excluded.ciphertext,updated_at=excluded.updated_at").bind(b.revision,b.data,now()).run();
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/contacts/clear"){
    await env.DB.prepare("DELETE FROM contact_snapshot WHERE id=1").run();
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/phone/poll"){
    const b=await body(request);
    if(typeof b.enabled!=="boolean")return error(400,"Invalid state");
    const capability=await env.DB.prepare("SELECT multi_mms FROM phone_capabilities WHERE id=1").first();
    const multi=b.multiMms===true?1:0;
    if(!capability||capability.multi_mms!==multi)await env.DB.prepare("INSERT INTO phone_capabilities(id,multi_mms) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET multi_mms=excluded.multi_mms").bind(multi).run();
    const current=await env.DB.prepare("SELECT last_seen,remote_enabled FROM phone_presence WHERE id=1").first();
    if(!current||current.remote_enabled!==(b.enabled?1:0)||current.last_seen<=now()-60){
      await env.DB.prepare("INSERT INTO phone_presence(id,last_seen,remote_enabled) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen,remote_enabled=excluded.remote_enabled").bind(now(),b.enabled?1:0).run();
    }
    // Maintenance is limited to once per five-minute time bucket per Worker isolate.
    const bucket=Math.floor(now()/300);
    if(lastMaintenance!==bucket){
      await env.DB.batch([
        env.DB.prepare("UPDATE sms_outbox SET state='cancelled',updated_at=? WHERE state='queued' AND (created_at<? OR device_id IN (SELECT id FROM linked_devices WHERE revoked_at IS NOT NULL))").bind(now(),now()-86400),
        env.DB.prepare("UPDATE sms_outbox SET state='unknown',updated_at=? WHERE state='claimed' AND updated_at<?").bind(now(),now()-600),
        env.DB.prepare("DELETE FROM outbox_receipts WHERE command_id IN (SELECT id FROM sms_outbox WHERE created_at<? AND state NOT IN ('queued','claimed'))").bind(now()-604800),
        env.DB.prepare("DELETE FROM sms_outbox WHERE created_at<? AND state NOT IN ('queued','claimed')").bind(now()-604800)
      ]);
      const expired=await env.DB.prepare("SELECT g.part_id FROM outgoing_attachment_gc g LEFT JOIN sms_outbox o ON o.id=g.command_id AND o.device_id=g.device_id WHERE g.touched_at<? AND (o.id IS NULL OR o.state IN ('submitted','failed','unknown','cancelled')) AND NOT EXISTS(SELECT 1 FROM mms_parts WHERE id=g.part_id) LIMIT 20").bind(now()-172800).all();
      for(const g of expired.results){
        await env.DB.batch([
          env.DB.prepare("DELETE FROM mms_chunks WHERE part_id=? AND EXISTS(SELECT 1 FROM outgoing_attachment_gc WHERE part_id=? AND touched_at<?) AND NOT EXISTS(SELECT 1 FROM sms_outbox o JOIN outgoing_attachment_gc g ON o.id=g.command_id AND o.device_id=g.device_id WHERE g.part_id=? AND o.state IN ('queued','claimed')) AND NOT EXISTS(SELECT 1 FROM mms_parts WHERE id=?)").bind(g.part_id,g.part_id,now()-172800,g.part_id,g.part_id),
          env.DB.prepare("DELETE FROM outgoing_attachment_gc WHERE part_id=? AND NOT EXISTS(SELECT 1 FROM mms_chunks WHERE part_id=?)").bind(g.part_id,g.part_id)
        ]);
      }
      lastMaintenance=bucket;
    }
    if(!b.enabled)return json({commands:[]});
    const rows=await env.DB.prepare("SELECT id,device_id,ciphertext FROM sms_outbox WHERE state='queued' AND created_at>? AND EXISTS(SELECT 1 FROM linked_devices WHERE id=sms_outbox.device_id AND revoked_at IS NULL) ORDER BY created_at LIMIT 5").bind(now()-86400).all();
    return json({commands:rows.results});
   }
   if(method==="POST"&&path==="/api/phone/claim"){
    const b=await body(request);
    if(!valid(b.id,22))return error(400,"Invalid command");
    const r=await env.DB.prepare("UPDATE sms_outbox SET state='claimed',updated_at=? WHERE id=? AND state='queued' AND created_at>? AND EXISTS(SELECT 1 FROM linked_devices WHERE id=sms_outbox.device_id AND revoked_at IS NULL)").bind(now(),b.id,now()-86400).run();
    return json({claimed:!!r.meta.changes});
   }
   if(method==="POST"&&path==="/api/phone/receipt"){
    const b=await body(request);
    if(!valid(b.id,22)||!["sending","sent","delivered","failed","partial","unknown"].includes(b.status))return error(400,"Invalid receipt");
    await env.DB.prepare("INSERT INTO outbox_receipts(command_id,status,updated_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM sms_outbox WHERE id=? AND state IN ('claimed','submitted','unknown','failed')) ON CONFLICT(command_id) DO UPDATE SET status=excluded.status,updated_at=excluded.updated_at WHERE outbox_receipts.status IN ('sending','unknown') OR (outbox_receipts.status='sent' AND excluded.status='delivered')").bind(b.id,b.status,now(),b.id).run();
    return json({ok:true});
   }
   if(method==="POST"&&path==="/api/phone/result"){
    const b=await body(request);
    if(!valid(b.id,22)||!["submitted","failed","unknown"].includes(b.state))return error(400,"Invalid result");
    await env.DB.prepare("UPDATE sms_outbox SET state=?,updated_at=? WHERE id=? AND state IN ('claimed','unknown')").bind(b.state,now(),b.id).run();
    return json({ok:true});
   }

   if(method==="POST"&&(path==="/api/sms/upload"||path==="/api/mms/upload"||path==="/api/mms/repair")){
    const b=await body(request,262144);
    if(!Array.isArray(b.records)||b.records.length>50)return error(400,"Invalid batch");
    const records=b.records;
    if(records.some(r=>!r||!valid(r.id)||typeof r.data!=="string"||r.data.length<40||r.data.length>24000||!/^[A-Za-z0-9_-]+$/.test(r.data)))return error(400,"Invalid encrypted record");
    // MAX(seq) uses the INTEGER PRIMARY KEY index endpoint, not a table scan.
    const existing=await env.DB.prepare("SELECT seq FROM encrypted_sms ORDER BY seq DESC LIMIT 1").first();
    if((existing?.seq||0)>=1000000)return error(507,"SMS sequence safety limit reached");
    if(!records.length)return json({accepted:0});
    await env.DB.batch([
      ...records.map(r=>path==="/api/mms/repair"
        ?env.DB.prepare("INSERT INTO encrypted_sms(record_id,ciphertext) VALUES(?,?) ON CONFLICT(record_id) DO UPDATE SET seq=excluded.seq,ciphertext=excluded.ciphertext").bind(r.id,r.data)
        :env.DB.prepare("INSERT INTO encrypted_sms(record_id,ciphertext) SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM encrypted_sms WHERE record_id=?) ON CONFLICT(record_id) DO NOTHING").bind(r.id,r.data,r.id)),
      env.DB.prepare("INSERT INTO sms_sync_state(id,last_upload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_upload=excluded.last_upload").bind(now())
    ]);
    return json({accepted:records.length});
   }

   if(method==="POST"&&path==="/api/pair/create"){
    const b=await body(request);if(!valid(b.ticket,22))return error(400,"Invalid ticket");
    const digest=await hash(b.ticket);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM pairing_tickets"),
      env.DB.prepare("INSERT INTO pairing_tickets(ticket_hash,expires_at) VALUES(?,?)").bind(digest,now()+300)
    ]);
    return json({expiresIn:300});
   }
   if(method==="GET"&&path==="/api/devices"){
    const rows=await env.DB.prepare("SELECT id,name,created_at FROM linked_devices WHERE kind='browser' AND revoked_at IS NULL ORDER BY created_at DESC").all();
    return json({devices:rows.results});
   }
   if(method==="POST"&&path==="/api/devices/revoke"){
    const b=await body(request);if(typeof b.id!=="string"||b.id.length>64)return error(400,"Invalid device");
    await env.DB.prepare("UPDATE linked_devices SET revoked_at=? WHERE id=? AND kind='browser' AND revoked_at IS NULL").bind(now(),b.id).run();
    return json({ok:true});
   }
   return error(404,"Not found");
  }catch(e){
    if(typeof e==="number")return error(e,"Invalid request");
    const description=String(e?.message||"");
    const quota=/limit|quota|exceeded/i.test(description);
    return Response.json({error:quota?"Cloudflare database limit reached; retry after quota reset":"Service unavailable"},{status:503,headers:{...headers,"Retry-After":quota?"900":"60"}});
  }
 }
};
