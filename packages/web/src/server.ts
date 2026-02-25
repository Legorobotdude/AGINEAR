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
  apiOnly?: boolean;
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

  // Serve static client files (skip in API-only mode for dev)
  if (!options.apiOnly) {
    const clientDir = join(__dirname, 'client');
    if (existsSync(clientDir)) {
      app.use(express.static(clientDir));
      app.get('*', (_req, res) => {
        res.sendFile(join(clientDir, 'index.html'));
      });
    }
  }

  const maxRetries = 10;
  let currentPort = port;

  const server = await new Promise<ReturnType<typeof createServer>>((resolve, reject) => {
    const tryListen = (): void => {
      const s = createServer(app);
      s.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && currentPort - port < maxRetries) {
          currentPort++;
          tryListen();
        } else {
          reject(err);
        }
      });
      s.listen(currentPort, () => resolve(s));
    };
    tryListen();
  });

  if (currentPort !== port) {
    console.log(`Port ${port} in use, using ${currentPort} instead`);
  }
  console.log(`AGINEAR running at http://localhost:${currentPort}`);

  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const { pathname } = new URL(request.url ?? '/', `http://${request.headers.host}`);
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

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

  console.log(`Watching: ${todoPath}`);
  console.log(`Watching: ${roadmapPath}`);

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
}

// Allow direct execution via `node server.js`
const isDirectExecution = process.argv[1]?.endsWith('server.js') ||
  process.argv[1]?.endsWith('server.ts');

if (isDirectExecution) {
  const apiOnly = process.argv.includes('--api-only');
  const portFlag = process.argv.indexOf('--port');
  const port = portFlag !== -1 ? parseInt(process.argv[portFlag + 1], 10) : undefined;
  startServer({ apiOnly, port }).catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
