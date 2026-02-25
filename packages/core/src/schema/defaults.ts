import type { DevPlanConfig } from './types.js';

export const DEFAULT_CONFIG: DevPlanConfig = {
  files: {
    todo: './todo.md',
    roadmap: './roadmap.md',
  },
  gui: {
    port: 4040,
  },
  columns: ['Backlog', 'In Progress', 'Review', 'Done'],
  tags: {},
};
