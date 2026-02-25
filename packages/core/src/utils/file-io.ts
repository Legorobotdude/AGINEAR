import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';

export async function readMarkdownFile(path: string): Promise<string> {
  if (!existsSync(path)) {
    throw new Error(`File not found: ${path}`);
  }
  return readFile(path, 'utf-8');
}

export async function writeMarkdownFile(path: string, content: string): Promise<void> {
  await writeFile(path, content, 'utf-8');
}
