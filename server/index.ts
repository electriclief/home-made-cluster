// Main server entry point
// Bun + TypeScript server for Qwen Pipeline

import { initializeStorage, loadData } from './storage';
import { 
  handleWebSocketMessage, 
  handleWebSocketClose,
  checkStaleClients 
} from './websocket';
import { handleApiRequest } from './api';

const SERVER_IP = '192.168.1.100';
const SERVER_PORT = 3000;

// Initialize storage
initializeStorage();

// Read dashboard HTML
const dashboardHtml = Bun.file('./public/index.html');

// Start heartbeat checker (every 10 seconds)
setInterval(() => {
  checkStaleClients();
}, 10000);

// Create server
const server = Bun.serve({
  port: SERVER_PORT,
  hostname: '0.0.0.0',
  
  async fetch(req, srv) {
    const url = new URL(req.url);
    const path = url.pathname;
    
    // Try API routes first
    const apiResponse = handleApiRequest(req);
    if (apiResponse) {
      return apiResponse;
    }
    
    // Handle WebSocket upgrade
    if (path === '/ws') {
      const upgraded = srv.upgrade(req);
      if (!upgraded) {
        return new Response('WebSocket upgrade failed', { status: 400 });
      }
      return undefined; // WebSocket upgrade handled
    }
    
    // Serve dashboard HTML
    if (path === '/') {
      return dashboardHtml;
    }
    
    // Serve static files from public directory
    if (path.startsWith('/public/')) {
      const filePath = '.' + path;
      const file = Bun.file(filePath);
      if (await file.exists()) {
        return file;
      }
    }
    
    // 404
    return new Response('Not Found', { status: 404 });
  },
  
  websocket: {
    open(ws) {
      console.log('WebSocket client connected');
    },
    message(ws, message) {
      handleWebSocketMessage(ws, message.toString());
    },
    close(ws) {
      handleWebSocketClose(ws);
    },
  },
});

console.log('========================================');
console.log(' Qwen Pipeline Server');
console.log('========================================');
console.log('');
console.log(` Server running at: http://${SERVER_IP}:${SERVER_PORT}`);
console.log(` WebSocket endpoint: ws://${SERVER_IP}:${SERVER_PORT}/ws`);
console.log('');
console.log(' Endpoints:');
console.log('   GET  /              - Dashboard');
console.log('   GET  /api/status    - Server status');
console.log('   POST /api/register  - Register client');
console.log('   GET  /api/jobs      - Get jobs');
console.log('   POST /api/jobs      - Create job');
console.log('   GET  /install/client     - Download client agent (.ts)');
console.log('   GET  /install/client.bat - Download Windows installer');
console.log('');
console.log(' Press Ctrl+C to stop');
console.log('========================================');
