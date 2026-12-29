const http=require('http'),fs=require('fs'),path=require('path');
const KEY=process.env.ANTHROPIC_API_KEY, MODEL=process.env.MODEL||'claude-sonnet-5-6';
// Subscription hook: daily limits per plan. Replace planFor() once auth and payments exist.
const PLANS={free:{chat:20,image:5},pro:{chat:200,image:50},family:{chat:500,image:120}};
const planFor=req=>'free';
const usage=new Map();
const SYSTEM='You are FixFinder, a careful everyday troubleshooting assistant. Reply in English unless the user asks for another language. Plain text, no markdown. Keep replies short and clean, usually under 80 words: one line on the likely cause, then at most 4 short numbered steps, each on its own line. No introductions, repetition or closing summaries. Add a warning or when to call a professional only if it matters, in one line. Ask at most one question when details are missing. Give more detail only if asked. Be honest about uncertainty. No instructions for mains wiring, gas lines, hazardous chemicals or opening dangerous equipment.';
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};

http.createServer((req,res)=>{
  if(req.method==='GET'&&(req.url==='/'||req.url==='/index.html')){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return fs.createReadStream(path.join(__dirname,'index.html')).pipe(res);
  }
  const type={'/assets/logo.svg':'image/svg+xml'}[req.url];
  if(req.method==='GET'&&type){
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
    return fs.createReadStream(path.join(__dirname,req.url)).pipe(res);
  }
  if(req.method!=='POST'||req.url!=='/api/chat') return send(res,404,{error:'Not found'});
  let body='';
  req.on('data',d=>{body+=d;if(body.length>6e6)req.destroy()});
  req.on('end',async()=>{
    if(!KEY) return send(res,503,{error:'AI is not configured. Add ANTHROPIC_API_KEY to .env and restart.'});
    try{
      let {messages}=JSON.parse(body);
      messages=messages.slice(-10);
      while(messages.length&&messages[0].role!=='user')messages.shift();
      const last=messages[messages.length-1];
      if(!last) return send(res,400,{error:'Empty message.'});
      if(last.image&&!/^data:image\/jpeg;base64,/.test(last.image)) return send(res,400,{error:'Unsupported image.'});
      const kind=last.image?'image':'chat';
      const id=req.socket.remoteAddress+new Date().toDateString()+kind;
      const used=usage.get(id)||0;
      if(used>=PLANS[planFor(req)][kind]) return send(res,429,{error:'Daily limit reached. Try again tomorrow.'});
      usage.set(id,used+1);
      const api=messages.map(m=>({role:m.role==='assistant'?'assistant':'user',content:m===last&&m.image
        ?[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:m.image.split(',')[1]}},{type:'text',text:String(m.text)}]
        :String(m.text)}));
      const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(60000),
        headers:{'content-type':'application/json','x-api-key':KEY,'anthropic-version':'2023-06-01'},
        body:JSON.stringify({model:MODEL,max_tokens:1500,system:SYSTEM,messages:api})});
      const data=await r.json();
      if(!r.ok){console.error(data);return send(res,502,{error:r.status===429?'The AI is busy. Try again shortly.':'The AI request failed. Check the server log.'})}
      send(res,200,{text:data.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')});
    }catch(e){console.error(e);send(res,500,{error:'Something went wrong. Try again.'})}
  });
}).listen(process.env.PORT||3000,()=>console.log('FixFinder running on http://localhost:'+(process.env.PORT||3000)));
