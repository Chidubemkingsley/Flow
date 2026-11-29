/**
 * Serve the Flow app on every port from 8080 to 8085.
 *
 * Pollar checks the browser Origin header, so each of these origins must also
 * be registered in the dashboard (see scripts/register-origins.mjs). This
 * proxy just forwards HTTP to the single real Vite server on port 8082.
 */
import http from 'node:http';

const TARGET_PORT = 8080;
const PORTS = [8081, 8082, 8083, 8084, 8085]; // 8080 is the real Vite server

function forward(port) {
  return http.createServer((req, res) => {
    const options = {
      hostname: '127.0.0.1',
      port: TARGET_PORT,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `localhost:${port}` },
    };
    const upstream = http.request(options, (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    });
    upstream.on('error', (err) => {
      res.writeHead(502, { 'content-type': 'text/plain' });
      res.end(`Upstream error: ${err.message}`);
    });
    req.pipe(upstream);
  });
}

for (const port of PORTS) {
  const server = forward(port);
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} is already serving Flow — leaving it alone.`);
      return;
    }
    console.error(`Port ${port} failed:`, err.message);
  });
  server.listen(port, () => {
    console.log(`Flow proxy listening on http://localhost:${port} -> ${TARGET_PORT}`);
  });
}
