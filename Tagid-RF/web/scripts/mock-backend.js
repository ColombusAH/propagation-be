/* eslint-disable no-undef */
/* Lightweight mock backend for E2E: serves HTTP 200 for any path on port 8000
   and a simple WebSocket echo server at ws://localhost:5001/ws/rfid
*/
import http from 'http';
import { WebSocketServer } from 'ws';

const httpPort = process.env.MOCK_BACKEND_PORT ? Number(process.env.MOCK_BACKEND_PORT) : 8000;

const server = http.createServer((req, res) => {
  // Simple health and API stubs
  if (req.url === '/health' || req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }
  // Return a generic JSON response for API calls
  if (req.url && req.url.startsWith('/api')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ mocked: true, path: req.url }));
    return;
  }
  // Fallback: serve minimal HTML for root
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end('<html><body>Mock backend</body></html>');
});

server.listen(httpPort, () => {
  console.log(`[mock-backend] HTTP server listening on http://localhost:${httpPort}`);
});

// WebSocket server bound to the same HTTP server at path /ws/rfid
const wss = new WebSocketServer({ server, path: '/ws/rfid' });

wss.on('connection', (ws) => {
  console.log('[mock-backend] WS client connected');
  ws.on('message', (msg) => {
    try {
      const parsed = JSON.parse(msg.toString());
      ws.send(JSON.stringify({ echo: parsed }));
    } catch {
      ws.send(JSON.stringify({ echo: msg.toString() }));
    }
  });
  ws.on('close', () => console.log('[mock-backend] WS client disconnected'));
});

wss.on('headers', () => console.log(`[mock-backend] WS server bound on ws://localhost:${httpPort}/ws/rfid`));

// handle SIGTERM to close servers
process.on('SIGINT', () => {
  console.log('[mock-backend] Shutting down');
  wss.close();
  server.close(() => process.exit(0));
});
