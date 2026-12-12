import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
const root = process.cwd()
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif','.svg':'image/svg+xml','.gltf':'model/gltf+json'}
createServer((req,res)=>{
  try {
    let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html'
    const file=resolve(path)
    if(!file.startsWith(root+sep)||!statSync(file).isFile()) throw Error()
    res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream')
    createReadStream(file).pipe(res)
  } catch {res.writeHead(404);res.end()}
}).listen(process.env.PORT||5173,'127.0.0.1',()=>console.log('Showroom listening'))

