import { startServer } from '@devplan/web';

interface ServeOptions {
  port?: string;
}

export async function serveCommand(options: ServeOptions): Promise<void> {
  const port = options.port ? parseInt(options.port, 10) : undefined;
  await startServer({ port, cwd: process.cwd() });
}
