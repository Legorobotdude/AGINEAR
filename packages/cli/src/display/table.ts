import chalk from 'chalk';
import type { Task, TodoSection } from '@devplan/core';
import { formatPriority, formatTag, formatAssignee, dim } from './colors.js';

const MIN_WIDTH = 58;

function taskIcon(task: Task): string {
  if (task.completed) return chalk.green('\u2713');
  if (task.subtasks.length > 0) return chalk.white('\u25CF');
  return chalk.dim('\u25CB');
}

function formatTaskLine(
  index: number,
  task: Task,
  contentWidth: number,
): string {
  const icon = taskIcon(task);
  const idHash = dim(task.id.slice(0, 6));
  const title = task.completed ? chalk.strikethrough(chalk.dim(task.title)) : task.title;

  const metaParts: string[] = [];
  if (task.assignee) metaParts.push(formatAssignee(task.assignee));
  else metaParts.push(formatAssignee());
  for (const tag of task.tags) metaParts.push(formatTag(tag));
  if (task.priority) metaParts.push(formatPriority(task.priority));
  if (task.dueDate) metaParts.push(dim(`^${task.dueDate}`));

  const metaStr = metaParts.join('  ');
  const indexStr = String(index).padStart(2);

  return `\u2502 ${indexStr}  ${icon} ${title}  ${idHash}  ${metaStr}`;
}

function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1B\[[0-9;]*m/g, '');
}

function padToWidth(line: string, width: number): string {
  const visible = stripAnsi(line);
  const padding = Math.max(0, width - visible.length - 1);
  return line + ' '.repeat(padding) + '\u2502';
}

export function renderTaskTable(sections: TodoSection[]): string {
  if (sections.length === 0) {
    return dim('  No tasks found.');
  }

  // Build all lines first to determine max width
  const sectionLines: { heading: string; tasks: string[] }[] = [];
  let globalIndex = 1;

  for (const section of sections) {
    const tasks: string[] = [];
    for (const task of section.tasks) {
      tasks.push(formatTaskLine(globalIndex, task, 0));
      globalIndex++;
    }
    sectionLines.push({ heading: section.name, tasks });
  }

  // Calculate the needed width from all rendered lines
  let maxVisible = MIN_WIDTH;
  for (const s of sectionLines) {
    for (const line of s.tasks) {
      const vis = stripAnsi(line).length + 1; // +1 for closing border
      if (vis > maxVisible) maxVisible = vis;
    }
  }
  const width = maxVisible;
  const innerWidth = width - 2; // subtract left/right border chars

  const output: string[] = [];

  for (let si = 0; si < sectionLines.length; si++) {
    const section = sectionLines[si];
    const headingText = ` ${section.heading} `;
    const remainingDash = Math.max(0, innerWidth - headingText.length);

    if (si === 0) {
      // Top border with heading
      output.push(
        '\u250C\u2500' + chalk.bold(headingText) + '\u2500'.repeat(remainingDash - 1) + '\u2510',
      );
    } else {
      // Middle separator with heading
      output.push(
        '\u251C\u2500' + chalk.bold(headingText) + '\u2500'.repeat(remainingDash - 1) + '\u2524',
      );
    }

    if (section.tasks.length === 0) {
      const emptyLine = `\u2502  ${dim('(empty)')}`;
      output.push(padToWidth(emptyLine, width));
    } else {
      for (const line of section.tasks) {
        output.push(padToWidth(line, width));
      }
    }
  }

  // Bottom border
  output.push('\u2514' + '\u2500'.repeat(innerWidth) + '\u2518');

  return output.join('\n');
}
