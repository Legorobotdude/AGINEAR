import type { Milestone, RoadmapDocument, Task } from '../schema/types.js';
import {
  type AnyCSTNode,
  type HeadingNode,
  type MetadataNode,
  type TaskNode,
  type TextNode,
  parseLines,
  generateTaskId,
} from './markdown-cst.js';

export interface RoadmapCST {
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

export function parseRoadmapCST(input: string): RoadmapCST {
  return {
    nodes: parseLines(input),
    raw: input,
  };
}

export function roadmapDocumentFromCST(cst: RoadmapCST): RoadmapDocument {
  let title = 'Roadmap';
  const milestones: Milestone[] = [];

  let currentMilestone: Milestone | null = null;
  let collectingDescription = false;
  let descriptionParts: string[] = [];

  for (const node of cst.nodes) {
    if (node.type === 'heading') {
      const h = node as HeadingNode;
      if (h.level === 1) {
        title = h.text;
      } else if (h.level === 2) {
        if (currentMilestone && descriptionParts.length > 0) {
          currentMilestone.description = descriptionParts.join('\n').trim() || undefined;
        }
        currentMilestone = {
          id: generateTaskId(h.text, h.lineStart),
          title: h.text,
          status: 'planned',
          items: [],
        };
        milestones.push(currentMilestone);
        collectingDescription = true;
        descriptionParts = [];
      }
    } else if (node.type === 'metadata' && currentMilestone) {
      const m = node as MetadataNode;
      if (m.key === 'status') {
        const val = m.value.toLowerCase();
        if (['planned', 'in-progress', 'completed', 'blocked'].includes(val)) {
          currentMilestone.status = val as Milestone['status'];
        }
      } else if (m.key === 'progress') {
        const num = parseInt(m.value.replace('%', ''), 10);
        if (!isNaN(num)) {
          currentMilestone.progress = num;
        }
      }
    } else if (node.type === 'task' && currentMilestone) {
      collectingDescription = false;
      if (descriptionParts.length > 0) {
        currentMilestone.description = descriptionParts.join('\n').trim() || undefined;
        descriptionParts = [];
      }
      currentMilestone.items.push(taskNodeToTask(node as TaskNode));
    } else if (node.type === 'text' && currentMilestone && collectingDescription) {
      descriptionParts.push((node as TextNode).content);
    } else if (node.type === 'blank' && currentMilestone && collectingDescription) {
      descriptionParts.push('');
    }
  }

  if (currentMilestone && descriptionParts.length > 0) {
    currentMilestone.description = descriptionParts.join('\n').trim() || undefined;
  }

  return { title, milestones };
}

export function parseRoadmap(input: string): RoadmapDocument {
  const cst = parseRoadmapCST(input);
  return roadmapDocumentFromCST(cst);
}
