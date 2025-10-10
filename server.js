import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';

const app = express();

// cors för healthdiagnostics 
const allowed = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowed.includes('*')) return cb(null, true);
    cb(null, allowed.includes(origin));
  }
}));
app.use(express.json());

// healthcheck
app.get('/health', (_req, res) => res.json({ ok: true }));

// jwt-verify setup (HS256 default, RS256 om PUBLIC_KEY finns)
const ACCESS_KEY  = process.env.ACCESS_JWT_PUBLIC_KEY || process.env.ACCESS_JWT_SECRET;
const ACCESS_OPTS = process.env.ACCESS_JWT_PUBLIC_KEY
  ? { algorithms: ['RS256'] }
  : { algorithms: ['HS256'] };

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowed.includes('*') ? '*' : allowed,
  },
  transports: ['websocket'], 
});

//handshake auth: kräver access jwt i auth: token eller Bearer
io.use((socket, next) => {
  try {
    const raw = socket.handshake.auth?.token || socket.handshake.headers['authorization'];
    const token = raw?.startsWith('Bearer ') ? raw.slice(7) : raw;
    if (!token) return next(new Error('NO_TOKEN'));

    const decoded = jwt.verify(token, ACCESS_KEY, ACCESS_OPTS);

    const userId = String(decoded.sub ?? decoded.userId ?? '');
    const username = decoded.username || 'user';
    if (!userId) return next(new Error('BAD_TOKEN'));

    socket.user = { id: userId, username };
    next();
  } catch (e) {
    if (e.name === 'TokenExpiredError') return next(new Error('TOKEN_EXPIRED'));
    next(new Error('BAD_TOKEN'));
  }
});

//endast broadcast inom användarens “rum”
io.on('connection', (socket) => {
  const uid = socket.user.id;
  const room = `user:${uid}`;
  socket.join(room);

  // anslutnas status
  const sessions = io.sockets.adapter.rooms.get(room)?.size || 0;
  socket.emit('status', { connected: true, user: socket.user, sessions, ts: Date.now() });

  // paistar endast till egen användare
  socket.on('paste', (payload) => {
    const msg = {
      text: String(payload?.text ?? ''),
      from: socket.user.username,
      ts: Date.now(),
    };
    io.to(room).emit('paste', msg);
  });

  socket.on('disconnect', () => {
  });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log('WS Pastebin listening on :' + PORT);
  console.log('Allowed origins:', allowed.join(', ') || '*');
});