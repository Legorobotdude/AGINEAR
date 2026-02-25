import { spawn } from 'child_process';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

interface McpOptions {
  cwd?: string;
}

export async function mcpCommand(options: McpOptions): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Look for mcp entry point: first as sibling (published bundle), then workspace layout
  const candidates = [
    join(__dirname, 'mcp.js'),                    // published: dist/mcp.js next to dist/cli.js
    resolve(__dirname, '../../mcp/dist/index.js'), // workspace: packages/mcp/dist/index.js
  ];

  const mcpEntry = candidates.find(existsSync);
  if (!mcpEntry) {
    console.error('MCP server entry point not found. Run `pnpm -r build` first.');
    process.exit(1);
  }

  const child = spawn('node', [mcpEntry, '--cwd', cwd], {
    stdio: 'inherit',
    cwd: resolve(cwd),
  });

  child.on('error', (err) => {
    console.error('Failed to start MCP server:', err.message);
    process.exit(1);
  });

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}
