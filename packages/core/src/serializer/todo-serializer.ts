import { serializeNodes } from '../parser/markdown-cst.js';
import type { TodoCST } from '../parser/todo-parser.js';

export function serializeTodo(cst: TodoCST): string {
  return serializeNodes(cst.nodes);
}
