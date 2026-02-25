import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: {
      cli: 'packages/cli/src/index.ts',
      mcp: 'packages/mcp/src/index.ts',
      server: 'packages/web/src/server.ts',
    },
    format: 'esm',
    target: 'es2022',
    outDir: 'dist',
    clean: true,
    splitting: true,
    noExternal: [
      '@devplan/core',
      '@devplan/web',
      '@devplan/mcp',
    ],
    external: [
      'express',
      'ws',
      'chalk',
      'commander',
      'chokidar',
      '@modelcontextprotocol/sdk',
      'zod',
    ],
    outExtension() {
      return { js: '.js' };
    },
  },
]);
