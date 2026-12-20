(()=>{
const idKey='winter-class-id'
let id=crypto.randomUUID().replaceAll('-',''),number,chain=Promise.resolve()
try{id=localStorage[idKey]||id;localStorage[idKey]=id}catch{}
async function post(path,fields){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,...fields})})
 if(!r.ok)throw Error(r.status===429?'請稍等幾秒再試一次。':'連線失敗，請稍後再試。')
 return path==='wish'?null:r.json()
}
window.track=(action,i,j)=>{
 chain=chain.then(()=>post(action,{i,j})).then(v=>{number=v.number}).catch(()=>{number='離線'})
}
const button=document.createElement('button')
button.textContent='✉ 許願牆';button.style.cssText='background:#ffdf9c;color:#392511;font-weight:bold;padding:10px 14px'
document.querySelector('nav').prepend(button)
const style=document.createElement('style')
style.textContent=`
@media(max-width:420px){.brand{font-size:14px;letter-spacing:0}.brand svg{width:24px}nav{gap:4px}nav button{padding:7px}}
#wall h2{margin:8px 0}#wall p{font-size:13px;margin:6px 0}
#wall article{display:block;width:auto;margin:8px 0;padding:12px 14px;border-radius:10px;background:#ffffff0e;text-align:left;overflow-wrap:anywhere}
#wall article b{color:#ffe49e;font-size:13px}#wall article div{margin-top:5px;white-space:pre-wrap}
#wall input,#wall textarea{margin:4px 0;padding:10px}
#wall button{margin:8px auto 15px}#wall summary{cursor:pointer;color:#ffda91;padding:9px 0}
#wall li{margin:8px 0}#wall #notes{max-height:35vh;overflow:auto}
`
document.head.append(style)
let draft='',nickname=''
button.onclick=()=>{
 result.hidden=true
 show(`<div id="wall"><small>WINTER POST · 04</small><h2 id="title">全班許願牆</h2>
 <p id="stats">正在讀取雪村的來信…</p>
 <details><summary>查看點燈排行榜</summary><p>五題完成後，依首次答對題數排序，同分比用時。重新挑戰會重設個人成績。</p><ol></ol></details>
 <form><input aria-label="暱稱" maxlength="12" placeholder="暱稱（可留空）"><textarea aria-label="願望" maxlength="90" rows="2" required placeholder="今年聖誕節，我希望……"></textarea>
 <p>所有持有連結的人都看得到留言，請勿填寫個資。</p>
 <button class="primary">掛上願望 ✦</button></form><p role="status"></p>
 <div id="notes"></div></div>`)
 const root=$('#wall'),form=root.querySelector('form'),[name,note,send]=form.elements
 name.value=nickname;note.value=draft
 form.oninput=()=>{nickname=name.value;draft=note.value}
 let last='',busy=false
 async function refresh(){
 if(busy)return
 busy=true
 try{
 const r=await fetch('/api/wall');if(!r.ok)throw Error()
 const {wishes,stats,leaders}=await r.json()
 root.querySelector('#stats').textContent=stats.players+' 人參與 · '+stats.attempts+' 次作答'+(number?' · 你是小熊 '+number:'')
 const ol=root.querySelector('ol')
 ol.replaceChildren()
 if(!leaders.length)ol.textContent='還沒有人完成，來搶第一名！'
 for(const l of leaders){let li=document.createElement('li');li.textContent='小熊 '+l.number+'　'+l.score+'/5　'+(l.elapsed/1000).toFixed(1)+' 秒';ol.append(li)}
 const notes=root.querySelector('#notes')
 if(last!==JSON.stringify(wishes)){
 last=JSON.stringify(wishes)
 notes.textContent=wishes.length?'':'還沒有留言，來掛上第一個願望吧！'
 for(const w of wishes){
 const a=document.createElement('article'),b=document.createElement('b'),d=document.createElement('div')
 b.textContent='✦ '+w.name+' · '+new Date(w.created).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})
 d.textContent=w.note;a.append(b,d);notes.append(a)
 }}
 }catch{root.querySelector('#stats').textContent='連線中斷，正在重試…'}finally{busy=false}
 }
 form.onsubmit=async e=>{
 e.preventDefault();const status=root.querySelector('[role=status]')
 if(!note.value.trim()){status.textContent='請先寫下願望。';return}
 send.disabled=true
 try{await post('wish',{name:name.value,note:note.value});draft=note.value='';status.textContent='你的願望已掛上聖誕樹！';await refresh();root.querySelector('#notes').scrollTop=0}
 catch(err){status.textContent=err.message}finally{send.disabled=false}
 }
 refresh()
 const timer=setInterval(()=>{if(!root.isConnected||!dlg.open)clearInterval(timer);else refresh()},3000)
}
})()
