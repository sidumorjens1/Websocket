# WebSocket server

A small Node.js / Socket.IO backend for the VirtualBoard / WS Pastebin study project. Clients authenticate with a JWT and can send text to their own user-specific room.

## Run

1. Run `npm install`.
2. Set `ACCESS_JWT_SECRET` to the same private JWT secret used by the VirtualBoard Auth API. For RS256 instead configure `ACCESS_JWT_PUBLIC_KEY`. The server must have one of these values to verify tokens.
3. Optionally set `ALLOWED_ORIGINS` (comma-separated client URLs) and `PORT` (default 8080).
4. Run `npm start`.

Health endpoint: `GET /health`. Socket.IO connections use WebSocket transport and a JWT under `auth.token`. Events: `paste` (send/receive text) and `status`.

Related components: [Auth API](https://github.com/william-skogberg/VirtualBoard), [browser client](https://github.com/william-skogberg/Websocket-Client) and [Electron client](https://github.com/william-skogberg/Websocket-Client-Electron).

**Scope:** student demo. Do not use for sensitive messages or expose it to the public without reviewing limits, authentication and origin configuration.
