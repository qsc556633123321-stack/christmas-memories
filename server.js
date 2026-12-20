const express=require('express'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite')
const app=express(),db=new DatabaseSync(process.env.WINTER_DB||'winter.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS wishes(id INTEGER PRIMARY KEY, name TEXT, note TEXT, created INTEGER);`)
const sql=(s)=>db.prepare(s)
const page=fs.readFileSync('index.html','utf8').replace('</body>','').replace('</html>','<script src="/wall.js"></script><script src="/village-client.js"></script></html>')
app.disable('x-powered-by')
app.use((req,res,next)=>{res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});next()})
app.get('/',(_,res)=>res.send(page))
app.get('/wall.js',(_,res)=>res.sendFile(__dirname+'/wall.js'))
app.get('/api/wall',(_,res)=>res.json({
 wishes:sql('SELECT name,note,created FROM wishes ORDER BY id DESC LIMIT 50').all(),
}))
app.use(express.json({limit:'2kb'}))
require('./village')(app)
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
 return res.sendStatus(404)
})
app.use((err,req,res,next)=>res.sendStatus(err.status||500))
app.listen(3000,'0.0.0.0',()=>console.log('Winter Post port 3000'))
