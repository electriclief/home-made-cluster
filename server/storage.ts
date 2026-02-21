// Simple YAML-like file storage using JSON internally (minimal dependencies)
// Files are stored in a simple key-value format that's human-readable

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const DATA_DIR = join(import.meta.dir, '..', 'data');

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

function getFilePath(name: string): string {
  return join(DATA_DIR, `${name}.yaml`);
}

// Simple YAML-like format parser (handles basic structures)
function parseYaml(content: string): any {
  // For simplicity, we store as JSON but with .yaml extension
  // This avoids external dependencies while keeping files human-readable
  try {
    return JSON.parse(content);
  } catch {
    return {};
  }
}

function stringifyYaml(data: any): string {
  return JSON.stringify(data, null, 2);
}

export function loadFile(name: string): any {
  const path = getFilePath(name);
  if (!existsSync(path)) {
    return {};
  }
  const content = readFileSync(path, 'utf-8');
  return parseYaml(content);
}

export function saveFile(name: string, data: any): void {
  const path = getFilePath(name);
  writeFileSync(path, stringifyYaml(data), 'utf-8');
}

export function loadData(): { workers: any[], jobs: any, results: any } {
  return {
    workers: loadFile('workers'),
    jobs: loadFile('jobs'),
    results: loadFile('results')
  };
}

export function saveWorkers(data: any): void {
  saveFile('workers', data);
}

export function saveJobs(data: any): void {
  saveFile('jobs', data);
}

export function saveResults(data: any): void {
  saveFile('results', data);
}

// Initialize default files if they don't exist
export function initializeStorage(): void {
  const workersPath = getFilePath('workers');
  const jobsPath = getFilePath('jobs');
  const resultsPath = getFilePath('results');

  if (!existsSync(workersPath)) {
    saveFile('workers', {
      workers: [
        { ip: '192.168.1.101', name: 'laptop-1', capabilities: ['ollama', 'tts'], enabled: true },
        { ip: '192.168.1.102', name: 'desktop-1', capabilities: ['comfyui', 'whisper'], enabled: true }
      ]
    });
  }

  if (!existsSync(jobsPath)) {
    saveFile('jobs', {
      pending: [],
      processing: {},
      completed: {},
      failed: {}
    });
  }

  if (!existsSync(resultsPath)) {
    saveFile('results', {});
  }
}
