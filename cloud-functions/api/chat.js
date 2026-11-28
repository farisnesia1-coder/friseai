const cors = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
export async function onRequest({request,env}) {
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
  if(request.method!=="POST") return json({error:{message:"Method tidak diizinkan."}},405);
  if(!env.ENRAI_API_KEY) return json({error:{message:"Environment Variable ENRAI_API_KEY belum diatur."}},500);
  let payload;
  try { payload=await request.json(); } catch { return json({error:{message:"Body JSON tidak valid."}},400); }
  if(!Array.isArray(payload?.messages) || payload.messages.length===0) return json({error:{message:"messages tidak valid."}},400);
  const model=typeof payload.model==="string" && payload.model.length<100 ? payload.model : "Chatgpt";
  try {
    const upstream=await fetch("https://enrai.web.id/v1/chat/completions",{
      method:"POST",
      headers:{Authorization:`Bearer ${env.ENRAI_API_KEY}`,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({model,messages:payload.messages,temperature:0.7})
    });
    const body=await upstream.text();
    return new Response(body,{status:upstream.status,headers:cors});
  } catch(e) {
    return json({error:{message:"Tidak dapat menghubungi layanan Enrai: "+(e?.message||"network error")}},502);
  }
}
