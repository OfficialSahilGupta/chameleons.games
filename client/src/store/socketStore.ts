/**
 * socketStore.ts
 * A module-level singleton socket for DMs that is created once and shared.
 * This avoids the React double-invoke / StrictMode reconnect issue.
 */
import { io, Socket } from 'socket.io-client';

let dmSocket: Socket | null = null;
let currentToken: string | null = null;

export function getDMSocket(token: string): Socket {
  // Reuse if already connected with the same token
  if (dmSocket && currentToken === token) {
    return dmSocket;
  }

  // Disconnect old socket if token changed
  if (dmSocket) {
    dmSocket.disconnect();
    dmSocket = null;
  }

  const url = import.meta.env.PROD
    ? (import.meta.env.VITE_API_URL || window.location.origin)
    : `http://${window.location.hostname}:4001`;

  dmSocket = io(url, {
    withCredentials: true,
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  currentToken = token;
  return dmSocket;
}

export function disconnectDMSocket() {
  if (dmSocket) {
    dmSocket.disconnect();
    dmSocket = null;
    currentToken = null;
  }
}
