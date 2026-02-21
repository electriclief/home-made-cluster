# Distributed Task Pipeline Plan

## Overview
A minimal web-based orchestration system for distributing AI/ML workloads across fixed client machines on a local network. No authentication, no database dependencies - just simple YAML files and direct communication.

---

## Core Principles

1. **Minimal dependencies** - Use Bun/TypeScript fundamentals, avoid heavy libraries
2. **No authentication** - Trusted local network only
3. **YAML-based storage** - Simple file persistence, no database
4. **Fixed IP clients** - All workers have static IPs, pre-configured
5. **Connection-first** - Priority is establishing client/server communication
6. **Full system access** - Client agents run as system processes (not in browser)
7. **Web-based distribution** - Client software downloaded/installed via master server web UI

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CENTRAL SERVER                               │
│                    (192.168.1.100 - Static IP)                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Bun + TypeScript Server                      │  │
│  │  - HTTP API (native Bun)                                  │  │
│  │  - WebSocket for real-time                                │  │
│  │  - YAML file storage (jobs/, workers/, results/)          │  │
│  │  - Client installer download endpoint                     │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                  │
│         ┌────────────────────┴────────────────────┐             │
│         │              Web Dashboard              │             │
│         │  - Connection status                    │             │
│         │  - Client installer download            │             │
│         │  - Job queue management                 │             │
│         └─────────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                              │
                    HTTP + WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT MACHINES (Fixed IPs)                  │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐          │
│  │   Client    │    │   Client    │    │   Client    │          │
│  │ 192.168.1.x │    │ 192.168.1.x │    │ 192.168.1.x │          │
│  │  ┌───────┐  │    │  ┌───────┐  │    │  ┌───────┐  │          │
│  │  │ Agent │  │    │  │ Agent │  │    │  │ Agent │  │          │
│  │  │Process│  │    │  │Process│  │    │  │Process│  │          │
│  │  └───┬───┘  │    │  └───┬───┘  │    │  └───┬───┘  │          │
│  │        │      │    │        │      │    │        │           │
│  │  ┌─────┴────┐ │    │  ┌─────┴────┐ │    │  ┌─────┴────┐     │
│  │  │ Ollama   │ │    │  │ ComfyUI  │ │    │  │ Whisper  │     │
│  │  │ TTS      │ │    │  │ TTS      │ │    │  │ TTS      │     │
│  │  └──────────┘ │    │  └──────────┘ │    │  └──────────┘     │
│  └─────────────┘    └─────────────┘    └─────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

**Client Agent**: Full system process (like Node.js service) with complete machine access.
Downloads local services (Ollama, ComfyUI, etc.) and executes tasks directly on hardware.

---

## Phase 1: Connection Establishment (TOP PRIORITY)

### Goal
Get server running and clients connecting with visible status on web dashboard.

### 1.1 Server Setup
- [ ] **Bun server** listening on `192.168.1.100:3000`
- [ ] **WebSocket endpoint** `/ws` for real-time client connections
- [ ] **HTTP endpoints**:
  - `GET /` - Web dashboard (HTML)
  - `GET /api/status` - Server + connected clients status
  - `POST /api/register` - Client registration
  - `GET /install/client` - Download client installer script
- [ ] **YAML storage structure**:
  ```
  data/
  ├── workers.yaml    # Known fixed clients
  ├── jobs.yaml       # Job queue
  └── results.yaml    # Completed job results
  ```

### 1.2 Client Agent
- [ ] **System process** - Runs independently (not in browser), like a Node.js service
- [ ] **Download from server** - Access `http://192.168.1.100:3000/install/client` to get installer
- [ ] **Installation** - Script sets up agent to run on client machine
- [ ] **Connect to server** at `192.168.1.100:3000` via WebSocket
- [ ] **Send heartbeat** every 10 seconds
- [ ] **Report capabilities** (Ollama, ComfyUI, TTS, Whisper)
- [ ] **Full system access** - Can execute local services, read/write files, run commands

