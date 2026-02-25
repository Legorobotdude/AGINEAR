import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  parseTodoCST,
  todoDocumentFromCST,
  serializeTodo,
  addTask,
  removeTask,
  updateTask,
  moveTask,
  completeTask,
  readMarkdownFile,
  writeMarkdownFile,
  type TodoDocument,
  type Task,
  type Priority,
} from '@devplan/core';

function filterTasks(
  tasks: Task[],
  filters: { section?: string; tag?: string; assignee?: string; priority?: string },
): Task[] {
  return tasks.filter((task) => {
    if (filters.tag && !task.tags.includes(filters.tag)) return false;
    if (filters.assignee && task.assignee !== filters.assignee) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    return true;
  });
}

function filterDocument(
  doc: TodoDocument,
  filters: { section?: string; tag?: string; assignee?: string; priority?: string },
): TodoDocument {
  let sections = doc.sections;

  if (filters.section) {
    sections = sections.filter(
      (s) => s.name.toLowerCase() === filters.section!.toLowerCase(),
    );
  }

  const hasTaskFilter = filters.tag || filters.assignee || filters.priority;
  if (hasTaskFilter) {
    sections = sections.map((s) => ({
      ...s,
      tasks: filterTasks(s.tasks, filters),
    })).filter((s) => s.tasks.length > 0);
  }

  return { title: doc.title, sections };
}

interface TaskMatch {
  id: string;
  title: string;
}

function findTaskBySearch(doc: TodoDocument, search: string): TaskMatch | { ambiguous: TaskMatch[] } | null {
  const matches: TaskMatch[] = [];
  const searchLower = search.toLowerCase();

  for (const section of doc.sections) {
    for (const task of section.tasks) {
      collectMatches(task, searchLower, search, matches);
    }
  }

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  return { ambiguous: matches };
}

function collectMatches(task: Task, searchLower: string, searchRaw: string, matches: TaskMatch[]): void {
  if (
    task.id.startsWith(searchRaw) ||
    task.title.toLowerCase().includes(searchLower)
  ) {
    matches.push({ id: task.id, title: task.title });
  }
  for (const subtask of task.subtasks) {
    collectMatches(subtask, searchLower, searchRaw, matches);
  }
}

