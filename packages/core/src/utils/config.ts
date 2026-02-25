import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import type { DevPlanConfig } from '../schema/types.js';
import { DEFAULT_CONFIG } from '../schema/defaults.js';

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    const sourceVal = source[key];
    const targetVal = target[key];
    if (
      sourceVal &&
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      targetVal &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal)
    ) {
      result[key] = deepMerge(
        targetVal as Record<string, unknown>,
        sourceVal as Record<string, unknown>,
      );
    } else if (sourceVal !== undefined) {
      result[key] = sourceVal;
    }
  }
  return result;
}

export function findConfigDir(startDir: string): string | null {
  let dir = resolve(startDir);
  const root = dirname(dir);

  while (true) {
    const candidate = join(dir, '.devplan', 'config.json');
    if (existsSync(candidate)) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

export async function loadConfig(cwd: string): Promise<{ config: DevPlanConfig; configDir: string | null }> {
  const configDir = findConfigDir(cwd);

  if (!configDir) {
    return { config: { ...DEFAULT_CONFIG }, configDir: null };
  }

  const configPath = join(configDir, '.devplan', 'config.json');
  const raw = await readFile(configPath, 'utf-8');
  const userConfig = JSON.parse(raw) as Partial<DevPlanConfig>;
  const merged = deepMerge(
    DEFAULT_CONFIG as unknown as Record<string, unknown>,
    userConfig as unknown as Record<string, unknown>,
  ) as unknown as DevPlanConfig;

  // Resolve file paths relative to config dir
  merged.files.todo = resolve(configDir, merged.files.todo);
  merged.files.roadmap = resolve(configDir, merged.files.roadmap);

  return { config: merged, configDir };
}
