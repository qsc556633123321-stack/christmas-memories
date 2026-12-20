const express=require('express'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite')
const app=express(),db=new DatabaseSync(process.env.WINTER_DB||'winter.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, number INTEGER, started INTEGER, mask INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0, score INTEGER DEFAULT 0, tried INTEGER DEFAULT 0, elapsed INTEGER);
CREATE TABLE IF NOT EXISTS wishes(id INTEGER PRIMARY KEY, name TEXT, note TEXT, created INTEGER);`)
const sql=(s)=>db.prepare(s)
const page=fs.readFileSync('index.html','utf8').replace('</body>','').replace('</html>','<script src="/wall.js"></script></html>')
 .replace('function ask(i){','function ask(i){window.track("start");')
 .replace('if(j!==key)','window.track("answer",i,j);if(j!==key)')
 .replace('lit.clear();','window.track("reset");lit.clear();')
app.disable('x-powered-by')
app.use((req,res,next)=>{res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});next()})
app.get('/',(_,res)=>res.send(page))
app.get('/wall.js',(_,res)=>res.sendFile(__dirname+'/wall.js'))
app.get('/api/wall',(_,res)=>res.json({
 wishes:sql('SELECT name,note,created FROM wishes ORDER BY id DESC LIMIT 50').all(),
 stats:sql('SELECT count(*) players,coalesce(sum(attempts),0) attempts FROM players WHERE attempts>0').get(),
 leaders:sql('SELECT number,score,elapsed FROM players WHERE elapsed IS NOT NULL ORDER BY score DESC,elapsed LIMIT 10').all()
}))
app.use(express.json({limit:'2kb'}))
const limits=new Map()
setInterval(()=>limits.clear(),60000).unref()
app.post('/api/:action',(req,res)=>{
 const bad=()=>res.sendStatus(400)
 if(!req.is('application/json')||!req.body)return bad()
 const {id,name,note,i,j}=req.body,action=req.params.action
 if(typeof id!=='string'||!/^\w{32}$/.test(id))return bad()
 const key=req.ip+':'+action,n=(limits.get(key)||0)+1;limits.set(key,n)
 if(n>(action==='wish'?120:3000))return res.sendStatus(429)
 const now=Date.now()
 if(action==='wish'){
 if(typeof note!=='string'||!note.trim()||note.length>90||typeof name!=='string'||name.length>12)return bad()
 const last=limits.get(id)||0
 if(now-last<4000)return res.sendStatus(429)
 limits.set(id,now)
 sql('INSERT INTO wishes(name,note,created) VALUES(?,?,?)').run(name.trim()||'匿名小熊',note.trim(),now)
 return res.sendStatus(201)
 }
 if(!['start','reset','answer'].includes(action))return bad()
 if(action==='answer'&&(!Number.isInteger(i)||i<0||i>4||!Number.isInteger(j)||j<0||j>2))return bad()
 let player=sql('SELECT * FROM players WHERE id=?').get(id)
 if(!player&&action!=='reset'){
 sql('INSERT INTO players(id,number,started) SELECT ?,count(*)+1,? FROM players').run(id,now)
 player=sql('SELECT * FROM players WHERE id=?').get(id)
 }
 if(action==='reset')sql('UPDATE players SET started=NULL,mask=0,score=0,tried=0,elapsed=NULL WHERE id=?').run(id)
 if(action==='start'&&!player.started)sql('UPDATE players SET started=? WHERE id=?').run(now,id)
 if(action==='answer'&&player.elapsed===null){
 const bit=1<<i,ok=[1,0,2,1,0][i]===j,mask=player.mask|(ok?bit:0)
 sql('UPDATE players SET mask=?,attempts=attempts+1,tried=?,score=score+?,elapsed=? WHERE id=?').run(mask,player.tried|bit,ok&&!(player.tried&bit)?1:0,mask===31?now-(player.started||now):null,id)
 }
 res.json({number:player?.number})
})
app.use((err,req,res,next)=>res.sendStatus(err.status||500))
app.listen(3000,'0.0.0.0',()=>console.log('Winter Post port 3000'))
