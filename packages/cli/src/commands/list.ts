import type { TodoSection } from '@devplan/core';
import { loadTodoContext } from '../utils/context.js';
import { renderTaskTable } from '../display/table.js';

interface ListOptions {
  section?: string;
  tag?: string;
  assignee?: string;
}

export async function listCommand(options: ListOptions): Promise<void> {
  const { doc } = await loadTodoContext();

  let sections: TodoSection[] = doc.sections;

  // Filter by section name
  if (options.section) {
    const sectionLower = options.section.toLowerCase();
    sections = sections.filter((s) => s.name.toLowerCase() === sectionLower);
  }

  // Filter tasks within sections by tag/assignee
  if (options.tag || options.assignee) {
    sections = sections.map((section) => ({
      name: section.name,
      tasks: section.tasks.filter((task) => {
        if (options.tag && !task.tags.includes(options.tag)) return false;
        if (options.assignee) {
          const assigneeLower = options.assignee.toLowerCase();
          const taskAssignee = (task.assignee ?? '').toLowerCase();
          if (taskAssignee !== assigneeLower) return false;
        }
        return true;
      }),
    }));

    // Remove empty sections after filtering
    sections = sections.filter((s) => s.tasks.length > 0);
  }

  console.log(renderTaskTable(sections));
}
