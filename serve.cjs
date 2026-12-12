const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.mjs':'text/javascript', '.wasm':'application/wasm', '.jpg':'image/jpeg',
  '.png':'image/png', '.mp3':'audio/mpeg', '.svg':'image/svg+xml', '.json':'application/json'
};
http.createServer((request,response)=>{
  try {
    const url = new URL(request.url,'http://127.0.0.1');
    const file = path.resolve(__dirname,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    const relative = path.relative(__dirname,file);
    if(relative.startsWith('.') || path.isAbsolute(relative) || !fs.statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).on('error',()=>response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
}).listen(8888,'127.0.0.1',()=>console.log('http://127.0.0.1:8888/'));
