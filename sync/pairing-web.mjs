export const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sonim Messages</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" type="image/png" href="/icon-192.png"><meta name="theme-color" content="#2f6fed"><style>
*{box-sizing:border-box}body{margin:0;background:#f5f7fa;color:#17243a;font:15px system-ui,sans-serif}header{background:#2f6fed;color:white;padding:17px 24px;font-size:18px;font-weight:650}main{max-width:520px;margin:8vh auto;padding:24px;background:white;border:1px solid #dce3ed;border-radius:14px}h1{font-size:23px;margin:0 0 12px}p{line-height:1.55;color:#526176}label{display:block;font-weight:600;margin:16px 0 6px}input{width:100%;padding:12px;border:1px solid #aebaca;border-radius:8px;font:inherit}button{margin:16px 0 4px;padding:11px 18px;background:#2f6fed;color:white;border:0;border-radius:8px;font:inherit;cursor:pointer}button:disabled{opacity:.5}#status{white-space:pre-wrap}small{color:#64748b} [hidden]{display:none!important}
#workspace{display:grid;grid-template-columns:minmax(180px,32%) 1fr;min-height:65vh;border:1px solid #dce3ed;border-radius:10px;overflow:hidden}main.wide{max-width:1100px;margin:20px auto;padding:16px}#sidebar{border-right:1px solid #dce3ed;background:#f5f7fa;padding:10px}#threads button{display:block;width:100%;text-align:left;background:white;color:#17243a;border:1px solid #dce3ed;margin:5px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#threads button.active{background:#dceaff;border-color:#2f6fed}#conversation{padding:16px;min-width:0}#messages{display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto}article{background:#edf0f5;align-self:flex-start;max-width:85%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}article.out{background:#dceaff;align-self:flex-end}article small{display:block;margin-top:5px;font-size:11px}#toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap}#toolbar button{margin:0}#conversation h2{font-size:17px} @media(max-width:650px){#workspace{grid-template-columns:38% 1fr}main.wide{padding:5px}#sidebar,#conversation{padding:7px}}
#compose{border-top:1px solid #dce3ed;margin-top:12px;padding-top:10px}#compose textarea{width:100%;font:inherit;resize:vertical;padding:10px;border:1px solid #aebaca;border-radius:8px}#outbox{font-size:12px;color:#526176;white-space:pre-wrap}#compose button{margin-top:6px} 
main.wide{max-width:1400px;margin:12px auto;padding:12px}main.wide h1{display:none}main.wide #status{margin:4px 0 10px;font-size:13px}#toolbar{padding:8px 0 12px}#workspace{height:calc(100vh - 215px);min-height:450px;grid-template-columns:minmax(240px,32%) 1fr}#sidebar{display:flex;flex-direction:column;min-height:0;padding:12px;gap:9px}#threads{overflow:auto;flex:1}#threads button{white-space:normal;display:flex;align-items:center;gap:10px;padding:11px 8px;border:0;background:transparent;margin:2px 0;border-radius:10px}#threads button.active{background:#dceaff}#threads button:hover{background:#e8eef7}.avatar{width:36px;height:36px;border-radius:50%;background:#d8e4fa;color:#2454b8;display:grid;place-items:center;flex:none;font-weight:650}.threadinfo{flex:1;min-width:0}.threadname,.threadpreview{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.threadname{font-weight:650;font-size:14px}.threadpreview{color:#526176;font-size:12px;margin-top:4px}.threadtime{font-size:10px;color:#64748b;align-self:flex-start}#conversation{display:flex;flex-direction:column;min-height:0;padding:0}#chathead{padding:13px 18px;border-bottom:1px solid #dce3ed}#threadTitle{margin:0 0 3px}#threadNumber{font-size:12px;color:#64748b}#messages{flex:1;max-height:none;padding:16px;background:#fafbfc}#compose{padding:12px 16px;margin:0}#recipientBox{display:flex;gap:8px;align-items:center;margin-bottom:8px}#recipientBox label{margin:0}#recipientBox input{padding:8px}#composeRow{display:flex;align-items:flex-end;gap:8px}#composeRow button{margin:0;white-space:nowrap}#compose textarea{min-height:44px;max-height:140px}#sendstatus{margin:5px 0;font-size:12px}#outbox{max-height:55px;overflow:auto}#newThread{margin:0;width:100%;text-align:left}#contactsList{max-height:175px;overflow:auto}#contactsList button{display:block;width:100%;margin:3px 0;text-align:left;background:white;color:#17243a;border:1px solid #dce3ed;padding:7px;font-size:13px}#contactsList:empty{display:none}#contactstatus{font-size:11px;color:#64748b}.dateDivider{align-self:center;font-size:11px;color:#64748b;margin:6px}article{max-width:78%}@media(max-width:650px){#workspace{grid-template-columns:38% 1fr;min-height:460px}#sidebar{padding:5px}#threads button{padding:7px 3px;gap:4px}.avatar,.threadtime{display:none}#chathead,#compose,#messages{padding:8px}#composeRow{flex-direction:column;align-items:stretch}#composeRow button{align-self:flex-end}}
.mmsPart{display:block;margin:6px 0;padding:8px;background:#fff;color:#2454b8;border:1px solid #dce3ed;font-size:12px;max-width:100%;overflow-wrap:anywhere}.mmsPart img,.mmsPart video{display:block;max-width:100%;max-height:280px}.mmsPart audio{max-width:100%}article.out.pending{background:#edf4ff;color:#50617c;border:1px dashed #c5d6ef}article.out.pending small{color:#64748b}article.out.pending.error{background:#fff1ef;border-color:#e7b9b1;color:#8e3c32}article small .delivery{font-size:10px;margin-left:7px;font-style:italic}.noticeControls{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:12px}.noticeControls label{margin:0;font-weight:400;white-space:nowrap}.noticeControls input{width:auto;vertical-align:middle}.noticeControls button{font-size:12px;padding:7px 10px}.unreadCount{background:#2f6fed;color:white;border-radius:12px;padding:2px 6px;font-size:11px;min-width:19px;text-align:center;flex:none}.threadinfo.unread .threadpreview{font-weight:650;color:#17243a}.groupSender{font-size:12px;font-weight:650;color:#2454b8;margin-bottom:4px}#threadTitle{overflow-wrap:anywhere}#attachmentRow{display:flex;align-items:center;gap:6px;margin:4px 0 8px;font-size:11px;flex-wrap:wrap}#attachmentRow label{margin:0}#outgoingFile{width:auto;max-width:100%;padding:4px;font-size:11px}#clearAttachment{margin:0;padding:4px 8px;font-size:11px}article.out.error{background:#fff1ef;border:1px solid #e7b9b1;color:#8e3c32}.messageActions{display:flex;gap:5px;justify-content:flex-end;flex-wrap:wrap}.messageActions button{margin:2px;padding:4px 8px;font-size:11px;background:transparent;color:inherit;border:1px solid #aebaca}#searchResults{max-height:200px;overflow:auto;border-bottom:1px solid #dce3ed;padding:8px}#searchResults button{display:block;text-align:left;margin:3px 0;width:100%;font-size:12px;background:#edf4ff;color:#17243a}#attachmentRow.dragging{outline:2px dashed #2f6fed}#attachmentName{font-size:12px;color:#526176}</style><header>Sonim Messages</header><main><h1 id="heading">Link your computer</h1><section id="form"><p>Open Messaging → Settings → Linked devices on your Sonim. Generate a pairing code and enter it below.</p><label for="code">Pairing code</label><input id="code" type="password" autocomplete="off" spellcheck="false" maxlength="66"><label for="name">Computer name</label><input id="name" maxlength="60" value="Desktop"><label><input id="remember" type="checkbox" checked style="width:auto"> Remember this computer (private computers only)</label><button id="link">Link device</button></section><p id="status" role="status"></p><section id="history" hidden><div id="toolbar"><button id="refresh">Refresh messages</button><button id="diagnostics" type="button">Sync diagnostics</button><small id="diagnosticResult" hidden></small><small id="syncstatus"></small><div class="noticeControls"><button id="enableNotifications" type="button">Enable notifications</button><label><input type="checkbox" id="notificationSound"> Sound</label><label><input type="checkbox" id="notificationPreview"> Show message preview</label><button id="markAllRead" type="button">Mark all read</button></div></div><div id="workspace"><aside id="sidebar"><button id="newThread">＋ New message</button><input id="search" placeholder="Search names, numbers or messages" autocomplete="off"><small id="contactstatus"></small><div id="threads"></div></aside><section id="conversation"><div id="chathead"><h2 id="threadTitle">Select a conversation</h2><div id="threadNumber"></div></div><div id="searchResults" hidden></div><div id="messages"></div><section id="compose"><div id="recipientBox"><label for="destination">To</label><input id="destination" type="text" autocomplete="off" placeholder="Phone number(s), separated by commas"></div><div id="contactsList"></div><div id="attachmentRow"><label for="outgoingFile">Attach files (1 MiB combined)</label><input type="file" id="outgoingFile" multiple accept="image/jpeg,image/png,image/gif,audio/mpeg,video/mp4"><button id="clearAttachment" type="button" hidden>Remove</button><span id="attachmentName"></span></div><div id="composeRow"><textarea id="message" aria-label="Message" rows="2" maxlength="1600" dir="auto" placeholder="Type a message"></textarea><button id="send" disabled>Send</button></div><p id="sendstatus" role="status"></p><div id="outbox"></div></section></section></div></section><button id="logout" hidden>Forget this browser</button><p><small>SMS, encrypted contact names and desktop sending. MMS sending and receiving available in preview; carrier limits apply. Remembered computers retain encrypted messages and linking credentials in browser storage. Only use this on a trusted computer. Forget this browser removes the local copy.</small></p></main><script src="/pairing.js" defer></script></html>`;
export const browserScript = `
"use strict";
const el=id=>document.getElementById(id);
const status=s=>el("status").textContent=s;
const random=n=>{const a=crypto.getRandomValues(new Uint8Array(n));return btoa(String.fromCharCode(...a)).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");};
let session=null, db=null, persistent=false, ready=false, forgetting=false;
let cacheWarning="";
let retryAt=0, apiFailures=0;
try{session=JSON.parse(sessionStorage.getItem("sonim.session.v1")||"null");}catch{}
function openCache(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("sonim-messages-v2",1);
  req.onupgradeneeded=()=>{const d=req.result;d.createObjectStore("meta");d.createObjectStore("sms",{keyPath:["device","seq"]});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error("Browser storage blocked"));
 });
}
function readCache(store,key){
 return new Promise((resolve,reject)=>{const r=db.transaction(store,"readonly").objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
function writeCache(stores,fn){
 return new Promise((resolve,reject)=>{const tx=db.transaction(stores,"readwrite");tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error||new Error("Storage write failed"));try{fn(tx);}catch(e){tx.abort();reject(e);}});
}
function readMessages(device){
 return new Promise((resolve,reject)=>{const r=db.transaction("sms","readonly").objectStore("sms").getAll(IDBKeyRange.bound([device,0],[device,Number.MAX_SAFE_INTEGER]));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
async function rememberSession(){
 if(!db||!persistent)return;
 await writeCache(["meta"],tx=>tx.objectStore("meta").put(session,"session"));
}
async function restoreHistory(){
 if(!db||!persistent)return;
 const device=session.id;
 const rows=await readMessages(device);
 const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
 const restored=[];
 for(const row of rows)restored.push(await decrypt(row,key));
 if(forgetting||session?.id!==device)return;
 for(const msg of restored)allMessages.set(msg.id,msg);
 cursor=rows.length?rows[rows.length-1].seq:0;
 renderHistory();
 el("syncstatus").textContent=allMessages.size+" cached messages · checking for updates";
}
async function forgetBrowser(){
 if(forgetting)return;
 forgetting=true;ready=false;remoteEnabled=false;el("send").disabled=true;
 session=null;drafts.clear();draftSlot=null;clearAttachment();clearMedia();allMessages.clear();queuedMessages.clear();unreadMessages.clear();readStates.clear();pendingRead.clear();closeNotices();document.title='Sonim Messages';contacts=[];cursor=0;
 el("threads").replaceChildren();el("messages").replaceChildren();el("contactsList").replaceChildren();
 el("message").value="";el("destination").value="";
 try{sessionStorage.removeItem("sonim.session.v1");sessionStorage.removeItem("sonim.pending.v1");for(const key of Object.keys(sessionStorage))if(key.startsWith("sonim.notifications."))sessionStorage.removeItem(key);for(const key of Object.keys(localStorage))if(key.startsWith("sonim.notice.dedup."))localStorage.removeItem(key);}catch{}
 try{
  if(db){await writeCache(["meta","sms"],tx=>{tx.objectStore("meta").clear();tx.objectStore("sms").clear();});db.close();}
  location.reload();
 }catch(e){status("Could not erase browser storage. Clear site data in your browser settings before leaving.");el("history").hidden=true;}
}
async function api(path,method="GET",body,token){
 if(Date.now()<retryAt)throw new Error("Server temporarily unavailable; automatic retry paused");
 const headers={};if(token)headers.Authorization="Bearer "+token;
 if(body)headers["Content-Type"]="application/json";
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);
 let r;try{r=await fetch(path,{method,headers,body:body?JSON.stringify(body):undefined,cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});}finally{clearTimeout(timeout);}
 if(r.status===429||r.status>=500){
  apiFailures=Math.min(apiFailures+1,6);
  retryAt=Date.now()+Math.min(900000,Math.max(30000*2**apiFailures,Number(r.headers.get("Retry-After")||0)*1000));
  throw new Error("Server temporarily unavailable; automatic retry paused");
 }
 if(r.status===401&&token&&session?.token===token){await forgetBrowser();throw new Error("Device no longer linked");}
 const result=await r.json();if(!r.ok)throw new Error(result.error||"Request failed");apiFailures=0;retryAt=0;return result;
}
async function linked(name){
 el("heading").textContent="Computer linked";el("form").hidden=true;el("logout").hidden=false;
 status(name+" is authorized.");document.querySelector("main").classList.add("wide");el("history").hidden=false;
 await restoreDrafts();try{await restoreHistory();}catch(e){cacheWarning=" · Local cache unavailable";cursor=0;allMessages.clear();}
 if(forgetting)return;await restoreNoticeSettings();if(forgetting)return;ready=true;await syncReadStates();refreshHistory();refreshOutbox();refreshContacts();
}

const allMessages=new Map();
const queuedMessages=new Map();
let lastRenderedSignature="";
let selectedGroup=[],selectedFile=null,multiMms=false;
const drafts=new Map();let draftSlot=null,draftWrite=Promise.resolve();
function draftKey(){return newMessage?"new":active||"new";}
function saveDraft(){if(draftSlot===null||!session)return;const value={body:el("message").value,to:draftSlot==="new"?el("destination").value:""};if(value.body||value.to)drafts.set(draftSlot,value);else drafts.delete(draftSlot);persistDrafts();}
function persistDrafts(){if(!session||!db||!persistent||forgetting)return;const owner=session.id,secret=session.key,snapshot=JSON.stringify([...drafts]);draftWrite=draftWrite.catch(()=>{}).then(async()=>{if(forgetting||session?.id!==owner)return;const key=await crypto.subtle.importKey("raw",decode(secret),"AES-GCM",false,["encrypt"]);const data=await encryptOutgoing(key,"drafts-v1:"+owner,new TextEncoder().encode(snapshot));if(!forgetting&&session?.id===owner)await writeCache(["meta"],tx=>tx.objectStore("meta").put(data,"drafts:"+owner));}).catch(()=>{});}
async function restoreDrafts(){if(!session||!persistent||!db)return;try{const owner=session.id,data=await readCache("meta","drafts:"+owner);if(!data)return;const bytes=decode(data),key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("drafts-v1:"+owner),tagLength:128},key,bytes.slice(12));if(!forgetting&&session?.id===owner)for(const [k,v] of JSON.parse(new TextDecoder().decode(plain)))drafts.set(k,v);}catch{}}
function loadDraft(){const k=draftKey();if(k===draftSlot)return;draftSlot=k;const v=drafts.get(k);el("message").value=v?.body||"";if(k==="new")el("destination").value=v?.to||"";clearAttachment();}
function switchDraft(){if(sending)return false;if(selectedFile&&!confirm("Remove the unsent attachment when switching conversations?"))return false;saveDraft();return true;}
async function forwardMms(m,button){
 if(sending||!session)return;
 const parts=m.attachments||[];
 if(!parts.length)return forwardText(m);
 if(parts.length>(multiMms?5:1)||parts.some(p=>p.unavailable||!["image/jpeg","image/png","image/gif","audio/mpeg","video/mp4"].includes(p.mime)||!Number.isInteger(p.bytes)||p.bytes<1)||parts.reduce((sum,p)=>sum+p.bytes,0)>1048576){el("sendstatus").textContent="Cannot forward all attachments: unsupported format, unavailable file or combined size over 1 MiB. Use Forward text or download files separately.";return;}
 if(!switchDraft())return;
 const owner=session.id,origin=draftKey(),original=el("message").value,originalFiles=selectedFile;
 button.disabled=true;button.textContent="Preparing…";
 try{const files=[];for(const p of parts)files.push(new File(await fetchAttachmentBytes(p),p.name||"attachment",{type:p.mime}));
  if(forgetting||session?.id!==owner||sending||draftKey()!==origin||el("message").value!==original||selectedFile!==originalFiles)throw new Error("Composer changed; try forwarding again");
  if(drafts.has("new")&&origin!=="new"&&!confirm("Replace your unsent new-message draft?"))return;
  active=null;newMessage=true;draftSlot=null;loadDraft();el("destination").value="";el("message").value=m.body;chooseAttachment(files);saveDraft();renderHistory();el("destination").focus();el("sendstatus").textContent="Forward ready. Enter recipients and press Send.";
 }catch(e){el("sendstatus").textContent="Forward failed: "+e.message;}finally{button.disabled=false;button.textContent="Forward MMS";}
}
function forwardText(m){if(!switchDraft())return;active=null;newMessage=true;draftSlot=null;loadDraft();el("destination").value="";el("message").value=m.body;saveDraft();renderHistory();el("destination").focus();}

const unreadMessages=new Map();
const readStates=new Map(), pendingRead=new Set();
let readCursor=0, readBusy=false, readReady=false, readAgain=false;
const notificationStartedAt=Date.now(), notificationMaxAge=5*60*1000;
let notificationBaseline=false, noticeOptions={enabled:false,sound:false,preview:false}, audioContext=null;
let cursor=0, active=null, refreshing=false, lastUpload=null, sending=false, remoteEnabled=false, pending=null;
function decode(s){const v=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(v+"=".repeat((4-v.length%4)%4)),c=>c.charCodeAt(0));}
async function decrypt(record,key){
 const bytes=decode(record.ciphertext);
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("sms-v1:"+record.record_id),tagLength:128},key,bytes.slice(12));
 const msg=JSON.parse(new TextDecoder().decode(plain));
 if(typeof msg.address!=="string"||typeof msg.body!=="string"||typeof msg.date!=="number")throw new Error("Invalid message");
 return {...msg,id:record.record_id};
}
function reconcileUnread(){
 for(const [id,state] of readStates){
  const m=allMessages.get(id);
  if(state===1||pendingRead.has(id)||!m||m.outgoing){unreadMessages.delete(id);continue;}
  if(state===0){unreadMessages.set(id,threadFor(m));}
 }
 updateTabTitle();
}
async function syncReadStates(){
 if(!session||!ready||forgetting)return;
 if(readBusy){readAgain=true;return;}
 readBusy=true;
 const owner=session.id;
 try{
  // Persist acknowledgements locally until the server accepts them.
  for(let i=0;i<4&&pendingRead.size;i++){
   const ids=[...pendingRead].slice(0,100);
   const result=await api("/api/read","POST",{records:ids.map(id=>({id,read:true}))},session.token);
   if(forgetting||session?.id!==owner)return;
   for(const id of result.accepted||[]){pendingRead.delete(id);readStates.set(id,1);}
   if(!(result.accepted||[]).length)break;
  }
  for(let i=0;i<30;i++){
   const result=await api("/api/read?after="+readCursor,"GET",null,session.token);
   if(forgetting||session?.id!==owner)return;
   for(const row of result.records){
    readStates.set(row.record_id,row.is_read);
    readCursor=Math.max(readCursor,row.seq);
   }
   if(result.records.length<200){readReady=true;break;}
  }
  reconcileUnread();saveNoticeSettings();renderHistory();
 }catch(e){/* Retry on next normal polling cycle. */}
 finally{readBusy=false;if(readAgain){readAgain=false;if(!forgetting)setTimeout(syncReadStates,0);}}
}
async function refreshHistory(){
 if(!session||!ready||forgetting||refreshing)return;
 refreshing=true;el("refresh").disabled=true;
 try{
  const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
  const owner=session.id;
  let pages=0, caughtUp=false;
  const incoming=[];
  while(pages++<30){
   const result=await api("/api/sms?after="+cursor,"GET",null,session.token);
   lastUpload=result.lastUpload;
   const next=[];
   for(const r of result.records)next.push(await decrypt(r,key));
   if(forgetting||session?.id!==owner)return;
   if(db&&persistent&&result.records.length){
    try{await writeCache(["sms"],tx=>{for(const r of result.records)tx.objectStore("sms").put({...r,device:owner});});}
    catch(e){cacheWarning=" · Browser cache full or unavailable";}
   }
   if(forgetting||session?.id!==owner)return;
   for(const msg of next){if(!allMessages.has(msg.id)&&!msg.outgoing)incoming.push(msg);allMessages.set(msg.id,msg);if(unreadMessages.has(msg.id))unreadMessages.set(msg.id,threadFor(msg));}
   if(result.records.length)cursor=result.records[result.records.length-1].seq;
   if(result.records.length<100){caughtUp=true;break;}
  }
  // A new feed sequence can represent repaired or backfilled history, not a new arrival.
  // Refresh read receipts first and notify only for genuinely recent incoming messages.
  if(incoming.length)await syncReadStates();
  reconcileUnread();
  const now=Date.now();
  if(notificationBaseline)await notifyNewMessages(incoming.filter(m=>readStates.get(m.id)!==1&&!pendingRead.has(m.id)&&m.date>=notificationStartedAt-10000&&m.date>=now-notificationMaxAge&&m.date<=now+60000));
  else if(caughtUp)notificationBaseline=true;
  renderHistory();
  el("syncstatus").textContent=allMessages.size+" messages · "+(lastUpload?"Last upload "+new Date(lastUpload*1000).toLocaleString():"Waiting for phone sync")+cacheWarning;
 }catch(e){
  el("syncstatus").textContent="Could not load history: "+e.message;
 }finally{refreshing=false;el("refresh").disabled=false;}
}
let contactRevision="", contacts=[], contactBusy=false, newMessage=false, lastRenderedThread=null, lastRenderedCount=-1;
function normalizedNumber(value){
 let digits=String(value||"").replace(/\\D/g,"");
 if(digits.length===11&&digits.startsWith("1"))digits=digits.slice(1);
 return digits;
}
function contactName(number){
 const normalized=normalizedNumber(number);
 if(!normalized)return "";
 const matches=contacts.filter(c=>normalizedNumber(c.number)===normalized);
 const names=[...new Set(matches.map(c=>c.name))];
 return names.length===1?names[0]:"";
}
function titleFor(number){return contactName(number)||number;}
async function refreshContacts(){
 if(!session||!ready||forgetting||contactBusy)return;
 contactBusy=true;
 try{
  const r=await api("/api/contacts?revision="+encodeURIComponent(contactRevision),"GET",null,session.token);
  if(r.unchanged)return;
  if(!r.revision){contacts=[];contactRevision="";}
  else{
   const bytes=decode(r.ciphertext), key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
   const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("contacts-v1:"+r.revision),tagLength:128},key,bytes.slice(12));
   const data=JSON.parse(new TextDecoder().decode(plain));
   if(!Array.isArray(data))throw new Error("Invalid contact snapshot");
   contacts=data.filter(c=>c&&typeof c.name==="string"&&typeof c.number==="string");
   contactRevision=r.revision;
  }
  el("contactstatus").textContent=contacts.length?contacts.length+" contact numbers":"Contact sync not enabled";
  renderHistory();
 }catch(e){el("contactstatus").textContent="Contacts unavailable";}
 finally{contactBusy=false;}
}
function selectRecipient(number){
 el("destination").value=number;
 el("contactsList").replaceChildren();
 el("message").focus();
}
function renderSuggestions(){
 const value=el("destination").value.trim().toLowerCase();
 el("contactsList").replaceChildren();
 if(!newMessage||!value)return;
 const digits=normalizedNumber(value);
 for(const c of contacts.filter(c=>c.name.toLowerCase().includes(value)||(digits&&normalizedNumber(c.number).includes(digits))).slice(0,12)){
  const b=document.createElement("button");b.textContent=c.name+" · "+c.number;
  b.addEventListener("click",()=>selectRecipient(c.number));el("contactsList").append(b);
 }
}
const mediaUrls=new Set();
function clearMedia(){for(const url of mediaUrls)URL.revokeObjectURL(url);mediaUrls.clear();}
async function fetchAttachmentBytes(part){
 if(!session||forgetting)throw new Error("Not linked");
 const owner=session.id,token=session.token;
 if(!/^[A-Za-z0-9_-]{43}$/.test(part.id)||!Number.isInteger(part.bytes)||part.bytes<1||part.bytes>2097152||part.chunks!==Math.ceil(part.bytes/65536))throw new Error("Invalid attachment metadata");
 const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
 const chunks=[];
 for(let i=0;i<part.chunks;i++){
  if(forgetting||session?.id!==owner)throw new Error("Session changed");
  const r=await api("/api/mms/part?id="+encodeURIComponent(part.id)+"&idx="+i,"GET",null,token);
  const bytes=decode(r.ciphertext);
  const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("mms-part-v1:"+part.id+":"+i),tagLength:128},key,bytes.slice(12));
  if(plain.byteLength!==Math.min(65536,part.bytes-i*65536))throw new Error("Invalid chunk length");
  chunks.push(plain);
 }
 if(forgetting||session?.id!==owner)throw new Error("Session changed");
 return chunks;
}
async function loadAttachment(part,host,button){
 if(!session||forgetting)return;
 button.disabled=true;button.textContent="Loading attachment…";
 try{
  const chunks=await fetchAttachmentBytes(part);
  if(!host.isConnected)return;
  const mime=String(part.mime||"").toLowerCase();
  const allowed=["image/jpeg","image/png","image/gif","image/webp","image/bmp","audio/mpeg","audio/mp4","audio/ogg","audio/wav","audio/amr","video/mp4","video/webm","video/3gpp"];
  const safe=allowed.includes(mime)?mime:"application/octet-stream";
  const url=URL.createObjectURL(new Blob(chunks,{type:safe}));mediaUrls.add(url);
  host.replaceChildren();
  if(safe.startsWith("image/")||safe.startsWith("audio/")||safe.startsWith("video/")){
   const media=document.createElement(safe.startsWith("image/")?"img":safe.split("/")[0]);
   media.src=url;if(media.tagName==="IMG"){media.alt=part.name||"MMS image";}else{media.controls=true;media.preload="metadata";}
   host.append(media);
  }
  const link=document.createElement("a");link.href=url;link.download=String(part.name||"attachment").replace(/[\\\\/:*?"<>|]/g,"_");link.textContent="Download "+(part.name||"attachment");host.append(link);
 }catch(e){button.textContent="Retry attachment · "+e.message;button.disabled=false;}
}
function appendAttachments(node,message){
 if(!Array.isArray(message.attachments))return;
 for(const part of message.attachments.slice(0,12)){
  const host=document.createElement("div");host.className="mmsPart";
  if(part.unavailable){host.textContent=(part.name||"Attachment")+" · unavailable or exceeds 2 MB";}
  else{
   const button=document.createElement("button");button.className="mmsPart";button.textContent="View "+(part.name||"attachment")+" ("+Math.ceil(part.bytes/1024)+" KB)";
   button.addEventListener("click",()=>loadAttachment(part,host,button));host.append(button);
  }
  node.append(host);
 }
}
function groupKey(recipients){
 const signature=recipients.map(a=>normalizedNumber(a)||a.toLowerCase()).sort().join(",");
 const groups=new Map();
 for(const m of allMessages.values()){
  const k=threadFor(m);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);
 }
 for(const [k,msgs] of groups){
  const members=groupMembers(msgs);
  if(members.length>1&&members.map(a=>normalizedNumber(a)||a.toLowerCase()).sort().join(",")===signature)return k;
 }
 return "group:"+signature;
}
function groupMembers(messages){
 const members=new Map();
 for(const m of messages){
  if(!(m.group||Array.isArray(m.recipients)&&m.recipients.length>1))continue;
  for(const a of m.recipients||[]){
   if(typeof a!=="string"||!a||a==="Unknown")continue;
   members.set(normalizedNumber(a)||a.toLowerCase(),a);
  }
 }
 return [...members.values()];
}
function groupThread(key){
 for(const m of allMessages.values())if(threadFor(m)===key&&(m.group||Array.isArray(m.recipients)&&m.recipients.length>1))return true;
 return false;
}
function groupTitle(members){return members.map(titleFor).join(", ");}
function conversationKey(address){
 const number=normalizedNumber(address);
 let match=null;
 for(const m of allMessages.values()){
  if(groupThread(threadFor(m))||normalizedNumber(m.address)!==number)continue;
  if(!match||m.date>match.date)match=m;
 }
 return match?(match.thread||match.address):"pending:"+number;
}
function visibleMessages(){
 const messages=[...allMessages.values()];
 const matched=new Set();
 const sent=messages.filter(m=>m.outgoing).sort((a,b)=>a.date-b.date);
 const queued=[...queuedMessages.values()].sort((a,b)=>a.date-b.date);
 for(const q of queued){
  // The phone assigns SMS provider IDs independently. Match only acknowledged submissions,
  // one-to-one, by recipient, exact body and the command's submission time window.
  if(["submitted","sending","sent","delivered","failed","partial","unknown"].includes(q.state)){
   const match=sent.find(m=>!matched.has(m.id)&&(q.kind==="mms"?m.kind==="mms"&&(q.recipients?.length>1?groupKey(q.recipients)===threadFor(m):normalizedNumber(m.address)===normalizedNumber(q.address)):m.kind!=="mms"&&normalizedNumber(m.address)===normalizedNumber(q.address))&&m.body===q.body&&m.date>=q.date-2000&&m.date<=(q.updated||q.date)+120000);
   if(match){matched.add(match.id);const index=messages.findIndex(m=>m.id===match.id);if(index>=0&&q.state!=="submitted")messages[index]={...messages[index],receipt:q.state,commandId:q.id};continue;}
  }
  messages.push({...q,thread:q.group?groupKey(q.recipients):conversationKey(q.address),outgoing:true,pending:true});
 }
 return messages;
}
async function decodeOutbox(commands){
 const owner=session?.id;
 if(!owner)return;
 const key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["decrypt"]);
 const result=new Map();
 for(const c of commands){
  if(!c.ciphertext)continue;
  try{
   const bytes=decode(c.ciphertext);
   const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:new TextEncoder().encode("send-v1:"+c.id+":"+owner),tagLength:128},key,bytes.slice(12));
   const m=JSON.parse(new TextDecoder().decode(plain));
   if(typeof m.address!=="string"||typeof m.body!=="string")continue;
   result.set(c.id,{id:"outbox:"+c.id,address:m.address,body:m.body,date:c.created_at*1000,updated:c.updated_at*1000,state:c.receipt||c.state,kind:m.kind||"sms",recipients:m.recipients,group:Array.isArray(m.recipients)&&m.recipients.length>1,attachment:m.attachment,queuedAttachments:m.attachments});
  }catch(e){/* Do not expose encrypted payload or key in errors. */}
 }
 if(forgetting||session?.id!==owner)return;
 for(const [id,q] of queuedMessages){
  // Preserve immediate optimistic sends while a racing GET still lacks them.
  if(!result.has(id)&&q.local&&Date.now()-q.date<120000)result.set(id,q);
 }
 queuedMessages.clear();for(const [id,q] of result)queuedMessages.set(id,q);
}
const openNotices=new Set();
let noticeChannel=null;
function threadFor(m){return m.thread||m.address;}
function closeNotices(){for(const n of openNotices)n.close();openNotices.clear();}
function updateTabTitle(){
 const count=unreadMessages.size;
 document.title=(count?"("+count+") ":"")+"Sonim Messages";
}
function isReading(key){return !document.hidden&&document.hasFocus()&&!newMessage&&active===key;}
function markThreadRead(key){
 for(const [id,thread] of unreadMessages)if(thread===key){
  if(readStates.get(id)!==1)pendingRead.add(id);
  unreadMessages.delete(id);
 }
 // Include known incoming messages for this thread, including those whose flags
 // have not arrived yet. Never mark a whole phone thread by timestamp.
 for(const m of allMessages.values())if(!m.outgoing&&threadFor(m)===key&&readStates.get(m.id)===0)pendingRead.add(m.id);
 saveNoticeSettings();updateTabTitle();if(pendingRead.size)syncReadStates();
}
function saveNoticeSettings(){
 if(!session||forgetting)return;
 const value={options:noticeOptions,unread:[...unreadMessages.entries()].slice(-2000),readCursor,readStates:[...readStates.entries()],pendingRead:[...pendingRead]};
 if(db&&persistent){
  const owner=session.id;
  writeCache(["meta"],tx=>tx.objectStore("meta").put(value,"notifications:"+owner)).catch(()=>{});
 }else{
  try{sessionStorage.setItem("sonim.notifications."+session.id,JSON.stringify(value));}catch{}
 }
}
function renderNoticeSettings(){
 const supported=typeof Notification!=="undefined";
 const allowed=supported&&Notification.permission==="granted";
 el("enableNotifications").textContent=!supported?"Notifications unavailable":Notification.permission==="denied"?"Notifications blocked":noticeOptions.enabled&&allowed?"Notifications on":"Enable notifications";
 el("enableNotifications").disabled=!supported||Notification.permission==="denied";
 el("notificationSound").checked=noticeOptions.sound;
 el("notificationPreview").checked=noticeOptions.preview;
}
async function restoreNoticeSettings(){
 try{
  const value=db&&persistent?await readCache("meta","notifications:"+session.id):JSON.parse(sessionStorage.getItem("sonim.notifications."+session.id)||"null");
  if(value){
   noticeOptions={enabled:!!value.options?.enabled,sound:!!value.options?.sound,preview:!!value.options?.preview};
   for(const row of value.unread||[])if(Array.isArray(row)&&typeof row[0]==="string"&&typeof row[1]==="string")unreadMessages.set(row[0],row[1]);
   if(Array.isArray(value.readStates)&&Number.isSafeInteger(value.readCursor)){
    for(const [id,state] of value.readStates)if(typeof id==="string"&&(state===0||state===1))readStates.set(id,state);
    readCursor=value.readCursor;
   }
   for(const id of value.pendingRead||[])if(typeof id==="string")pendingRead.add(id);
  }
 }catch{}
 renderNoticeSettings();updateTabTitle();renderHistory();
}
function unlockSound(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  if(!audioContext)audioContext=new AC();
  if(audioContext.state==="suspended")audioContext.resume().catch(()=>{});
 }catch{}
}
function playNoticeSound(){
 if(!noticeOptions.sound||!audioContext||audioContext.state!=="running")return;
 try{
  const t=audioContext.currentTime;
  for(const [freq,offset] of [[660,0],[880,.13]]){
   const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
   oscillator.type="sine";oscillator.frequency.value=freq;gain.gain.setValueAtTime(0,t+offset);
   gain.gain.linearRampToValueAtTime(.12,t+offset+.015);
   gain.gain.exponentialRampToValueAtTime(.001,t+offset+.15);
   oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(t+offset);oscillator.stop(t+offset+.16);
  }
 }catch{}
}
function openNotificationThread(message){
 window.focus();
 const key=threadFor(message);
 if(el("message").value.trim()&&(newMessage||active!==key)&&!confirm("Discard the current draft?"))return;
 if(active!==key||newMessage)el("message").value="";
 active=key;newMessage=false;el("destination").value=message.address;
 el("search").value="";el("contactsList").replaceChildren();markThreadRead(key);renderHistory();
}
function showNotice(message,count=1){
 if(!noticeOptions.enabled||typeof Notification==="undefined"||Notification.permission!=="granted")return;
 const members=groupMembers([message]);
 const title=noticeOptions.preview?(members.length>1?groupTitle(members):titleFor(message.address)):"Sonim Messages";
 const body=noticeOptions.preview?(count>1?count+" new messages · ":"")+(members.length>1?titleFor(message.address)+": ":"")+(message.body||"Multimedia message").slice(0,240):count>1?count+" new messages":"New message received";
 try{
  const n=new Notification(title,{body,tag:"sonim-"+threadFor(message),silent:true});
  openNotices.add(n);n.onclick=()=>{openNotificationThread(message);n.close();};
  n.onclose=()=>openNotices.delete(n);n.onerror=()=>openNotices.delete(n);
 }catch(e){el("enableNotifications").title="This browser cannot show desktop notifications";}
}
async function notifyNewMessages(messages){
 if(!messages.length)return;
 const groups=new Map();
 for(const m of messages){
  const key=threadFor(m);
  if(isReading(key)){pendingRead.add(m.id);continue;}
  unreadMessages.set(m.id,key);
  const prior=groups.get(key);groups.set(key,{message:m,count:(prior?.count||0)+1});
 }
 if(pendingRead.size){saveNoticeSettings();syncReadStates();}
 if(!groups.size)return;
 updateTabTitle();saveNoticeSettings();
 // Web Locks plus a short-lived localStorage marker suppress duplicate sounds/toasts across tabs.
 const owner=session?.id;
 const announce=()=>{
  if(forgetting||session?.id!==owner)return;
  let seen={};
  const storageKey="sonim.notice.dedup."+owner;
  try{seen=JSON.parse(localStorage.getItem(storageKey)||"{}");}catch{}
  const now=Date.now();
  for(const id of Object.keys(seen))if(now-seen[id]>86400000)delete seen[id];
  let audible=false;
  for(const {message,count} of groups.values()){
   if(seen[message.id]||readStates.get(message.id)===1||pendingRead.has(message.id)||Date.now()-message.date>notificationMaxAge)continue;
   seen[message.id]=now;audible=true;showNotice(message,count);
  }
  try{localStorage.setItem(storageKey,JSON.stringify(seen));}catch{}
  if(audible)playNoticeSound();
 };
 if(navigator.locks&&owner){try{await navigator.locks.request("sonim-notices-"+owner,announce);}catch{announce();}}
 else announce();
}
el("enableNotifications").addEventListener("click",async()=>{
 if(typeof Notification==="undefined")return;
 if(noticeOptions.enabled&&Notification.permission==="granted"){noticeOptions.enabled=false;closeNotices();}
 else{
  try{noticeOptions.enabled=(await Notification.requestPermission())==="granted";}catch{noticeOptions.enabled=false;}
 }
 renderNoticeSettings();saveNoticeSettings();
});
el("notificationSound").addEventListener("change",()=>{
 noticeOptions.sound=el("notificationSound").checked;
 if(noticeOptions.sound){unlockSound();}
 saveNoticeSettings();
});
el("notificationPreview").addEventListener("change",()=>{noticeOptions.preview=el("notificationPreview").checked;saveNoticeSettings();});
el("markAllRead").addEventListener("click",()=>{for(const id of unreadMessages.keys())if(readStates.get(id)!==1)pendingRead.add(id);unreadMessages.clear();closeNotices();saveNoticeSettings();updateTabTitle();renderHistory();syncReadStates();});
document.addEventListener("pointerdown",()=>{if(noticeOptions.sound)unlockSound();});
document.addEventListener("keydown",()=>{if(noticeOptions.sound)unlockSound();});
window.addEventListener("focus",()=>{if(ready&&!newMessage&&active){markThreadRead(active);renderHistory();}});
document.addEventListener("visibilitychange",()=>{if(ready&&!newMessage&&active&&isReading(active)){markThreadRead(active);renderHistory();}});
function renderHistory(){
 const query=el("search").value.trim().toLowerCase();
 renderSearchResults(query);
 const groups=new Map();
 for(const m of visibleMessages()){
  const k=threadFor(m);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(m);
 }
 if(active&&String(active).startsWith("group:")&&!groups.has(active)){for(const [k,msgs] of groups){const members=groupMembers(msgs);if(members.length>1&&"group:"+members.map(a=>normalizedNumber(a)||a.toLowerCase()).sort().join(",")===active){active=k;break;}}}
 if(active&&String(active).startsWith("pending:")&&!groups.has(active)){
  const number=String(active).slice(8);
  for(const [k,msgs] of groups){if(msgs.some(m=>normalizedNumber(m.address)===number&&!groupThread(k))){active=k;break;}}
 }
 const ordered=Array.from(groups.entries()).map(([k,msgs])=>[k,msgs.sort((a,b)=>a.date-b.date)])
   .filter(([k,msgs])=>!query||msgs.some(m=>m.address.toLowerCase().includes(query)||m.body.toLowerCase().includes(query)||titleFor(m.address).toLowerCase().includes(query)||groupTitle(groupMembers([m])).toLowerCase().includes(query)))
   .sort((a,b)=>b[1][b[1].length-1].date-a[1][a[1].length-1].date);
 const sidebarScroll=el("threads").scrollTop;
 el("threads").replaceChildren();
 if(!active&&!newMessage&&ordered.length){active=ordered[0][0];el("destination").value=ordered[0][1].slice(-1)[0].address;}
 for(const [k,msgs] of ordered){
  const last=msgs[msgs.length-1], b=document.createElement("button"),members=groupMembers(msgs),title=members.length>1?groupTitle(members):titleFor(last.address);
  b.className=k===active&&!newMessage?"active":"";
  const avatar=document.createElement("span");avatar.className="avatar";avatar.textContent=members.length>1?"👥":Array.from(title.trim())[0]?.toUpperCase()||"#";
  const info=document.createElement("span");info.className="threadinfo";
  const name=document.createElement("span");name.className="threadname";name.textContent=title;name.dir="auto";
  const preview=document.createElement("span");preview.className="threadpreview";preview.textContent=(last.outgoing?"You: ":members.length>1?titleFor(last.address)+": ":"")+(last.kind==="mms"?"[MMS] ":"")+(last.pending&&["queued","claimed"].includes(last.state)?"Sending · ":"")+last.body;preview.dir="auto";
  info.append(name,preview);
  const time=document.createElement("span");time.className="threadtime";
  const date=new Date(last.date);time.textContent=date.toDateString()===new Date().toDateString()?date.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):date.toLocaleDateString([],{month:"short",day:"numeric"});
  const unread=msgs.reduce((sum,m)=>sum+(unreadMessages.has(m.id)?1:0),0);
  if(unread)info.classList.add("unread");
  b.append(avatar,info,time);
  if(unread){const badge=document.createElement("span");badge.className="unreadCount";badge.textContent=unread>99?"99+":String(unread);b.append(badge);}
  b.addEventListener("click",()=>{
   if((k!==active||newMessage)&&!switchDraft())return;
   active=k;newMessage=false;el("destination").value=last.address;loadDraft();el("contactsList").replaceChildren();markThreadRead(k);renderHistory();
  });el("threads").append(b);
 }
 el("threads").scrollTop=sidebarScroll;
 loadDraft();
 const msgs=newMessage?[]:groups.get(active)||[];
 const address=msgs.length?msgs[msgs.length-1].address:"";
 el("threadTitle").textContent=newMessage?"New message":address?titleFor(address):"Select a conversation";
 el("threadNumber").textContent=address&&contactName(address)?address:"";
 el("recipientBox").hidden=!!address&&!newMessage;
 const members=groupMembers(msgs);
 const group=members.length>1;
 if(group){
  el("threadTitle").textContent=groupTitle(members);
  el("threadNumber").textContent=members.length+" participants · Group MMS";
  el("recipientBox").hidden=true;
 }
 selectedGroup=group?members:[];
 el("composeRow").hidden=false;
 el("contactsList").hidden=group;
 const container=el("messages"), currentThread=newMessage?"new":active;
 const oldScroll=container.scrollTop, nearBottom=container.scrollHeight-container.scrollTop-container.clientHeight<80;
 const changed=currentThread!==lastRenderedThread;
 const signature=JSON.stringify([members,msgs.map(m=>[m.id,m.receipt||m.state||"",m.address,m.group||false,group?titleFor(m.address):""])]);
 if(changed||lastRenderedCount!==msgs.length||signature!==lastRenderedSignature){
  clearMedia();container.replaceChildren();let lastDay="";
  for(const m of msgs){
   const date=new Date(m.date),day=date.toLocaleDateString();
   if(day!==lastDay){const divider=document.createElement("div");divider.className="dateDivider";divider.textContent=day;container.append(divider);lastDay=day;}
   const node=document.createElement("article");node.className=(m.outgoing?"out":"")+(m.pending&&!["sent","delivered"].includes(m.state)?" pending":"")+(["failed","partial","unknown","cancelled"].includes(m.receipt||m.state)?" error":"");
   node.dir="auto";
   if(group&&!m.outgoing){const sender=document.createElement("div");sender.className="groupSender";sender.textContent=titleFor(m.address);node.append(sender);}
   node.append(document.createTextNode(m.body));if(m.pending)for(const part of m.queuedAttachments|| (m.attachment?[m.attachment]:[])){const file=document.createElement("div");file.className="mmsPart";file.textContent="Attachment: "+part.name;node.append(file);}appendAttachments(node,m);
   const time=document.createElement("small");time.textContent=date.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});if(m.pending||m.receipt){
    const label=document.createElement("span");label.className="delivery";
    label.textContent=({queued:"Queued",claimed:"Sending…",sending:"Sending…",submitted:"Submitted · confirmation unavailable",sent:"✓ Sent",delivered:"✓✓ Delivered",failed:"Failed",partial:"Partially sent · check phone",unknown:"Check phone",cancelled:"Cancelled"})[m.receipt||m.state]||"Sending…";
    time.append(label);
   }
   node.append(time);
   const actions=document.createElement("div");actions.className="messageActions";
   if(!m.pending&&m.attachments?.length){const forward=document.createElement("button");forward.textContent="Forward MMS";forward.onclick=()=>forwardMms(m,forward);actions.append(forward);}
   if(m.body){const forward=document.createElement("button");forward.textContent="Forward text";forward.onclick=()=>forwardText(m);actions.append(forward);}
   if((m.receipt||m.state)==="failed"&&m.kind!=="mms"&&m.body){const retry=document.createElement("button");retry.textContent="Prepare retry";retry.onclick=()=>{if(!switchDraft())return;if(!confirm("Prepare a new SMS? Verify the previous message was not sent before pressing Send."))return;el("message").value=m.body;saveDraft();el("message").focus();};actions.append(retry);}
   if(actions.childNodes.length)node.append(actions);
   node.dataset.messageId=m.id;container.append(node);
  }
  container.scrollTop=changed||nearBottom?container.scrollHeight:oldScroll;
  lastRenderedThread=currentThread;lastRenderedCount=msgs.length;lastRenderedSignature=signature;
 }
}
el("newThread").addEventListener("click",()=>{
 if(!switchDraft())return;
 active=null;newMessage=true;loadDraft();el("contactsList").replaceChildren();renderHistory();el("destination").focus();
});
el("destination").addEventListener("input",renderSuggestions);
el("refresh").addEventListener("click",()=>{refreshHistory();refreshContacts();refreshOutbox();syncReadStates();});
el("message").addEventListener("input",saveDraft);
el("destination").addEventListener("input",saveDraft);
el("search").addEventListener("input",renderHistory);
el("diagnostics").addEventListener("click",async()=>{if(!session)return;const host=el("diagnosticResult");host.hidden=false;try{const d=await api("/api/diagnostics","GET",null,session.token);host.textContent="Storage: "+(d.used/1048576).toFixed(1)+" / "+(d.capacity/1048576).toFixed(0)+" MiB · Phone last seen: "+(d.lastSeen?new Date(d.lastSeen*1000).toLocaleString():"never")+" · Last upload: "+(d.lastUpload?new Date(d.lastUpload*1000).toLocaleString():"none")+" · Cached messages: "+allMessages.size;}catch(e){host.textContent=e.message;}});
function renderSearchResults(query){
 const host=el("searchResults");host.replaceChildren();host.hidden=!query;if(!query)return;
 const matches=[...allMessages.values()].filter(m=>m.body.toLowerCase().includes(query)||m.address.toLowerCase().includes(query)||titleFor(m.address).toLowerCase().includes(query)).sort((a,b)=>b.date-a.date);
 const count=document.createElement("small");count.textContent=matches.length+" matching messages"+(matches.length>100?" · showing newest 100":"");host.append(count);
 for(const m of matches.slice(0,100)){const b=document.createElement("button");b.textContent=titleFor(m.address)+" · "+new Date(m.date).toLocaleDateString()+" · "+m.body.slice(0,150);b.onclick=()=>{if(!switchDraft())return;active=threadFor(m);newMessage=false;el("destination").value=m.address;el("search").value="";loadDraft();renderHistory();[...el("messages").querySelectorAll("article")].find(n=>n.dataset.messageId===m.id)?.scrollIntoView({block:"center"});};host.append(b);}
}
let lastContactPoll=0,lastPoll=0;
function pollNow(force=false){
 if(!session||!ready||forgetting||Date.now()<retryAt)return;
 const now=Date.now();
 if(!force&&now-lastPoll<4500)return;
 lastPoll=now;
 refreshHistory();refreshOutbox();syncReadStates();
 if(now-lastContactPoll>=300000){lastContactPoll=now;refreshContacts();}
}
// Embedded browsers may report hidden even while their tab is visible.
// Never make visibility a requirement for synchronization.
setInterval(()=>pollNow(),10000);
window.addEventListener("focus",()=>pollNow(true));
window.addEventListener("pageshow",()=>pollNow(true));
window.addEventListener("online",()=>pollNow(true));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pollNow(true);});
let sendFollowup=null;
function followSentMessage(){
 if(sendFollowup!==null)clearInterval(sendFollowup);
 let checks=0;
 pollNow(true);
 sendFollowup=setInterval(()=>{
  if(!session||forgetting||++checks>24){clearInterval(sendFollowup);sendFollowup=null;return;}
  pollNow(true);
 },5000);
}

const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");
let outboxRefreshing=false;
async function refreshOutbox(){
 if(!session||!ready||forgetting||outboxRefreshing)return;
 outboxRefreshing=true;
 try{
  const r=await api("/api/outbox","GET",null,session.token);
  await decodeOutbox(r.commands);renderHistory();
  remoteEnabled=r.enabled;multiMms=!!r.multiMms;el("outgoingFile").multiple=multiMms;
  el("send").disabled=!remoteEnabled||sending;
  el("sendstatus").textContent=(r.online?"Phone connected":"Phone not recently seen")+" · "+(r.enabled?"Desktop sending enabled":"Enable desktop sending on your phone");
  const labels={queued:"Queued",claimed:"Processing",sending:"Sending…",submitted:"Submitted to Android (carrier confirmation unavailable)",sent:"Sent",delivered:"Delivered",failed:"Failed",partial:"Partially sent — check phone",unknown:"Uncertain — check phone before retrying",cancelled:"Cancelled"};
  el("outbox").textContent=r.commands.slice(0,8).map(c=>new Date(c.created_at*1000).toLocaleTimeString()+" · "+(labels[c.receipt||c.state]||c.state)).join("\\n");
 }catch(e){remoteEnabled=false;el("send").disabled=true;el("sendstatus").textContent=e.message;}
 finally{outboxRefreshing=false;}
}
function chooseAttachment(files){
 if(sending)return;
 const list=Array.from(files||[]);
 if(list.length>(multiMms?5:1)||list.reduce((n,f)=>n+f.size,0)>1048576||list.some(f=>!["image/jpeg","image/png","image/gif","audio/mpeg","video/mp4"].includes(f.type)||f.size<1)){el("sendstatus").textContent=multiMms?"Choose up to five supported files, 1 MiB total.":"Update your phone app for multiple attachments; one file up to 1 MiB is supported.";return;}
 selectedFile=list.length?list:null;el("attachmentName").textContent=list.map(f=>f.name+" · "+Math.ceil(f.size/1024)+" KB").join(", ");el("clearAttachment").hidden=!selectedFile;
}
el("outgoingFile").addEventListener("change",()=>chooseAttachment(el("outgoingFile").files));
function clearAttachment(){selectedFile=null;el("outgoingFile").value="";el("attachmentName").textContent="";el("clearAttachment").hidden=true;}
el("clearAttachment").addEventListener("click",clearAttachment);
el("message").addEventListener("paste",event=>{const files=[...event.clipboardData.items].filter(x=>x.kind==="file").map(x=>x.getAsFile()).filter(Boolean);if(files.length){event.preventDefault();chooseAttachment(files);}});
for(const target of [el("attachmentRow"),el("message")]){
 target.addEventListener("dragover",event=>{if([...event.dataTransfer.types].includes("Files")){event.preventDefault();el("attachmentRow").classList.add("dragging");}});
 target.addEventListener("dragleave",()=>el("attachmentRow").classList.remove("dragging"));
 target.addEventListener("drop",event=>{if(event.dataTransfer.files.length){event.preventDefault();el("attachmentRow").classList.remove("dragging");chooseAttachment(event.dataTransfer.files);}});
}
async function encryptOutgoing(key,aad,bytes){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const enc=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(aad),tagLength:128},key,bytes));
 const combined=new Uint8Array(iv.length+enc.length);combined.set(iv);combined.set(enc,iv.length);
 // Avoid a spread argument larger than the browser's argument limit.
 let binary="";for(let i=0;i<combined.length;i+=8192)binary+=String.fromCharCode(...combined.subarray(i,i+8192));
 return btoa(binary).split("+").join("-").split("/").join("_").replace(/=+$/,"");
}
el("send").addEventListener("click",async()=>{
 if(sending||!remoteEnabled||!session)return;
 const recipients=[...new Set((!newMessage&&selectedGroup.length>1?selectedGroup:el("destination").value.split(",")).map(v=>String(v).trim().replace(/[\\s()-]/g,"")))];
 const message=el("message").value,file=selectedFile;
 const isMms=recipients.length>1||!!file;
 if(recipients.length<1||recipients.length>30||recipients.some(v=>!/^\\+?[0-9]{3,20}$/.test(v))||(!message.trim()&&!file)||message.length>1600){el("sendstatus").textContent="Enter valid phone number(s) and a message or attachment.";return;}
 const address=recipients[0],target=JSON.stringify(recipients);
 if(pending&&(pending.target!==target||pending.message!==message||pending.file!==file)){
  if(!confirm("The previous send request may have been queued. Check its status before starting another. Continue?"))return;
  pending=null;
 }
 sending=true;el("send").disabled=true;
 try{
  if(!pending){
   const id=random(16),key=await crypto.subtle.importKey("raw",decode(session.key),"AES-GCM",false,["encrypt"]);
   const payload={address,body:message};
   const chunks=[];
   if(isMms){payload.kind="mms";payload.recipients=recipients;}
   if(file){
    if(file.length>1&&!multiMms)throw new Error("Phone does not support multiple attachments");
    const attachments=[];
    for(const item of file){
      const bytes=new Uint8Array(await item.arrayBuffer()),meta={name:item.name.slice(0,120),mime:item.type,bytes:bytes.length,chunks:Math.ceil(bytes.length/65536)};
      attachments.push(meta);
      for(let i=0;i<meta.chunks;i++)chunks.push(await encryptOutgoing(key,"outgoing-mms-v1:"+id+":"+session.id+":"+chunks.length,bytes.subarray(i*65536,(i+1)*65536)));
    }
    if(attachments.length===1)payload.attachment=attachments[0];else payload.attachments=attachments;
   }
   const data=await encryptOutgoing(key,"send-v1:"+id+":"+session.id,new TextEncoder().encode(JSON.stringify(payload)));
   pending={id,data,address,message,target,file,chunks,payload};
  }
  for(let i=0;i<pending.chunks.length;i++){
   el("sendstatus").textContent="Uploading encrypted attachment "+(i+1)+"/"+pending.chunks.length;
   await api("/api/outbox/chunk","POST",{id:pending.id,idx:i,data:pending.chunks[i]},session.token);
  }
  const accepted=await api("/api/outbox","POST",{id:pending.id,data:pending.data},session.token);
  queuedMessages.set(pending.id,{id:"outbox:"+pending.id,address,body:message,date:Date.now(),state:accepted.state||"queued",local:true,kind:isMms?"mms":"sms",recipients,group:recipients.length>1,attachment:pending.payload.attachment,queuedAttachments:pending.payload.attachments,thread:!newMessage?active:null});
  drafts.delete(draftSlot);persistDrafts();
  if(newMessage){active=isMms&&recipients.length>1?groupKey(recipients):conversationKey(address);newMessage=false;}
  pending=null;draftSlot=null;el("message").value="";clearAttachment();renderHistory();el("sendstatus").textContent="Queued on server · waiting for phone";followSentMessage();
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
  persistent=!!db&&el("remember").checked;
  if(persistent){try{await rememberSession();}catch(e){persistent=false;cacheWarning=" · Remembering unavailable";}}
  sessionStorage.setItem("sonim.session.v1",JSON.stringify(session));
  sessionStorage.removeItem("sonim.pending.v1");
  el("code").value="";linked(name);
 }catch(e){status(e.message);}finally{el("link").disabled=false;}
});
el("logout").addEventListener("click",forgetBrowser);
async function start(){
 el("link").disabled=true;
 try{
  db=await openCache();
  const saved=await readCache("meta","session");
  if(saved&&(!session||saved.id===session.id)){session=saved;persistent=true;}
  else if(session&&el("remember").checked&&!saved){
   // Existing tab sessions require explicit consent before becoming persistent.
   const consent=confirm("Keep this computer linked after closing the browser? Only choose OK on a private computer.");
   if(consent){persistent=true;await rememberSession();}
  }
 }catch(e){cacheWarning=" · Persistent storage unavailable";}
 if(session&&session.token){
  try{const r=await api("/api/session","GET",null,session.token);await linked(r.name);}
  catch(e){if(!forgetting){status("Could not verify previous session. Reload to retry or forget this browser.");el("logout").hidden=false;el("form").hidden=true;}}
 }
 el("link").disabled=false;
}
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});}
start();
`;
