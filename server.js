import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';

const app = express();

app.use(cors());
app.use(express.json());

// healthcheck
app.get('/health', (req, res) => res.json({ ok: true }));

const ACCESS_KEY = process.env.ACCESS_JWT_PUBLIC_KEY || process.env.ACCESS_JWT_SECRET;
const ACCESS_OPTS = process.env.ACCESS_JWT_PUBLIC_KEY
  ? { algorithms: ['RS256'] }
  : { algorithms: ['HS256'] };

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  transports: ['websocket'] 
});

io.use((socket, next) => {
  try {
    const raw = socket.handshake.auth?.token || socket.handshake.headers['authorization'];
    const token = raw?.startsWith('Bearer ') ? raw.slice(7) : raw;
    if (!token) return next(new Error('NO_TOKEN'));

    const decoded = jwt.verify(token, ACCESS_KEY, ACCESS_OPTS);
    socket.user = { id: String(decoded.sub || ''), username: decoded.username || 'user' };
    next();
  } catch (e) {
    if (e.name === 'TokenExpiredError') return next(new Error('TOKEN_EXPIRED'));
    next(new Error('BAD_TOKEN'));
  }
});

io.on('connection', (socket) => {
  socket.emit('status', { connected: true, ts: Date.now(), user: socket.user });

  socket.on('paste', (payload) => {
    const msg = {
      text: String(payload?.text ?? ''),
      from: socket.user.username,
      ts: Date.now()
    };
    io.emit('paste', msg);
  });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log('WS Pastebin server listening on :' + PORT));
