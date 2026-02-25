import type { Task, TodoDocument, TodoSection } from '../schema/types.js';
import {
  type AnyCSTNode,
  type HeadingNode,
  type TaskNode,
  parseLines,
} from './markdown-cst.js';

export interface TodoCST {
  nodes: AnyCSTNode[];
  raw: string;
}

function taskNodeToTask(node: TaskNode): Task {
  const subtasks: Task[] = node.children
    .filter((c): c is TaskNode => c.type === 'task')
    .map(taskNodeToTask);

  return {
    id: node.id,
    title: node.title,
    completed: node.completed,
    assignee: node.meta.assignee,
    tags: [...node.meta.tags],
    priority: node.meta.priority,
    dueDate: node.meta.dueDate,
    subtasks,
    notes: node.notes.length > 0 ? node.notes.join('\n') : undefined,
  };
}

export function parseTodoCST(input: string): TodoCST {
  return {
    nodes: parseLines(input),
    raw: input,
  };
}

export function todoDocumentFromCST(cst: TodoCST): TodoDocument {
  let title = 'Todo';
  const sections: TodoSection[] = [];
  let currentSection: TodoSection | null = null;

  for (const node of cst.nodes) {
    if (node.type === 'heading') {
      const h = node as HeadingNode;
      if (h.level === 1) {
        title = h.text;
      } else if (h.level === 2) {
        currentSection = { name: h.text, tasks: [] };
        sections.push(currentSection);
      }
    } else if (node.type === 'task' && currentSection) {
      currentSection.tasks.push(taskNodeToTask(node as TaskNode));
    }
  }

  return { title, sections };
}

export function parseTodo(input: string): TodoDocument {
  const cst = parseTodoCST(input);
  return todoDocumentFromCST(cst);
}
