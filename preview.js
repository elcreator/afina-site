import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain','.xml':'application/xml'}
const port=Number(process.env.PORT||8640)
createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"frame-ancestors 'none'")
 res.setHeader('Referrer-Policy','no-referrer')
 try {
  const path=new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html')
  if(!/^\/[a-zA-Z0-9_/-]+\.[a-z]+$/.test(path)||!types[extname(path)]) throw Error()
  const file=await readFile('dist'+path)
  res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':'no-store'})
  res.end(file)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
