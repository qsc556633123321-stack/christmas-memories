;(()=>{
const css=document.createElement('style')
css.textContent=`
figure img{pointer-events:auto}
#village{order:6;margin-top:23px;width:min(350px,100%);text-align:left;background:#04172bd9;border:1px solid #ffffff36;border-radius:17px;padding:10px 15px;color:#f8eacd;box-shadow:0 6px 22px #00132755}
#village .line{display:flex;align-items:center;gap:7px;font-size:13px}
#online{margin-right:auto;font-weight:bold;color:#a5f9da}
#village button,#watch button{font-size:17px;padding:5px 7px;border-radius:10px;background:#ffffff12}
#village #quiet{font-size:12px;color:#ffe2ae}
#progress{height:4px;border-radius:4px;background:#FFFFFF21;margin:7px 0}
#progress div{height:100%;background:linear-gradient(90deg,#6adfc8,#ffce6d);border-radius:4px;transition:width .35s}
#news,#watch{font-size:13px;min-height:22px;line-height:22px;color:#fff1cf}
#watch{display:flex;align-items:center;justify-content:center;gap:8px;margin:-8px 0 12px}
#watch:empty{display:none}
.peer{position:fixed;top:0;left:0;z-index:5;pointer-events:none;color:#fff;font:bold 12px sans-serif;transition:transform .38s linear;white-space:nowrap;filter:drop-shadow(0 2px 4px #0008)}
.peer span{background:#061728e8;border:1px solid var(--tone);color:var(--tone);border-radius:15px;padding:4px 6px}
.peer:before{content:'➤';display:block;color:var(--tone);rotate:-132deg;width:18px;font-size:18px;line-height:20px}
@media(max-width:760px),(max-aspect-ratio:13/10){#village{margin:12px auto 0;padding:7px 12px}#extras{margin-top:8px}article p{margin:6px 0 10px}#page article{margin-top:0}#village .line{gap:5px}}
`
document.head.append(css)
const panel=document.createElement('div');panel.id='village'
panel.innerHTML=`<div class="line"><span id="online">連線中…</span><button id="wave" aria-label="揮手打招呼">👋</button><button id="heart" aria-label="送愛心">❤️</button><button id="quiet">隱身</button></div><div id="progress"><div></div></div><div id="news" aria-live="polite">雪村裡會分享你的游標與遊戲動態。</div>`
document.querySelector('main article').append(panel)
$('#help').addEventListener('click',()=>{
 const guide=document.createElement('p')
 guide.textContent='同一個雪村裡能看見彼此的場景游標、彩球和拉霸結果。點彩球、拆禮物、轉拉霸或打招呼，合計 12 次就能放煙火。想自己玩就按「隱身」。'
 box.querySelector('h2').after(guide)
})
const peers=new Map(),token=crypto.randomUUID().replaceAll('-',''),endpoint='/api/village'
const label=n=>'小熊 '+n,colors=['#ffb2c6','#ffdc7c','#93ffd8','#b3ceff','#e9baff']
let enabled=true,after=null,point=null,lastTouch=0,queue=[],me,count=0,charge=0,stamp=0,news='',running=false,timerId,epoch=0
const fallback=()=>count>1?'全村煙火 '+charge+' / 12　·　點彩球一起集氣':'邀朋友開同一個網址，一起玩吧！'
function display(){
 const latest=Date.now()-stamp<4100?news:''
 $('#news').textContent=enabled?(latest||fallback()):'已停止分享游標與遊戲動態'
 const w=$('#watch')
 if(!w)return
 if(!enabled){w.replaceChildren();return}
 if(!w.firstChild){
  w.innerHTML='<span></span><button aria-label="替大家加油">❤️</button>'
  w.lastChild.onclick=()=>send('heart')
 }
 w.firstChild.textContent=latest||('雪村在線 '+count+' 人　✦　煙火 '+charge+'/12')
}
function send(a){
 if(!enabled)return
 queue.push(a);queue=queue.slice(-6)
 if(!running)schedule(110)
}
window.villageSend=send
$('#wave').onclick=()=>send('wave')
$('#heart').onclick=()=>send('heart')
function move(e){
 if(!enabled||dlg.open)return
 const r=scene.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 if(x<.475||x>.965||y<.04||y>.95||!scene.contains(e.target)){point=null;return}
 point=[Math.round(x*1000),Math.round(y*1000)];lastTouch=Date.now()
}
document.addEventListener('pointermove',move)
document.addEventListener('pointerdown',move)
balls.forEach((el,i)=>el.addEventListener('click',()=>send('ball'+i)))
eggs.forEach((el,i)=>el.addEventListener('click',()=>send('egg'+i)))
$('#start').addEventListener('click',display)
function place(node,p){
 const r=scene.getBoundingClientRect()
 const x=Math.max(0,Math.min(innerWidth-82,r.left+p[0]*r.width/1000)),y=r.top+p[1]*r.height/1000
 node.style.transform='translate('+x+'px,'+y+'px)'
}
function updatePeers(list){
 const visible=new Set()
 for(const [n,p] of list){
  if(n===me||!p||visible.size>=25)continue
  visible.add(n)
  if(!peers.has(n)){
   const el=document.createElement('div');el.className='peer';el.style.setProperty('--tone',colors[n%5])
   const tag=document.createElement('span');tag.textContent='🐻 '+label(n);el.append(tag)
   document.body.append(el);peers.set(n,el)
  }
  place(peers.get(n),p)
 }
 for(const [n,el] of peers)if(!visible.has(n)){el.remove();peers.delete(n)}
}
function actionEvent({num,action:a}){
 const mine=num===me
 const who=mine?'你':label(num)
 let text=''
 if(a==='party'){
  text='🎆 全村一起點亮了聖誕夜！'
  if($('#slots')&&dlg.open){
   if(!still())for(let j=0;j<24;j++){
    const p=document.createElement('span');p.textContent='✨';p.style.left=Math.random()*95+'%';$('#confetti').append(p)
    p.animate({transform:['translateY(0)','translateY(680px)']},{duration:1900,delay:j*40}).onfinish=()=>p.remove()
   }
  }else fireworks()
 }else if(a==='heart'||a==='wave'){
  const icon=a==='wave'?'👋':'❤️';text=who+(a==='wave'?' 跟大家揮揮手 ':' 送出愛心 ')+icon
  for(let j=0;j<8;j++)particle(innerWidth*(.2+Math.random()*.55),innerHeight*.78,Math.random()*120-60,-innerHeight*.55,icon,'#ffa5ac',1800,j*90,24)
 }else if(a==='pull')text=who+' 正在轉拉霸 🎰'
 else if(a.startsWith('roll')){
  const icons=[...a.slice(4)].map(k=>symbols[k]).join('')
  text=who+' 轉出 '+icons+(new Set(a.slice(4)).size===1?' 🎉':'')
 }else if(a==='wish')text=who+' 掛上了一個願望 ✉'
 else if(a.startsWith('egg')||a.startsWith('ball')){
  const i=Number(a.slice(-1)),egg=a.startsWith('egg'),el=(egg?eggs:balls)[i]
  text=who+(egg?[' 摸了摸小熊 🐻',' 拆開音樂盒 🎵',' 點燃了煙火 🎆',' 換了極光顏色 🌈',' 許了個願 🌠'][i]:' 彈了'+names[i]+'彩球 '+charms[i])
  if(!mine){
   const r=el.getBoundingClientRect()
   if(!still())el.animate([{filter:'brightness(2.2)',scale:1.18},{filter:'brightness(1)',scale:1}],{duration:710})
   for(let j=0;j<6;j++)particle(r.left+r.width/2,r.top+r.height/2,Math.random()*110-55,-35-Math.random()*95,egg?['♥','♪','✦','🌈','★'][i]:charms[i],colors[num%5],1150,j*50)
  }
 }
 if(text){news=text;stamp=Date.now()}
}
function schedule(ms){clearTimeout(timerId);if(enabled&&!document.hidden)timerId=setTimeout(sync,ms)}
async function sync(){
 if(running||!enabled||document.hidden)return
 running=true
 const current=epoch,actions=queue.splice(0,6)
 let wait=420
 try{
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,point:Date.now()-lastTouch<3500&&!dlg.open?point:null,after,actions}),signal:AbortSignal.timeout(5000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(epoch!==current)return
 me=data.me;after=data.seq;count=data.people.length;charge=data.charge
 $('#online').textContent='● '+count+' 人在線 · 你是'+label(me)
 $('#progress div').style.width=charge/12*100+'%'
 updatePeers(data.people)
 for(const event of data.events)actionEvent(event)
 if(data.events.some(e=>e.action==='party'))news='🎆 全村一起點亮了聖誕夜！'
 display()
 }catch{
 if(current===epoch){$('#online').textContent='連線中斷，重試中';updatePeers([]);wait=1800}
 }finally{running=false;schedule(queue.length?110:wait)}
}
function leave(){
 epoch++;clearTimeout(timerId);updatePeers([]);queue=[];point=null;after=null;stamp=0
 navigator.sendBeacon(endpoint,new Blob([JSON.stringify({token,leave:true})],{type:'application/json'}))
}
$('#quiet').onclick=()=>{
 enabled=!enabled
 $('#quiet').textContent=enabled?'隱身':'加入雪村'
 $('#online').textContent=enabled?'連線中…':'單人模式'
 $('#wave').hidden=$('#heart').hidden=!enabled
 $('#wave').style.display=$('#heart').style.display=enabled?'':'none'
 if(enabled)schedule(150);else {leave();$('#progress div').style.width='0'}
 display()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else schedule(150)})
addEventListener('pagehide',leave)
addEventListener('pageshow',()=>schedule(100))
schedule(100)
})()
