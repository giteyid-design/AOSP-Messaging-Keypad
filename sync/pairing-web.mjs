export const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sonim Messages</title><style>
*{box-sizing:border-box}body{margin:0;background:#f5f7fa;color:#17243a;font:15px system-ui,sans-serif}header{background:#2f6fed;color:white;padding:17px 24px;font-size:18px;font-weight:650}main{max-width:520px;margin:8vh auto;padding:24px;background:white;border:1px solid #dce3ed;border-radius:14px}h1{font-size:23px;margin:0 0 12px}p{line-height:1.55;color:#526176}label{display:block;font-weight:600;margin:16px 0 6px}input{width:100%;padding:12px;border:1px solid #aebaca;border-radius:8px;font:inherit}button{margin:16px 0 4px;padding:11px 18px;background:#2f6fed;color:white;border:0;border-radius:8px;font:inherit;cursor:pointer}button:disabled{opacity:.5}#status{white-space:pre-wrap}small{color:#64748b} [hidden]{display:none!important}
#workspace{display:grid;grid-template-columns:minmax(180px,32%) 1fr;min-height:65vh;border:1px solid #dce3ed;border-radius:10px;overflow:hidden}main.wide{max-width:1100px;margin:20px auto;padding:16px}#sidebar{border-right:1px solid #dce3ed;background:#f5f7fa;padding:10px}#threads button{display:block;width:100%;text-align:left;background:white;color:#17243a;border:1px solid #dce3ed;margin:5px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#threads button.active{background:#dceaff;border-color:#2f6fed}#conversation{padding:16px;min-width:0}#messages{display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto}article{background:#edf0f5;align-self:flex-start;max-width:85%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}article.out{background:#dceaff;align-self:flex-end}article small{display:block;margin-top:5px;font-size:11px}#toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap}#toolbar button{margin:0}#conversation h2{font-size:17px} @media(max-width:650px){#workspace{grid-template-columns:38% 1fr}main.wide{padding:5px}#sidebar,#conversation{padding:7px}}
#compose{border-top:1px solid #dce3ed;margin-top:12px;padding-top:10px}#compose textarea{width:100%;font:inherit;resize:vertical;padding:10px;border:1px solid #aebaca;border-radius:8px}#outbox{font-size:12px;color:#526176;white-space:pre-wrap}#compose button{margin-top:6px}</style><header>Sonim Messages</header><main><h1 id="heading">Link your computer</h1><section id="form"><p>Open Messaging → Settings → Linked devices on your Sonim. Generate a pairing code and enter it below.</p><label for="code">Pairing code</label><input id="code" type="password" autocomplete="off" spellcheck="false" maxlength="66"><label for="name">Computer name</label><input id="name" maxlength="60" value="Desktop"><button id="link">Link device</button></section><p id="status" role="status"></p><section id="history" hidden><div id="toolbar"><button id="refresh">Refresh messages</button><small id="syncstatus"></small></div><div id="workspace"><aside id="sidebar"><input id="search" placeholder="Search messages" autocomplete="off"><div id="threads"></div></aside><section id="conversation"><h2 id="threadTitle">Select a conversation</h2><div id="messages"></div><section id="compose"><label for="destination">To</label><input id="destination" type="tel" autocomplete="off" placeholder="Phone number"><label for="message">Message</label><textarea id="message" rows="3" maxlength="1600" dir="auto" placeholder="Type a message"></textarea><button id="send" disabled>Send SMS</button><p id="sendstatus" role="status"></p><div id="outbox"></div></section></section></div></section><button id="logout" hidden>Forget this browser</button><p><small>SMS sync and desktop sending preview. MMS is not supported yet. Pairing lasts for this browser tab session.</small></p></main><script src="/pairing.js" defer></script></html>`;
export const browserScript = `
"use strict";
const el=id=>document.getElementById(id);
const status=s=>el("status").textContent=s;
const random=n=>{const a=crypto.getRandomValues(new Uint8Array(n));return btoa(String.fromCharCode(...a)).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");};
let session=null;
try{session=JSON.parse(sessionStorage.getItem("sonim.session.v1")||"null");}catch{}
async function api(path,method="GET",body,token){
 const headers={};if(token)headers.Authorization="Bearer "+token;
 if(body)headers["Content-Type"]="application/json";
 const r=await fetch(path,{method,headers,body:body?JSON.stringify(body):undefined,cache:"no-store",credentials:"omit",redirect:"error"});
 const result=await r.json();if(!r.ok)throw new Error(result.error||"Request failed");return result;
}
function linked(name){
 el("heading").textContent="Computer linked";el("form").hidden=true;el("logout").hidden=false;
 status(name+" is authorized.");document.querySelector("main").classList.add("wide");el("history").hidden=false;refreshHistory();refreshOutbox();
}

const allMessages=new Map();
let cursor=0, active=null, refreshing=false, lastUpload=null, sending=false, remoteEnabled=false, pending=null;
function decode(s){const v=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(v+"=".repeat((4-v.length%4)%4)),c=>c.charCodeAt(0));}
async function decrypt(record,key){
 const bytes=decode(record.ciphertext);
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("sms-v1:"+record.record_id),tagLength:128},key,bytes.slice(12));
 const msg=JSON.parse(new TextDecoder().decode(plain));
 if(typeof msg.address!=="string"||typeof msg.body!=="string"||typeof msg.date!=="number")throw new Error("Invalid message");
 return {...msg,id:record.record_id};
}
async function refreshHistory(){
 if(!session||refreshing)return;
 refreshing=true;el("refresh").disabled=true;
 try{
  const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
  let pages=0;
  while(pages++<30){
   const result=await api("/api/sms?after="+cursor,"GET",null,session.token);
   lastUpload=result.lastUpload;
   const next=[];
   for(const r of result.records)next.push(await decrypt(r,key));
   for(const msg of next)allMessages.set(msg.id,msg);
   if(result.records.length)cursor=result.records[result.records.length-1].seq;
   if(result.records.length<100)break;
  }
  renderHistory();
  el("syncstatus").textContent=allMessages.size+" SMS · "+(lastUpload?"Last upload "+new Date(lastUpload*1000).toLocaleString():"Waiting for phone sync");
 }catch(e){
  el("syncstatus").textContent="Could not load history: "+e.message;
 }finally{refreshing=false;el("refresh").disabled=false;}
}
function renderHistory(){
 const query=el("search").value.toLowerCase();
 const groups=new Map();
 for(const m of allMessages.values()){
  const k=m.thread||m.address;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(m);
 }
 const ordered=Array.from(groups.entries()).map(([k,msgs])=>[k,msgs.sort((a,b)=>a.date-b.date)])
   .filter(([k,msgs])=>!query||msgs.some(m=>m.address.toLowerCase().includes(query)||m.body.toLowerCase().includes(query)))
   .sort((a,b)=>b[1][b[1].length-1].date-a[1][a[1].length-1].date);
 el("threads").replaceChildren();
 if(!active&&ordered.length)active=ordered[0][0];
 for(const [k,msgs] of ordered){
  const last=msgs[msgs.length-1], b=document.createElement("button");
  b.textContent=last.address+" · "+last.body.slice(0,40);b.className=k===active?"active":"";
  b.addEventListener("click",()=>{active=k;el("destination").value=last.address;renderHistory();});el("threads").append(b);
 }
 const msgs=groups.get(active)||[];
 el("threadTitle").textContent=msgs.length?msgs[msgs.length-1].address:"No conversation selected";
 el("messages").replaceChildren();
 for(const m of msgs){
  const node=document.createElement("article");node.className=m.outgoing?"out":"";
  node.textContent=m.body;node.dir="auto";
  const time=document.createElement("small");time.textContent=new Date(m.date).toLocaleString();node.append(time);el("messages").append(node);
 }
 el("messages").scrollTop=el("messages").scrollHeight;
}
el("refresh").addEventListener("click",refreshHistory);
el("search").addEventListener("input",renderHistory);
setInterval(()=>{if(session&&!document.hidden){refreshHistory();refreshOutbox();}},15000);

const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");
async function refreshOutbox(){
 if(!session)return;
 try{
  const r=await api("/api/outbox","GET",null,session.token);
  remoteEnabled=r.enabled;
  el("send").disabled=!remoteEnabled||sending;
  el("sendstatus").textContent=(r.online?"Phone connected":"Phone not recently seen")+" · "+(r.enabled?"Desktop sending enabled":"Enable desktop sending on your phone");
  const labels={queued:"Queued",claimed:"Processing",submitted:"Submitted to Android (not delivery confirmation)",failed:"Rejected before send",unknown:"Uncertain — check phone before retrying",cancelled:"Cancelled"};
  el("outbox").textContent=r.commands.slice(0,8).map(c=>new Date(c.created_at*1000).toLocaleTimeString()+" · "+(labels[c.state]||c.state)).join("\\n");
 }catch(e){remoteEnabled=false;el("send").disabled=true;el("sendstatus").textContent=e.message;}
}
el("send").addEventListener("click",async()=>{
 if(sending||!remoteEnabled||!session)return;
 const address=el("destination").value.trim().replace(/[\\s()-]/g,""),message=el("message").value;
 if(!/^\\+?[0-9]{3,20}$/.test(address)||!message.trim()||message.length>1600){el("sendstatus").textContent="Enter a valid phone number and message.";return;}
 if(pending&&(pending.address!==address||pending.message!==message)){
  if(!confirm("The previous send request may have been queued. Check its status before starting another. Continue?"))return;
  pending=null;
 }
 if(!pending&&!confirm("Send this SMS to "+address+" using your Sonim?"))return;
 sending=true;el("send").disabled=true;
 try{
  if(!pending){
   const id=random(16),iv=crypto.getRandomValues(new Uint8Array(12));
   const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["encrypt"]);
   const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode("send-v1:"+id+":"+session.id),tagLength:128},key,new TextEncoder().encode(JSON.stringify({address,body:message}))));
   const combined=new Uint8Array(iv.length+ciphertext.length);combined.set(iv);combined.set(ciphertext,iv.length);
   pending={id,data:encode(combined),address,message};
  }
  await api("/api/outbox","POST",{id:pending.id,data:pending.data},session.token);
  pending=null;el("message").value="";await refreshOutbox();
 }catch(e){el("sendstatus").textContent="Request not confirmed: "+e.message+". Retry unchanged to reuse the same request ID.";}
 finally{sending=false;el("send").disabled=!remoteEnabled;}
});
el("link").addEventListener("click",async()=>{
 const code=el("code").value.trim(),name=el("name").value.trim();
 if(!/^[A-Za-z0-9_-]{22}\\.[A-Za-z0-9_-]{43}$/.test(code)||!name){status("Enter the complete pairing code and a computer name.");return;}
 el("link").disabled=true;
 try{
  const [ticket,key]=code.split(".");
  const old=JSON.parse(sessionStorage.getItem("sonim.pending.v1")||"null");
  const token=old&&old.ticket===ticket?old.token:random(32);
  sessionStorage.setItem("sonim.pending.v1",JSON.stringify({ticket,token}));
  const result=await api("/api/pair/redeem","POST",{ticket,token,name});
  // The encryption key is never included in a request.
  session={id:result.id,token,key};
  sessionStorage.setItem("sonim.session.v1",JSON.stringify(session));
  sessionStorage.removeItem("sonim.pending.v1");
  el("code").value="";linked(name);
 }catch(e){status(e.message);}finally{el("link").disabled=false;}
});
el("logout").addEventListener("click",()=>{sessionStorage.removeItem("sonim.session.v1");sessionStorage.removeItem("sonim.pending.v1");location.reload();});
if(session&&session.token)api("/api/session","GET",null,session.token).then(r=>linked(r.name)).catch(()=>status("Could not verify previous session. Re-link if needed."));
`;