### 1.3 Web Dashboard (MVP)
- [ ] **Single HTML page** served by Bun (no framework initially)
- [ ] **Show server status** (online/offline)
- [ ] **Show connected clients** with IP and capabilities
- [ ] **Client installer download** - Button/link to download and install client agent
- [ ] **Auto-refresh** connection status via WebSocket

---

## Phase 2: Job Queue Basics

### 2.1 Job Submission
- [ ] **POST /api/jobs** - Create new job
- [ ] **Job types**: `ollama`, `comfyui`, `tts`, `whisper`
- [ ] **Store in jobs.yaml**

### 2.2 Job Dispatch
- [ ] **WebSocket push** - Send job to available client
- [ ] **Client acknowledgment** - Mark job as "processing"
- [ ] **Result storage** - Save to results.yaml

### 2.3 Dashboard Updates
- [ ] **Job list view** - Pending, processing, completed
- [ ] **Job details** - Type, target client, status, result

---

## Phase 3: Service Integration

### 3.1 Client-Side Service Execution
- [ ] **Ollama** - Call local Ollama API, return response
- [ ] **ComfyUI** - Submit workflow, poll for completion
- [ ] **TTS** - Generate audio, return file path
- [ ] **Whisper** - Transcribe audio, return text

### 3.2 File Transfer
- [ ] **Upload endpoint** - Client sends results to server
- [ ] **Download endpoint** - Server serves result files

---

## Technical Stack

| Component | Choice |
|-----------|--------|
| Runtime | **Bun** |
| Language | **TypeScript** |
| Server | **Bun.serve()** (native) |
| WebSocket | **Bun.serve().websocket** (native) |
| Storage | **YAML files** (js-yaml or minimal parser) |
| Frontend | **Vanilla HTML/JS** (no framework initially) |
| External deps | **Minimal to none** |

---

## Directory Structure

```
qwen_interface/
├── server/
│   ├── index.ts            # Main server entry
│   ├── websocket.ts        # WebSocket handlers
│   ├── api.ts              # HTTP API handlers
│   ├── storage.ts          # YAML file operations
│   └── installer.ts        # Client installer script generator
├── client/
│   ├── agent.ts            # Client agent source (compiled for download)
│   └── config.ts           # Fixed IP configuration
├── data/
│   ├── workers.yaml        # Known workers (pre-configured)
│   ├── jobs.yaml           # Job queue
│   └── results.yaml        # Results storage
├── public/
│   └── index.html          # Dashboard (served by Bun)
├── package.json
├── tsconfig.json
└── README.md
```

---

## File Formats

### workers.yaml (pre-configured known clients)
```yaml
workers:
  - ip: "192.168.1.101"
    name: "laptop-1"
    capabilities: ["ollama", "tts"]
    enabled: true
  - ip: "192.168.1.102"
    name: "desktop-1"
    capabilities: ["comfyui", "whisper"]
    enabled: true
```

### jobs.yaml
```yaml
pending:
  - id: "job-001"
    type: "ollama"
    payload:
      model: "llama3"
      prompt: "Hello"
    created: "2026-02-21T10:00:00Z"
processing: {}
completed: {}
failed: {}
```

### results.yaml
```yaml
job-001:
  status: "success"
  result: "Hello! How can I help you?"
  completed_at: "2026-02-21T10:00:05Z"
  worker_ip: "192.168.1.101"
```

---

## Next Steps (In Order)

1. **Create server skeleton** - `bun serve()` with WebSocket + basic HTTP
2. **Create workers.yaml** - Pre-configure fixed client IPs
3. **Create client agent** - System process that connects via WebSocket
4. **Create installer endpoint** - `/install/client` serves agent script
5. **Create dashboard HTML** - Show connection status + installer download
6. **Test connection** - Verify clients appear on dashboard when online

---

## Notes

- **No authentication** - Open access, trusted network only
- **No database** - YAML files for all persistence
- **Fixed IPs only** - Clients pre-configured in workers.yaml
- **Minimal imports** - Use Bun native APIs, avoid npm packages where possible
- **Priority #1** - Get connection status visible on dashboard
