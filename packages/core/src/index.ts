// Schema
export type {
  Task,
  TodoSection,
  TodoDocument,
  Milestone,
  RoadmapDocument,
  DevPlanConfig,
  NewTask,
  NewMilestone,
  Priority,
} from './schema/types.js';
export { DEFAULT_CONFIG } from './schema/defaults.js';

// CST types and utilities
export type {
  CSTNode,
  CSTNodeType,
  AnyCSTNode,
  HeadingNode,
  TaskNode,
  TaskInlineMetadata,
  MetadataNode,
  BlankNode,
  TextNode,
} from './parser/markdown-cst.js';
export {
  parseLines,
  serializeNodes,
  parseInlineMetadata,
  serializeInlineMetadata,
  generateTaskId,
} from './parser/markdown-cst.js';

// Todo parser
export type { TodoCST } from './parser/todo-parser.js';
export { parseTodoCST, todoDocumentFromCST, parseTodo } from './parser/todo-parser.js';

// Roadmap parser
export type { RoadmapCST } from './parser/roadmap-parser.js';
export { parseRoadmapCST, roadmapDocumentFromCST, parseRoadmap } from './parser/roadmap-parser.js';

// Serializers
export { serializeTodo } from './serializer/todo-serializer.js';
export { serializeRoadmap } from './serializer/roadmap-serializer.js';

// Mutators
export {
  addTask,
  removeTask,
  updateTask,
  moveTask,
  completeTask,
  reorderTask,
  addMilestone,
  updateMilestone,
  addMilestoneItem,
  removeMilestoneItem,
} from './mutator/operations.js';

// Utils
export { readMarkdownFile, writeMarkdownFile } from './utils/file-io.js';
export { loadConfig, findConfigDir } from './utils/config.js';

// Agent launcher
export {
  spawnAgent,
  CommandNotFoundError,
  SpawnError,
  type TaskContext,
  type AgentSpawnResult,
} from './agent-launcher.js';
