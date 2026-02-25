import { addTask } from '@devplan/core';
import type { NewTask, Priority } from '@devplan/core';
import { loadTodoContext, saveTodo } from '../utils/context.js';
import { success, dim } from '../display/colors.js';

interface AddOptions {
  section?: string;
  assign?: string;
  priority?: string;
  tag?: string[];
  due?: string;
}

export async function addCommand(title: string, options: AddOptions): Promise<void> {
  const ctx = await loadTodoContext();

  const sectionName = options.section ?? ctx.config.columns[0] ?? 'Backlog';

  const newTask: NewTask = {
    title,
    assignee: options.assign,
    tags: options.tag ?? [],
    priority: options.priority as Priority | undefined,
    dueDate: options.due,
  };

  const taskNode = addTask(ctx.cst, sectionName, newTask);

  await saveTodo(ctx);

  console.log(success(`Added task: ${title}`));
  console.log(dim(`  Section: ${sectionName}  ID: ${taskNode.id.slice(0, 6)}`));
}
