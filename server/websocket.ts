// WebSocket handler for real-time client connections

import type { ServerWebSocket } from 'bun';

interface ClientData {
  ip: string;
  name: string;
  capabilities: string[];
  lastHeartbeat: number;
}

// Track connected clients by WebSocket
const clients = new Map<ServerWebSocket<any>, ClientData>();

export function getClientCount(): number {
  return clients.size;
}

export function getAllClients(): ClientData[] {
  return Array.from(clients.values());
}

export function handleWebSocketMessage(ws: ServerWebSocket<any>, message: string) {
  try {
    const data = JSON.parse(message);
    
    switch (data.type) {
      case 'register':
        handleRegister(ws, data);
        break;
      case 'heartbeat':
        handleHeartbeat(ws, data);
        break;
      case 'capabilities':
        handleCapabilities(ws, data);
        break;
      default:
        console.log('Unknown message type:', data.type);
    }
  } catch (err) {
    console.error('Error parsing WebSocket message:', err);
  }
}

function handleRegister(ws: ServerWebSocket<any>, data: any) {
  const clientData: ClientData = {
    ip: data.ip || ws.remoteAddress || 'unknown',
    name: data.name || 'unknown-client',
    capabilities: data.capabilities || [],
    lastHeartbeat: Date.now()
  };
  
  clients.set(ws, clientData);
  console.log(`Client registered: ${clientData.name} (${clientData.ip})`);
  
  // Send acknowledgment
  ws.send(JSON.stringify({
    type: 'registered',
    clientId: clientData.ip,
    serverTime: Date.now()
  }));
  
  // Broadcast to all clients (new client connected)
  broadcast({
    type: 'client_connected',
    client: clientData
  }, ws);
}

function handleHeartbeat(ws: ServerWebSocket<any>, data: any) {
  const clientData = clients.get(ws);
  if (clientData) {
    clientData.lastHeartbeat = Date.now();
    ws.send(JSON.stringify({
      type: 'heartbeat_ack',
      serverTime: Date.now()
    }));
  }
}

function handleCapabilities(ws: ServerWebSocket<any>, data: any) {
  const clientData = clients.get(ws);
  if (clientData) {
    clientData.capabilities = data.capabilities || [];
    console.log(`Client ${clientData.name} updated capabilities:`, clientData.capabilities);
  }
}

export function handleWebSocketClose(ws: ServerWebSocket<any>) {
  const clientData = clients.get(ws);
  if (clientData) {
    console.log(`Client disconnected: ${clientData.name} (${clientData.ip})`);
    clients.delete(ws);
    
    // Broadcast to all remaining clients
    broadcast({
      type: 'client_disconnected',
      client: clientData
    });
  }
}

export function broadcast(message: any, excludeWs?: ServerWebSocket<any>) {
  const messageStr = JSON.stringify(message);
  for (const [ws] of clients.entries()) {
    if (ws !== excludeWs && ws.readyState === 1) { // WebSocket.OPEN
      ws.send(messageStr);
    }
  }
}

export function sendToClient(ws: ServerWebSocket<any>, message: any) {
  if (ws.readyState === 1) { // WebSocket.OPEN
    ws.send(JSON.stringify(message));
  }
}

// Check for stale clients (no heartbeat for 30 seconds)
export function checkStaleClients(): void {
  const now = Date.now();
  const staleThreshold = 30000; // 30 seconds
  
  for (const [ws, clientData] of clients.entries()) {
    if (now - clientData.lastHeartbeat > staleThreshold) {
      console.log(`Client stale, disconnecting: ${clientData.name}`);
      ws.close();
      clients.delete(ws);
    }
  }
}
