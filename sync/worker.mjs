import { page, browserScript } from "./pairing-web.mjs";

const headers = {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Frame-Options":"DENY","Permissions-Policy":"camera=(), microphone=(), geolocation=()"};
const json = (body,status=200) => Response.json(body,{status,headers});
const error = (status,message) => json({error:message},status);
const valid = (x,n=43) => typeof x==="string" && x.length===n && /^[A-Za-z0-9_-]+$/.test(x);
const now = () => Math.floor(Date.now()/1000);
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
   if(method==="GET"&&path==="/api/session")return json({id:device.id,kind:device.kind,name:device.name,syncEnabled:true});
   if(method==="GET"&&path==="/api/sms"){
    const raw=url.searchParams.get("after")||"0";
    if(!/^\d{1,15}$/.test(raw))return error(400,"Invalid cursor");
    const rows=await env.DB.prepare("SELECT seq,record_id,ciphertext FROM encrypted_sms WHERE seq>? ORDER BY seq LIMIT 100").bind(Number(raw)).all();
    const state=await env.DB.prepare("SELECT last_upload FROM sms_sync_state WHERE id=1").first();
    return json({records:rows.results,lastUpload:state?.last_upload||null});
   }
   if(device.kind!=="phone")return error(403,"Phone authorization required");
   if(method==="POST"&&path==="/api/sms/upload"){
    const b=await body(request,262144);
    if(!Array.isArray(b.records)||b.records.length>50)return error(400,"Invalid batch");
    const records=b.records;
    if(records.some(r=>!r||!valid(r.id)||typeof r.data!=="string"||r.data.length<40||r.data.length>24000||!/^[A-Za-z0-9_-]+$/.test(r.data)))return error(400,"Invalid encrypted record");
    const existing=await env.DB.prepare("SELECT count(*) AS n FROM encrypted_sms").first();
    if(existing.n+records.length>50000)return error(507,"SMS storage limit reached");
    await env.DB.batch([
      ...records.map(r=>env.DB.prepare("INSERT OR IGNORE INTO encrypted_sms(record_id,ciphertext) VALUES(?,?)").bind(r.id,r.data)),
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
  }catch(e){return typeof e==="number"?error(e,"Invalid request"):error(503,"Service unavailable");}
 }
};
