const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
export async function onRequest({request,env}) {
  const auth=request.headers.get("Authorization")||"";
  if(!env.ADMIN_PASSWORD || auth!==`Bearer ${env.ADMIN_PASSWORD}`) return new Response(JSON.stringify({error:"Tidak diizinkan"}),{status:401,headers});
  return new Response(JSON.stringify({apiKeyConfigured:!!env.ENRAI_API_KEY,model:"Chatgpt"}),{status:200,headers});
}
