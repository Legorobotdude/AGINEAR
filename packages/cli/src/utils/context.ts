import {
  loadConfig,
  readMarkdownFile,
  parseTodoCST,
  todoDocumentFromCST,
  serializeTodo,
  writeMarkdownFile,
  parseRoadmapCST,
  roadmapDocumentFromCST,
  serializeRoadmap,
} from '@devplan/core';
import type { DevPlanConfig, TodoDocument, RoadmapDocument, TodoCST, RoadmapCST } from '@devplan/core';
import { error } from '../display/colors.js';

export interface TodoContext {
  config: DevPlanConfig;
  configDir: string;
  cst: TodoCST;
  doc: TodoDocument;
}

export interface RoadmapContext {
  config: DevPlanConfig;
  configDir: string;
  cst: RoadmapCST;
  doc: RoadmapDocument;
}

export async function loadTodoContext(): Promise<TodoContext> {
  const { config, configDir } = await loadConfig(process.cwd());
  if (!configDir) {
    console.error(error('Not an aginear project. Run `aginear init` first.'));
    process.exit(1);
  }

  let content: string;
  try {
    content = await readMarkdownFile(config.files.todo);
  } catch {
    // File doesn't exist yet - start with empty doc
    content = '# Todo\n';
  }

  const cst = parseTodoCST(content);
  const doc = todoDocumentFromCST(cst);

  return { config, configDir, cst, doc };
}

export async function saveTodo(ctx: TodoContext): Promise<void> {
  const content = serializeTodo(ctx.cst);
  await writeMarkdownFile(ctx.config.files.todo, content);
}

export async function loadRoadmapContext(): Promise<RoadmapContext> {
  const { config, configDir } = await loadConfig(process.cwd());
  if (!configDir) {
    console.error(error('Not an aginear project. Run `aginear init` first.'));
    process.exit(1);
  }

  let content: string;
  try {
    content = await readMarkdownFile(config.files.roadmap);
  } catch {
    content = '# Roadmap\n';
  }

  const cst = parseRoadmapCST(content);
  const doc = roadmapDocumentFromCST(cst);

  return { config, configDir, cst, doc };
}

export async function saveRoadmap(ctx: RoadmapContext): Promise<void> {
  const content = serializeRoadmap(ctx.cst);
  await writeMarkdownFile(ctx.config.files.roadmap, content);
}
