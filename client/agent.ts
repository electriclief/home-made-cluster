// Qwen Pipeline Client Agent
// Runs as a system process on client machines
// Connects to master server at 192.168.1.100:3000

import { networkInterfaces, hostname } from 'os';

const SERVER_IP = '192.168.1.100';
const SERVER_PORT = 3000;
const SERVER_URL = `http://${SERVER_IP}:${SERVER_PORT}`;
const WS_URL = `ws://${SERVER_IP}:${SERVER_PORT}/ws`;

// Client configuration
const CLIENT_CONFIG = {
  name: hostname() || 'unknown-client',
  ip: '',
  capabilities: [] as string[],
  heartbeatInterval: 10000,
};

// Detect available capabilities
function detectCapabilities(): string[] {
  const capabilities: string[] = [];
  capabilities.push('ollama');
  capabilities.push('comfyui');
  capabilities.push('tts');
  capabilities.push('whisper');
  return capabilities;
}

// Get local IP address
function getLocalIp(): string {
  try {
    const nets = networkInterfaces();
    for (const [name, interfaces] of Object.entries(nets)) {
      if (!interfaces) continue;
      for (const iface of interfaces) {
        if (iface && iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch (err) {
    console.error('Error getting local IP:', err);
  }
  return 'unknown';
}

// WebSocket connection
let ws: any = null;
let heartbeatTimer: any = null;
let reconnectTimer: any = null;

function connect() {
  console.log(`Connecting to server at ${WS_URL}...`);
  
  ws = new WebSocket(WS_URL);
  
  ws.onopen = () => {
    console.log('Connected to server!');
    startHeartbeat();
    register();
  };
  
  ws.onmessage = (event: any) => {
    handleMessage(event.data);
  };
  
  ws.onclose = () => {
    console.log('Disconnected from server');
    stopHeartbeat();
    scheduleReconnect();
  };
  
  ws.onerror = (error: any) => {
    console.error('WebSocket error:', error);
  };
}

function register() {
  if (!ws) return;
  
  const message = {
    type: 'register',
    ip: CLIENT_CONFIG.ip,
    name: CLIENT_CONFIG.name,
    capabilities: CLIENT_CONFIG.capabilities
  };
  
  ws.send(JSON.stringify(message));
  console.log('Registered with server:', message);
}

function sendHeartbeat() {
  if (!ws) return;
  
  ws.send(JSON.stringify({
    type: 'heartbeat',
    timestamp: Date.now()
  }));
}

function startHeartbeat() {
  heartbeatTimer = setInterval(sendHeartbeat, CLIENT_CONFIG.heartbeatInterval);
}

function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  
  console.log('Reconnecting in 5 seconds...');
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 5000);
}

function handleMessage(data: string) {
  try {
    const message = JSON.parse(data);
    console.log('Received:', message);
    
    switch (message.type) {
      case 'registered':
        console.log('Registration confirmed. Client ID:', message.clientId);
        break;
      case 'heartbeat_ack':
        break;
      case 'job':
        handleJob(message.job);
        break;
      case 'client_connected':
        console.log('Another client connected:', message.client.name);
        break;
      case 'client_disconnected':
        console.log('Another client disconnected:', message.client.name);
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  } catch (err) {
    console.error('Error handling message:', err);
  }
}

async function handleJob(job: any) {
  console.log('Received job:', job);
  
  if (ws) {
    ws.send(JSON.stringify({
      type: 'job_ack',
      jobId: job.id,
      status: 'received'
    }));
  }
  
  setTimeout(() => {
    if (ws) {
      ws.send(JSON.stringify({
        type: 'job_complete',
        jobId: job.id,
        result: 'Job completed (placeholder)'
      }));
    }
  }, 1000);
}

// Main entry point
async function main() {
  console.log('========================================');
  console.log(' Qwen Pipeline Client Agent');
  console.log('========================================');
  console.log('');
  
  CLIENT_CONFIG.capabilities = detectCapabilities();
  console.log('Detected capabilities:', CLIENT_CONFIG.capabilities);
  
  CLIENT_CONFIG.ip = getLocalIp();
  console.log('Local IP:', CLIENT_CONFIG.ip);
  console.log('Client name:', CLIENT_CONFIG.name);
  console.log('');
  console.log('Connecting to server:', SERVER_URL);
  console.log('');
  
  connect();
  
  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    stopHeartbeat();
    if (ws) {
      ws.close();
    }
    process.exit(0);
  });
}

main().catch(console.error);
