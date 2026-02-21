// Client installer script generator

const SERVER_IP = '192.168.1.100';
const SERVER_PORT = 3000;

export function generateInstallerScript(type: 'ts' | 'bat'): string {
  if (type === 'bat') {
    return generateWindowsInstaller();
  }
  return generateClientAgent();
}

function generateWindowsInstaller(): string {
  return `@echo off
echo ========================================
echo  Qwen Pipeline Client Installer
echo ========================================
echo.

REM Check if Bun is installed
where bun >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Bun is not installed!
    echo Please install Bun from: https://bun.sh
    echo.
    echo Run: powershell -c "irm bun.sh/install.ps1 | iex"
    pause
    exit /b 1
)

echo [OK] Bun is installed
echo.

REM Create client directory
set CLIENT_DIR=%USERPROFILE%\\qwen-client
if not exist "%CLIENT_DIR%" (
    echo Creating client directory: %CLIENT_DIR%
    mkdir "%CLIENT_DIR%"
)

REM Download client agent
echo Downloading client agent from server...
powershell -c "Invoke-WebRequest -Uri 'http://${SERVER_IP}:${SERVER_PORT}/install/client' -OutFile '%CLIENT_DIR%\\client-agent.ts'"

REM Create config file
echo Creating configuration...
(
    echo module.exports = {
    echo   serverIp: '${SERVER_IP}',
    echo   serverPort: ${SERVER_PORT},
    echo   clientName: '%COMPUTERNAME%'
    echo };
) > "%CLIENT_DIR%\\config.js"

REM Create run script
echo Creating run script...
(
    echo @echo off
    echo cd /d "%CLIENT_DIR%"
    echo bun run client-agent.ts
) > "%CLIENT_DIR%\\run-client.bat"

echo.
echo ========================================
echo  Installation Complete!
echo ========================================
echo.
echo Client installed to: %CLIENT_DIR%
echo.
echo To run the client:
echo   1. Open: %CLIENT_DIR%\\run-client.bat
echo   2. Or run: bun run client-agent.ts
echo.
echo The client will connect to: http://${SERVER_IP}:${SERVER_PORT}
echo.
pause
`;
}

function generateClientAgent(): string {
  return `// Qwen Pipeline Client Agent
// Runs as a system process on client machines
// Connects to master server at ${SERVER_IP}:${SERVER_PORT}

const SERVER_IP = '${SERVER_IP}';
const SERVER_PORT = ${SERVER_PORT};
const SERVER_URL = \`http://\${SERVER_IP}:\${SERVER_PORT}\`;
const WS_URL = \`ws://\${SERVER_IP}:\${SERVER_PORT}/ws\`;

// Client configuration
const CLIENT_CONFIG = {
  name: process.env.COMPUTERNAME || 'unknown-client',
  ip: '', // Will be determined at runtime
  capabilities: [] as string[],
  heartbeatInterval: 10000, // 10 seconds
};

// Detect available capabilities
function detectCapabilities(): string[] {
  const capabilities: string[] = [];
  
  // Check for Ollama (port 11434)
  // In a real implementation, you'd check if the service is running
  capabilities.push('ollama');
  
  // Check for ComfyUI (port 8188)
  capabilities.push('comfyui');
  
  // Check for TTS
  capabilities.push('tts');
  
  // Check for Whisper
  capabilities.push('whisper');
  
  return capabilities;
}

// Get local IP address
async function getLocalIp(): Promise<string> {
  try {
    const { networkInterfaces } = await import('os');
    const nets = networkInterfaces();
    
    for (const [name, interfaces] of Object.entries(nets)) {
      if (!interfaces) continue;
      for (const iface of interfaces) {
        if (iface.family === 'IPv4' && !iface.internal) {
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
let ws: WebSocket | null = null;
let heartbeatTimer: any = null;
let reconnectTimer: any = null;

function connect() {
  console.log(\`Connecting to server at \${WS_URL}...\`);
  
  try {
    ws = new WebSocket(WS_URL);
    
    ws.onopen = () => {
      console.log('Connected to server!');
      startHeartbeat();
      
      // Register with server
      register();
    };
    
    ws.onmessage = (event) => {
      handleMessage(event.data);
    };
    
    ws.onclose = () => {
      console.log('Disconnected from server');
      stopHeartbeat();
      scheduleReconnect();
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  } catch (err) {
    console.error('Connection error:', err);
    scheduleReconnect();
  }
}

function register() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  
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
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  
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
        // Server acknowledged heartbeat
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
  
  // Acknowledge job
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'job_ack',
      jobId: job.id,
      status: 'received'
    }));
  }
  
  // TODO: Execute job based on type
  // - ollama: Call local Ollama API
  // - comfyui: Submit workflow
  // - tts: Generate audio
  // - whisper: Transcribe audio
  
  // For now, just mark as completed
  setTimeout(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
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
  
  // Detect capabilities
  CLIENT_CONFIG.capabilities = detectCapabilities();
  console.log('Detected capabilities:', CLIENT_CONFIG.capabilities);
  
  // Get local IP
  CLIENT_CONFIG.ip = await getLocalIp();
  console.log('Local IP:', CLIENT_CONFIG.ip);
  console.log('Client name:', CLIENT_CONFIG.name);
  console.log('');
  console.log('Connecting to server:', SERVER_URL);
  console.log('');
  
  // Connect to server
  connect();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\\nShutting down...');
    stopHeartbeat();
    if (ws) {
      ws.close();
    }
    process.exit(0);
  });
}

// Start the agent
main().catch(console.error);
`;
}
