const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":"*"};
export async function onRequest({request,env}) {
  if(request.method!=="GET") return new Response(JSON.stringify({error:"Method tidak diizinkan"}),{status:405,headers});
  return new Response(JSON.stringify({announcement:env.FRISS_ANNOUNCEMENT||""}),{status:200,headers});
}
