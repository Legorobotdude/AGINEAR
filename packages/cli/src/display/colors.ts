import chalk from 'chalk';
import type { Priority } from '@devplan/core';

const PRIORITY_COLORS: Record<Priority, chalk.ChalkInstance> = {
  critical: chalk.red,
  high: chalk.yellow,
  medium: chalk.blue,
  low: chalk.gray,
};

const TAG_PALETTE = [
  chalk.cyan,
  chalk.magenta,
  chalk.green,
  chalk.yellowBright,
  chalk.blueBright,
  chalk.redBright,
];

const tagColorCache = new Map<string, chalk.ChalkInstance>();
let tagColorIndex = 0;

export function priorityColor(priority: Priority): chalk.ChalkInstance {
  return PRIORITY_COLORS[priority];
}

export function formatPriority(priority: Priority): string {
  return PRIORITY_COLORS[priority](`!${priority}`);
}

export function tagColor(tag: string): chalk.ChalkInstance {
  let color = tagColorCache.get(tag);
  if (!color) {
    color = TAG_PALETTE[tagColorIndex % TAG_PALETTE.length];
    tagColorCache.set(tag, color);
    tagColorIndex++;
  }
  return color;
}

export function formatTag(tag: string): string {
  return tagColor(tag)(`#${tag}`);
}

export function formatAssignee(assignee?: string): string {
  if (!assignee) return chalk.dim('@unassigned');
  return chalk.green(`@${assignee}`);
}

export function formatStatus(status: string): string {
  switch (status) {
    case 'completed': return chalk.green(status);
    case 'in-progress': return chalk.yellow(status);
    case 'blocked': return chalk.red(status);
    case 'planned': return chalk.blue(status);
    default: return chalk.dim(status);
  }
}

export function formatProgress(progress: number): string {
  if (progress >= 80) return chalk.green(`${progress}%`);
  if (progress >= 40) return chalk.yellow(`${progress}%`);
  return chalk.red(`${progress}%`);
}

export function dim(text: string): string {
  return chalk.dim(text);
}

export function bold(text: string): string {
  return chalk.bold(text);
}

export function error(text: string): string {
  return chalk.red(text);
}

export function success(text: string): string {
  return chalk.green(text);
}

export function warn(text: string): string {
  return chalk.yellow(text);
}
