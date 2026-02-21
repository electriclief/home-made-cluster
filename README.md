# Qwen Pipeline

Distributed task pipeline for AI/ML workloads across multiple machines. Built with Bun + TypeScript.

## Architecture

- **Server** (192.168.1.100): Central coordinator with web dashboard
- **Clients**: System processes running on client machines, connecting via WebSocket

## Quick Start

### Start the Server

```bash
bun run server/index.ts
```

Server will be available at: http://192.168.1.100:3000

### Install Clients

1. Open the dashboard in your browser: http://192.168.1.100:3000
2. Click "Download Windows Installer" to get the installer script
3. Run the installer on each client machine
4. Start the client agent on each machine

### Manual Client Setup

On each client machine:

```bash
# Download the client agent
curl http://192.168.1.100:3000/install/client -o client-agent.ts

# Run the client
bun run client-agent.ts
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Web dashboard |
| `/api/status` | GET | Server and client status |
| `/api/register` | POST | Register a new client |
| `/api/jobs` | GET | Get all jobs |
| `/api/jobs` | POST | Create a new job |
| `/install/client` | GET | Download client agent (.ts) |
| `/install/client.bat` | GET | Download Windows installer |

## Job Types

- `ollama` - LLM inference
- `comfyui` - Image generation workflows
- `tts` - Text-to-speech
- `whisper` - Audio transcription

## Creating Jobs

```bash
curl -X POST http://192.168.1.100:3000/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "type": "ollama",
    "payload": {
      "model": "llama3",
      "prompt": "Hello, world!"
    },
    "priority": "normal"
  }'
```

## File Structure

```
qwen_interface/
├── server/
│   ├── index.ts         # Main server entry
│   ├── websocket.ts     # WebSocket handlers
│   ├── api.ts           # HTTP API handlers
│   ├── storage.ts       # YAML file operations
│   └── installer.ts     # Client installer generator
├── client/
│   ├── agent.ts         # Client agent
│   └── config.ts        # Configuration
├── data/
│   ├── workers.yaml     # Known workers
│   ├── jobs.yaml        # Job queue
│   └── results.yaml     # Results storage
├── public/
│   └── index.html       # Dashboard
├── package.json
└── tsconfig.json
```

## Configuration

### Server IP

The server is configured to run on `192.168.1.100:3000`. To change this, update:
- `server/index.ts`: `SERVER_IP` and `SERVER_PORT`
- `server/installer.ts`: `SERVER_IP` and `SERVER_PORT`
- `client/agent.ts`: `SERVER_IP` and `SERVER_PORT`

### Known Workers

Edit `data/workers.yaml` to pre-configure known client machines:

```yaml
{
  "workers": [
    {
      "ip": "192.168.1.101",
      "name": "laptop-1",
      "capabilities": ["ollama", "tts"],
      "enabled": true
    }
  ]
}
```

## Development

```bash
# Install dependencies
bun install

# Run server in watch mode
bun run dev

# Run server normally
bun run start
```

## Notes

- No authentication required (trusted local network)
- YAML files used for all data storage
- Clients auto-reconnect on disconnect
- Heartbeat interval: 10 seconds