function errorResult(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

function textResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function registerTodoTools(server: McpServer, todoPath: string): void {
  server.tool(
    'get_todos',
    'Get all tasks from todo.md, optionally filtered by section, tag, assignee, or priority',
    {
      section: z.string().optional(),
      tag: z.string().optional(),
      assignee: z.string().optional(),
      priority: z.string().optional(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const doc = todoDocumentFromCST(cst);
        const filtered = filterDocument(doc, params);
        return textResult(filtered);
      } catch (err) {
        return errorResult(`Failed to read todos: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'add_task',
    'Add a new task to todo.md',
    {
      title: z.string(),
      section: z.string().optional(),
      assignee: z.string().optional(),
      tags: z.array(z.string()).optional(),
      priority: z.string().optional(),
      due: z.string().optional(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const section = params.section ?? 'Backlog';
        const taskNode = addTask(cst, section, {
          title: params.title,
          assignee: params.assignee,
          tags: params.tags,
          priority: params.priority as Priority | undefined,
          dueDate: params.due,
        });
        const serialized = serializeTodo(cst);
        await writeMarkdownFile(todoPath, serialized);
        return textResult({
          status: 'added',
          task: {
            id: taskNode.id,
            title: taskNode.title,
            section,
            assignee: taskNode.meta.assignee,
            tags: taskNode.meta.tags,
            priority: taskNode.meta.priority,
            dueDate: taskNode.meta.dueDate,
          },
        });
      } catch (err) {
        return errorResult(`Failed to add task: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'update_task',
    'Update an existing task in todo.md',
    {
      search: z.string(),
      updates: z.object({
        title: z.string().optional(),
        assignee: z.string().optional(),
        priority: z.string().optional(),
        tags: z.array(z.string()).optional(),
        due: z.string().optional(),
        completed: z.boolean().optional(),
      }),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const doc = todoDocumentFromCST(cst);

        const match = findTaskBySearch(doc, params.search);
        if (!match) return errorResult(`No task found matching "${params.search}"`);
        if ('ambiguous' in match) {
          const list = match.ambiguous.map((m) => `  - [${m.id}] ${m.title}`).join('\n');
          return errorResult(`Ambiguous match for "${params.search}". Matching tasks:\n${list}`);
        }

        const updates: Parameters<typeof updateTask>[2] = {};
        if (params.updates.title !== undefined) updates.title = params.updates.title;
        if (params.updates.assignee !== undefined) updates.assignee = params.updates.assignee;
        if (params.updates.priority !== undefined) updates.priority = params.updates.priority as Priority;
        if (params.updates.tags !== undefined) updates.tags = params.updates.tags;
        if (params.updates.due !== undefined) updates.dueDate = params.updates.due;
        if (params.updates.completed !== undefined) updates.completed = params.updates.completed;

        const ok = updateTask(cst, match.id, updates);
        if (!ok) return errorResult(`Failed to update task "${match.title}"`);

        const serialized = serializeTodo(cst);
        await writeMarkdownFile(todoPath, serialized);

        // Re-read to return the updated task state
        const updatedCst = parseTodoCST(serialized);
        const updatedDoc = todoDocumentFromCST(updatedCst);
        const updatedTask = findTaskInDoc(updatedDoc, match.title, params.updates.title);

        return textResult({
          status: 'updated',
          task: updatedTask ?? { id: match.id, title: params.updates.title ?? match.title },
        });
      } catch (err) {
        return errorResult(`Failed to update task: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'move_task',
    'Move a task to a different section in todo.md',
    {
      search: z.string(),
      to_section: z.string(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const doc = todoDocumentFromCST(cst);

        const match = findTaskBySearch(doc, params.search);
        if (!match) return errorResult(`No task found matching "${params.search}"`);
        if ('ambiguous' in match) {
          const list = match.ambiguous.map((m) => `  - [${m.id}] ${m.title}`).join('\n');
          return errorResult(`Ambiguous match for "${params.search}". Matching tasks:\n${list}`);
        }

        const ok = moveTask(cst, match.id, params.to_section);
        if (!ok) return errorResult(`Failed to move task "${match.title}"`);

        const serialized = serializeTodo(cst);
        await writeMarkdownFile(todoPath, serialized);
        return textResult({
          status: 'moved',
          task: { id: match.id, title: match.title },
          to_section: params.to_section,
        });
      } catch (err) {
        return errorResult(`Failed to move task: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'complete_task',
    'Mark a task as complete in todo.md',
    {
      search: z.string(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const doc = todoDocumentFromCST(cst);

        const match = findTaskBySearch(doc, params.search);
        if (!match) return errorResult(`No task found matching "${params.search}"`);
        if ('ambiguous' in match) {
          const list = match.ambiguous.map((m) => `  - [${m.id}] ${m.title}`).join('\n');
          return errorResult(`Ambiguous match for "${params.search}". Matching tasks:\n${list}`);
        }

        const ok = completeTask(cst, match.id);
        if (!ok) return errorResult(`Failed to complete task "${match.title}"`);

        const serialized = serializeTodo(cst);
        await writeMarkdownFile(todoPath, serialized);
        return textResult({
          status: 'completed',
          task: { id: match.id, title: match.title },
        });
      } catch (err) {
        return errorResult(`Failed to complete task: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'remove_task',
    'Remove a task from todo.md',
    {
      search: z.string(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(todoPath);
        const cst = parseTodoCST(content);
        const doc = todoDocumentFromCST(cst);

        const match = findTaskBySearch(doc, params.search);
        if (!match) return errorResult(`No task found matching "${params.search}"`);
        if ('ambiguous' in match) {
          const list = match.ambiguous.map((m) => `  - [${m.id}] ${m.title}`).join('\n');
          return errorResult(`Ambiguous match for "${params.search}". Matching tasks:\n${list}`);
        }

        const ok = removeTask(cst, match.id);
        if (!ok) return errorResult(`Failed to remove task "${match.title}"`);

        const serialized = serializeTodo(cst);
        await writeMarkdownFile(todoPath, serialized);
        return textResult({
          status: 'removed',
          task: { id: match.id, title: match.title },
        });
      } catch (err) {
        return errorResult(`Failed to remove task: ${(err as Error).message}`);
      }
    },
  );
}

function findTaskInDoc(doc: TodoDocument, originalTitle: string, newTitle?: string): Task | null {
  const titleToFind = newTitle ?? originalTitle;
  for (const section of doc.sections) {
    for (const task of section.tasks) {
      const found = findTaskRecursive(task, titleToFind);
      if (found) return found;
    }
  }
  return null;
}

function findTaskRecursive(task: Task, title: string): Task | null {
  if (task.title === title) return task;
  for (const subtask of task.subtasks) {
    const found = findTaskRecursive(subtask, title);
    if (found) return found;
  }
  return null;
}
