// 仅供本机开发：不写回源码，也不向浏览器提供整个项目目录。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const port = Number(process.env.PORT || 5173);
const host = '127.0.0.1';
const page = path.join(__dirname, 'index.html');
const icon = path.join(__dirname, 'favicon.ico');
const clients = new Set();

function snapshot() {
  const html = fs.readFileSync(page, 'utf8');
  const styles = [];
  // 只忽略内联样式的内容；增加、删除样式标签或修改属性仍然刷新页面。
  const structure = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, open, css, close) => {
      styles.push(css);
      return open + close;
    });
  const version = createHash('sha256').update(structure).digest('hex');
  return { html, version, styles };
}

function inject({ html, version }) {
  const client = `<script>
    (() => {
      const updates = new EventSource('/__updates');
      updates.onmessage = event => {
        const { version, styles } = JSON.parse(event.data);
        const nodes = document.querySelectorAll('style');
        if (version !== '${version}' || styles.length !== nodes.length) {
          updates.close();
          location.reload();
          return;
        }
        nodes.forEach((node, i) => {
          if (node.textContent !== styles[i]) node.textContent = styles[i];
        });
      };
      window.addEventListener('pagehide', () => updates.close());
    })();
  </script>`;
  return html.replace(/<link rel="icon"[^>]*>/i, '<link rel="icon" href="/favicon.ico">')
    .replace(/<\/body>/i, client + '</body>');
}

function send(res, { version, styles }) {
  res.write(`data: ${JSON.stringify({ version, styles })}\n\n`);
}

const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.headers.host !== `${host}:${port}` && req.headers.host !== `localhost:${port}`) {
    return res.writeHead(403).end();
  }
  const url = req.url.split('?')[0];
  try {
    if (url === '/' || url === '/index.html') {
      const body = inject(snapshot());
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(body);
    } else if (url === '/favicon.ico') {
      const data = fs.readFileSync(icon);
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(data);
    } else if (url === '/__updates') {
      const state = snapshot();
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
      clients.add(res);
      res.on('close', () => clients.delete(res));
      send(res, state); // 首次连接和断线重连时补齐漏掉的更新
    } else res.writeHead(404).end();
  } catch (error) {
    console.error(error.message);
    res.writeHead(503).end('Source unavailable');
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `端口 ${port} 已占用，请用 PORT=${port+1} npm run dev` : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`DeskMinute 热更新：http://${host}:${port}/`);
  // 监听文件状态，兼容编辑器以临时文件替换原文件的保存方式。
  fs.watchFile(page, { interval: 200 }, () => {
    try {
      const state = snapshot();
      if (state.html.trim()) for (const client of clients) send(client, state);
    } catch (error) { console.error(error.message); }
  });
});
