import chalk from 'chalk';
import { addMilestone, updateMilestone, generateTaskId } from '@devplan/core';
import type { NewMilestone, Milestone } from '@devplan/core';
import { loadRoadmapContext, saveRoadmap } from '../utils/context.js';
import { formatStatus, formatProgress, dim, bold, success, error } from '../display/colors.js';

function renderMilestone(milestone: Milestone, index: number): string {
  const lines: string[] = [];

  const statusStr = formatStatus(milestone.status);
  const progressStr = milestone.progress !== undefined ? `  ${formatProgress(milestone.progress)}` : '';
  const timeframeStr = milestone.timeframe ? dim(`  ${milestone.timeframe}`) : '';

  lines.push(`  ${bold(`${index}. ${milestone.title}`)}  ${statusStr}${progressStr}${timeframeStr}`);

  if (milestone.description) {
    lines.push(`     ${dim(milestone.description)}`);
  }

  if (milestone.items.length > 0) {
    for (const item of milestone.items) {
      const icon = item.completed ? chalk.green('\u2713') : chalk.dim('\u25CB');
      lines.push(`     ${icon} ${item.title}`);
    }
  }

  return lines.join('\n');
}

export async function roadmapListCommand(): Promise<void> {
  const { doc } = await loadRoadmapContext();

  if (doc.milestones.length === 0) {
    console.log(dim('  No milestones found.'));
    return;
  }

  console.log(bold(`\n  ${doc.title}\n`));
  for (let i = 0; i < doc.milestones.length; i++) {
    console.log(renderMilestone(doc.milestones[i], i + 1));
    if (i < doc.milestones.length - 1) console.log('');
  }
  console.log('');
}

interface RoadmapAddOptions {
  status?: string;
}

export async function roadmapAddCommand(title: string, options: RoadmapAddOptions): Promise<void> {
  const ctx = await loadRoadmapContext();

  const milestone: NewMilestone = {
    title,
    status: (options.status as NewMilestone['status']) ?? 'planned',
  };

  addMilestone(ctx.cst, milestone);
  await saveRoadmap(ctx);

  console.log(success(`Added milestone: ${title}`));
}

interface RoadmapUpdateOptions {
  status?: string;
  progress?: string;
}

export async function roadmapUpdateCommand(
  title: string,
  options: RoadmapUpdateOptions,
): Promise<void> {
  const ctx = await loadRoadmapContext();

  // Find milestone by title (case-insensitive substring match)
  const lowerTitle = title.toLowerCase();
  const milestone = ctx.doc.milestones.find(
    (m) => m.title.toLowerCase() === lowerTitle || m.title.toLowerCase().includes(lowerTitle),
  );

  if (!milestone) {
    console.error(error(`No milestone found matching "${title}".`));
    process.exit(1);
  }

  const updates: { status?: string; progress?: number } = {};
  if (options.status) updates.status = options.status;
  if (options.progress) updates.progress = parseInt(options.progress, 10);

  if (Object.keys(updates).length === 0) {
    console.log(dim('No updates specified. Use --status or --progress.'));
    return;
  }

  const ok = updateMilestone(ctx.cst, milestone.id, updates);
  if (!ok) {
    console.error(error(`Failed to update milestone "${milestone.title}".`));
    process.exit(1);
  }

  await saveRoadmap(ctx);
  console.log(success(`Updated milestone: ${milestone.title}`));
}
