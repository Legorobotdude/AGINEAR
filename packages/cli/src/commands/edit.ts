import { updateTask } from '@devplan/core';
import type { Priority } from '@devplan/core';
import { loadTodoContext, saveTodo } from '../utils/context.js';
import { resolveTaskOrExit } from '../utils/resolve.js';
import { success, dim, error, warn } from '../display/colors.js';

interface EditOptions {
  title?: string;
  assign?: string;
  priority?: string;
  due?: string;
}

export async function editCommand(query: string, options: EditOptions): Promise<void> {
  const ctx = await loadTodoContext();
  const match = resolveTaskOrExit(ctx.doc, query);

  const updates: Record<string, unknown> = {};
  if (options.title !== undefined) updates.title = options.title;
  if (options.assign !== undefined) updates.assignee = options.assign;
  if (options.priority !== undefined) updates.priority = options.priority as Priority;
  if (options.due !== undefined) updates.dueDate = options.due;

  if (Object.keys(updates).length === 0) {
    console.log(warn('No updates specified. Use --title, --assign, --priority, or --due.'));
    return;
  }

  const ok = updateTask(ctx.cst, match.task.id, updates);
  if (!ok) {
    console.error(error(`Failed to update task "${match.task.title}".`));
    process.exit(1);
  }

  await saveTodo(ctx);

  console.log(success(`Updated: ${match.task.title}`));
  console.log(dim(`  ID: ${match.task.id.slice(0, 6)}  Section: ${match.sectionName}`));
}
