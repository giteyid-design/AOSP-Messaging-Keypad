// Phase 1: deployment and private database connectivity only.
// No message upload, retrieval, pairing or send endpoint is enabled yet.
const HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sonim Messages</title><style>body{font:16px system-ui;background:#f5f7fa;color:#17243a;margin:0}main{max-width:480px;margin:12vh auto;padding:24px;background:white;border:1px solid #dce3ed;border-radius:16px}h1{font-size:24px;margin:0 0 12px}p{line-height:1.5}small{color:#526176}</style><main><h1>Sonim Messages</h1><p>Sync server deployed. Device pairing is not enabled yet.</p><small>No messages, contacts or attachments are accepted by this preview.</small></main></html>`;
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response("Method not allowed", {status:405,headers:HEADERS});
    if (path === "/health") {
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return Response.json({status:"ok",phase:"infrastructure",syncEnabled:false},{headers:HEADERS});
      } catch {
        return Response.json({status:"unavailable"},{status:503,headers:HEADERS});
      }
    }
    if (path === "/") return new Response(request.method==="HEAD"?null:html,{headers:{...HEADERS,"Content-Type":"text/html; charset=utf-8"}});
    return new Response("Not found",{status:404,headers:HEADERS});
  }
};
