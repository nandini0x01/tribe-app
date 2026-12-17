import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { loadStore } from './store.mjs';
import { createRateLimiter } from './security.mjs';
import { createApiRouter } from './routes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

let store = loadStore();
const getStore = () => store;
const setStore = (next) => {
  store = next;
};

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

// Basic cybersecurity headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use('/api', createRateLimiter({ windowMs: 60_000, max: 180 }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(type, payload) {
  const frame = JSON.stringify({ type, payload, ts: new Date().toISOString() });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}

app.use('/api', createApiRouter(getStore, setStore, broadcast));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'tribe-modular-monolith', time: new Date().toISOString() });
});

// Serve built frontend in production / single-port preview
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`TRIBE modular backend running on http://localhost:${PORT}`);
});
