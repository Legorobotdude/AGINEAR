import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadConfig } from '@devplan/core';
import { registerTodoTools } from './tools/todo-tools.js';
import { registerRoadmapTools } from './tools/roadmap-tools.js';

function parseCwd(args: string[]): string {
  const cwdIdx = args.indexOf('--cwd');
  if (cwdIdx !== -1 && cwdIdx + 1 < args.length) {
    return args[cwdIdx + 1];
  }
  return process.cwd();
}

async function main(): Promise<void> {
  const cwd = parseCwd(process.argv.slice(2));
  const { config } = await loadConfig(cwd);

  const server = new McpServer({
    name: 'aginear',
    version: '0.1.2',
  });

  registerTodoTools(server, config.files.todo);
  registerRoadmapTools(server, config.files.roadmap);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('AGINEAR MCP server failed to start:', err);
  process.exit(1);
});
