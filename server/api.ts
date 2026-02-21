// HTTP API handlers

import type { Server } from 'bun';
import { loadData, saveJobs, initializeStorage } from './storage';
import { getAllClients, getClientCount } from './websocket';
import { generateInstallerScript } from './installer';

const SERVER_IP = '192.168.1.100';
const SERVER_PORT = 3000;

export function handleApiRequest(request: Request): Response | null {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // API routes
  if (path === '/api/status' && method === 'GET') {
    return handleGetStatus();
  }

  if (path === '/api/register' && method === 'POST') {
    return handleRegisterClient(request);
  }

  if (path === '/api/jobs' && method === 'GET') {
    return handleGetJobs();
  }

  if (path === '/api/jobs' && method === 'POST') {
    return handleCreateJob(request);
  }

  // Installer download
  if (path === '/install/client' && method === 'GET') {
    return handleGetInstaller();
  }

  if (path === '/install/client.bat' && method === 'GET') {
    return handleGetInstallerBat();
  }

  return null; // Not an API route, let main handler deal with it
}

function handleGetStatus(): Response {
  const data = loadData();
  const connectedClients = getAllClients();
  
  return json({
    server: {
      ip: SERVER_IP,
      port: SERVER_PORT,
      status: 'online',
      uptime: process.uptime()
    },
    clients: {
      connected: connectedClients,
      known: data.workers.workers || []
    },
    jobs: {
      pending: data.jobs.pending?.length || 0,
      processing: Object.keys(data.jobs.processing || {}).length,
      completed: Object.keys(data.jobs.completed || {}).length,
      failed: Object.keys(data.jobs.failed || {}).length
    }
  });
}

async function handleRegisterClient(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const { ip, name, capabilities } = body;
    
    // Load current workers, add new one if not exists
    const data = loadData();
    const workers = data.workers.workers || [];
    
    const existing = workers.find((w: any) => w.ip === ip);
    if (!existing) {
      workers.push({
        ip,
        name: name || `client-${ip.split('.').pop()}`,
        capabilities: capabilities || [],
        enabled: true
      });
      data.workers.workers = workers;
      saveWorkersData(data.workers);
    }
    
    return json({ success: true, ip, name, capabilities });
  } catch (err) {
    return json({ error: 'Invalid request body' }, 400);
  }
}

function handleGetJobs(): Response {
  const data = loadData();
  return json(data.jobs);
}

async function handleCreateJob(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const { type, payload, priority = 'normal' } = body;
    
    if (!type || !payload) {
      return json({ error: 'Missing type or payload' }, 400);
    }
    
    const validTypes = ['ollama', 'comfyui', 'tts', 'whisper'];
    if (!validTypes.includes(type)) {
      return json({ error: `Invalid job type. Must be one of: ${validTypes.join(', ')}` }, 400);
    }
    
    const data = loadData();
    const jobId = `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const job = {
      id: jobId,
      type,
      payload,
      priority,
      created: new Date().toISOString(),
      status: 'pending'
    };
    
    data.jobs.pending = data.jobs.pending || [];
    data.jobs.pending.push(job);
    saveJobs(data.jobs);
    
    return json({ success: true, jobId }, 201);
  } catch (err) {
    return json({ error: 'Invalid request body' }, 400);
  }
}

function handleGetInstaller(): Response {
  const script = generateInstallerScript('ts');
  return new Response(script, {
    headers: {
      'Content-Type': 'text/plain',
      'Content-Disposition': 'attachment; filename="client-agent.ts"'
    }
  });
}

function handleGetInstallerBat(): Response {
  const script = generateInstallerScript('bat');
  return new Response(script, {
    headers: {
      'Content-Type': 'text/plain',
      'Content-Disposition': 'attachment; filename="install-client.bat"'
    }
  });
}

function json(data: any, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Helper since we renamed the function
function saveWorkersData(data: any): void {
  const { saveFile } = require('./storage');
  saveFile('workers', data);
}
