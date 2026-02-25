import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { resolve, join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { existsSync } from 'fs';
import {
  loadConfig,
  readMarkdownFile,
  parseTodoCST,
  todoDocumentFromCST,
  parseRoadmapCST,
  roadmapDocumentFromCST,
} from '@devplan/core';
import { createRoutes } from './api/routes.js';
import { createFileWatcher, type FileWatcher } from './api/file-watcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export interface ServerOptions {
  port?: number;
  cwd?: string;
}

export async function startServer(options: ServerOptions = {}): Promise<void> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const { config } = await loadConfig(cwd);
  const port = options.port ?? config.gui.port;

  const todoPath = resolve(cwd, config.files.todo);
  const roadmapPath = resolve(cwd, config.files.roadmap);

  const app = express();
  app.use(express.json());

  // API routes
  app.use(createRoutes({ todoPath, roadmapPath }));

  // Serve static client files
  const clientDir = join(__dirname, 'client');
  if (existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get('*', (_req, res) => {
      res.sendFile(join(clientDir, 'index.html'));
    });
  }

  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  function broadcast(message: object): void {
    const data = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
  }

  // File watcher
  let watcher: FileWatcher | null = null;

  if (existsSync(todoPath) || existsSync(roadmapPath)) {
    watcher = createFileWatcher({
      todoPath,
      roadmapPath,
      debounceMs: 300,
      onTodoChange: async () => {
        try {
          const raw = await readMarkdownFile(todoPath);
          const cst = parseTodoCST(raw);
          const doc = todoDocumentFromCST(cst);
          broadcast({ type: 'todos_updated', data: doc });
        } catch (err) {
          console.error('Error reading todo file on change:', err);
        }
      },
      onRoadmapChange: async () => {
        try {
          const raw = await readMarkdownFile(roadmapPath);
          const cst = parseRoadmapCST(raw);
          const doc = roadmapDocumentFromCST(cst);
          broadcast({ type: 'roadmap_updated', data: doc });
        } catch (err) {
          console.error('Error reading roadmap file on change:', err);
        }
      },
    });
  }

  // WebSocket connection handler
  wss.on('connection', (ws) => {
    ws.on('error', (err) => {
      console.error('WebSocket client error:', err);
    });
  });

  // Graceful shutdown
  const shutdown = async (): Promise<void> => {
    console.log('\nShutting down...');
    if (watcher) await watcher.close();
    wss.close();
    server.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.listen(port, () => {
    console.log(`DevPlan GUI running at http://localhost:${port}`);
    console.log(`Watching: ${todoPath}`);
    console.log(`Watching: ${roadmapPath}`);
  });
}

// Allow direct execution via `node server.js`
const isDirectExecution = process.argv[1]?.endsWith('server.js') ||
  process.argv[1]?.endsWith('server.ts');

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
