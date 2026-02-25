import { spawn } from 'child_process';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

interface McpOptions {
  cwd?: string;
}

export async function mcpCommand(options: McpOptions): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // The MCP server entry is in the sibling @devplan/mcp package
  // Resolve relative to node_modules or workspace
  let mcpEntry: string;
  try {
    mcpEntry = resolve(__dirname, '../../mcp/dist/index.js');
  } catch {
    mcpEntry = 'devplan-mcp';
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
