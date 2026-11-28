const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
export async function onRequest({request,env}) {
  if(request.method!=="POST") return new Response(JSON.stringify({error:"Method tidak diizinkan"}),{status:405,headers});
  let body;try{body=await request.json()}catch{return new Response(JSON.stringify({error:"JSON tidak valid"}),{status:400,headers})}
  if(!env.ADMIN_PASSWORD) return new Response(JSON.stringify({error:"ADMIN_PASSWORD belum diatur di Environment Variables"}),{status:503,headers});
  const ok=typeof body.password==="string" && body.password.length>0 && body.password===env.ADMIN_PASSWORD;
  return new Response(JSON.stringify(ok?{ok:true}:{error:"Password admin salah"}),{status:ok?200:401,headers});
}
