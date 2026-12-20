// This room only holds ephemeral game state. Never expose client tokens.
module.exports = function village(app) {
 const room=new Map(),events=[]
 const allowed=new Set(['wave','heart','spin','pull','wish',...Array.from({length:5},(_,i)=>'ball'+i),...Array.from({length:5},(_,i)=>'egg'+i)])
 let serial=0,seq=0,charge=0
 const clock=()=>Date.now()
 function prune(){
  const now=clock()
  for(const [id,p] of room)if(now-p.at>8500)room.delete(id)
  while(events.length&&(events[0].at<now-5500||events.length>80))events.shift()
  if(!room.size)charge=0
 }
 setInterval(prune,2000).unref()
 app.get('/village-client.js',(_,res)=>res.sendFile(__dirname+'/village-client.js'))
 app.post('/api/village',(req,res)=>{
  const {token,point,actions,after,leave}=req.body||{}
  if(typeof token!=='string'||!/^([a-f0-9]{32})$/.test(token))return res.sendStatus(400)
  if(leave){room.delete(token);return res.sendStatus(204)}
  if(!Array.isArray(actions)||actions.length>6||!actions.every(x=>typeof x==='string'&&(allowed.has(x)||/^roll[0-5]{3}$/.test(x))))return res.sendStatus(400)
  if(point!==null&&(!Array.isArray(point)||point.length!==2||!point.every(x=>Number.isInteger(x)&&x>=0&&x<=1000)))return res.sendStatus(400)
  const now=clock()
  let p=room.get(token)
  if(!p){
   if(room.size>=100)return res.sendStatus(503)
   p={num:++serial,at:0,last:0}
   room.set(token,p)
  }
  if(now-p.at<75)return res.sendStatus(429)
  p.at=now;p.point=point
  const push=action=>events.push({action,num:p.num,at:now,id:++seq})
  if(now-p.last>=180&&actions.length){
   p.last=now
   for(const action of actions.slice(-3)){
    push(action)
    if(action!=='spin'&&!action.startsWith('roll')&&++charge===12){charge=0;push('party')}
   }
  }
  prune()
  res.json({me:p.num,people:[...room.values()].map(q=>[q.num,q.point]),charge,seq,
    events:events.filter(e=>after===null?e.num===p.num:e.id>after||after>seq)})
 })
}
