const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'docs');
const files = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/styles.css': ['styles.css', 'text/css'], '/app.js': ['app.js', 'text/javascript'] };
const port = Number(process.env.PROTOTYPE_PORT || 4174);

http.createServer((request, response) => {
  const asset = files[new URL(request.url, `http://localhost:${port}`).pathname];
  if (!asset) { response.writeHead(404); response.end('Not found'); return; }
  response.writeHead(200, { 'Content-Type': `${asset[1]}; charset=utf-8` });
  response.end(fs.readFileSync(path.join(root, asset[0])));
}).listen(port, '127.0.0.1', () => console.log(`Prototype: http://127.0.0.1:${port}`));
