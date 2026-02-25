import { mkdir, writeFile, readFile, appendFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { DEFAULT_CONFIG } from '@devplan/core';
import { success, warn, dim } from '../display/colors.js';

export async function initCommand(): Promise<void> {
  const cwd = process.cwd();
  const devplanDir = join(cwd, '.devplan');
  const configPath = join(devplanDir, 'config.json');

  // Create .devplan directory
  if (!existsSync(devplanDir)) {
    await mkdir(devplanDir, { recursive: true });
  }

  // Write config.json
  if (existsSync(configPath)) {
    console.log(warn('.devplan/config.json already exists, skipping.'));
  } else {
    await writeFile(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf-8');
    console.log(success('Created .devplan/config.json'));
  }

  // Create default todo.md if it doesn't exist
  const todoPath = join(cwd, DEFAULT_CONFIG.files.todo);
  if (!existsSync(todoPath)) {
    const defaultTodo = `# Todo\n\n## Backlog\n`;
    await writeFile(todoPath, defaultTodo, 'utf-8');
    console.log(success(`Created ${DEFAULT_CONFIG.files.todo}`));
  }

  // Create default roadmap.md if it doesn't exist
  const roadmapPath = join(cwd, DEFAULT_CONFIG.files.roadmap);
  if (!existsSync(roadmapPath)) {
    const defaultRoadmap = `# Roadmap\n`;
    await writeFile(roadmapPath, defaultRoadmap, 'utf-8');
    console.log(success(`Created ${DEFAULT_CONFIG.files.roadmap}`));
  }

  // Append .devplan/ to .gitignore if not already present
  const gitignorePath = join(cwd, '.gitignore');
  const entry = '.devplan/';

  if (existsSync(gitignorePath)) {
    const content = await readFile(gitignorePath, 'utf-8');
    const lines = content.split('\n').map((l) => l.trim());
    if (!lines.includes(entry)) {
      const separator = content.endsWith('\n') ? '' : '\n';
      await appendFile(gitignorePath, `${separator}${entry}\n`, 'utf-8');
      console.log(success('Added .devplan/ to .gitignore'));
    } else {
      console.log(dim('.devplan/ already in .gitignore'));
    }
  } else {
    await writeFile(gitignorePath, `${entry}\n`, 'utf-8');
    console.log(success('Created .gitignore with .devplan/'));
  }

  console.log(dim('\naginear initialized. Edit todo.md to get started.'));
}
