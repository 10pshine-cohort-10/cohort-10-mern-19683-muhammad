import { io } from 'socket.io-client';
import { tokenStore } from './api';

// Subscribes to real-time note changes. Returns a function that disconnects.
export function connectRealtime(onChange) {
  const socket = io({ auth: { token: tokenStore.get() } });
  socket.on('notes:changed', onChange);
  return () => socket.disconnect();
}
