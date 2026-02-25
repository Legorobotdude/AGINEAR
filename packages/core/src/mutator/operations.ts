import type { NewTask, NewMilestone, Priority, Task } from '../schema/types.js';
import {
  type AnyCSTNode,
  type HeadingNode,
  type MetadataNode,
  type TaskNode,
  type BlankNode,
  type TextNode,
  generateTaskId,
  serializeInlineMetadata,
} from '../parser/markdown-cst.js';
import type { TodoCST } from '../parser/todo-parser.js';
import type { RoadmapCST } from '../parser/roadmap-parser.js';

function findTaskNode(nodes: AnyCSTNode[], taskId: string): TaskNode | null {
  for (const node of nodes) {
    if (node.type === 'task') {
      const t = node as TaskNode;
      if (t.id === taskId) return t;
      for (const child of t.children) {
        if (child.type === 'task' && (child as TaskNode).id === taskId) {
          return child as TaskNode;
        }
        for (const deep of child.children) {
          if (deep.type === 'task' && (deep as TaskNode).id === taskId) {
            return deep as TaskNode;
          }
        }
      }
    }
  }
  return null;
}

function findSectionRange(nodes: AnyCSTNode[], sectionName: string): { headingIdx: number; endIdx: number } | null {
  let headingIdx = -1;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === 'heading') {
      const h = node as HeadingNode;
      if (h.level === 2 && h.text === sectionName) {
        headingIdx = i;
        break;
      }
    }
  }

  if (headingIdx === -1) return null;

  let endIdx = nodes.length;
  for (let i = headingIdx + 1; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === 'heading' && (node as HeadingNode).level <= 2) {
      endIdx = i;
      break;
    }
  }

  return { headingIdx, endIdx };
}

function createTaskNode(task: NewTask, lineNum: number, indent: number = 0): TaskNode {
  const title = task.title;
  const meta = {
    assignee: task.assignee,
    tags: task.tags ?? [],
    priority: task.priority,
    dueDate: task.dueDate,
  };
  const content = serializeInlineMetadata(title, meta);
  const checkbox = task.completed ? '[x]' : '[ ]';
  const indentStr = ' '.repeat(indent);
  const raw = `${indentStr}- ${checkbox} ${content}`;
  const id = generateTaskId(title, lineNum);

  return {
    type: 'task',
    raw,
    lineStart: lineNum,
    lineEnd: lineNum,
    children: [],
    dirty: false,
    id,
    indent,
    completed: task.completed ?? false,
    title,
    meta,
    notes: [],
    rawNotes: [],
    childContent: [],
  };
}

// ---- Todo Operations ----

export function addTask(cst: TodoCST, sectionName: string, task: NewTask): TaskNode {
  const range = findSectionRange(cst.nodes, sectionName);

  if (!range) {
    // Create the section
    const blankNode: BlankNode = {
      type: 'blank',
      raw: '',
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
    };
    const headingNode: HeadingNode = {
      type: 'heading',
      raw: `## ${sectionName}`,
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
      level: 2,
      text: sectionName,
    };
    const taskNode = createTaskNode(task, 0);
    cst.nodes.push(blankNode, headingNode, taskNode);
    return taskNode;
  }

  // Insert before the end of the section
  const taskNode = createTaskNode(task, 0);
  cst.nodes.splice(range.endIdx, 0, taskNode);
  return taskNode;
}

export function removeTask(cst: TodoCST, taskId: string): boolean {
  for (let i = 0; i < cst.nodes.length; i++) {
    const node = cst.nodes[i];
    if (node.type === 'task' && (node as TaskNode).id === taskId) {
      cst.nodes.splice(i, 1);
      return true;
    }
    if (node.type === 'task') {
      const t = node as TaskNode;
      for (let j = 0; j < t.children.length; j++) {
        if (t.children[j].type === 'task' && (t.children[j] as TaskNode).id === taskId) {
          t.children.splice(j, 1);
          t.dirty = true;
          return true;
        }
      }
    }
  }
  return false;
}

export function updateTask(
  cst: TodoCST,
  taskId: string,
  updates: Partial<Pick<Task, 'title' | 'assignee' | 'priority' | 'dueDate' | 'completed'> & { tags: string[] }>,
): boolean {
  const taskNode = findTaskNode(cst.nodes, taskId);
  if (!taskNode) return false;

  if (updates.title !== undefined) taskNode.title = updates.title;
  if (updates.assignee !== undefined) taskNode.meta.assignee = updates.assignee;
  if (updates.tags !== undefined) taskNode.meta.tags = updates.tags;
  if (updates.priority !== undefined) taskNode.meta.priority = updates.priority;
  if (updates.dueDate !== undefined) taskNode.meta.dueDate = updates.dueDate;
  if (updates.completed !== undefined) taskNode.completed = updates.completed;

  taskNode.dirty = true;

  // Regenerate ID if title changed
  if (updates.title !== undefined) {
    taskNode.id = generateTaskId(taskNode.title, taskNode.lineStart);
  }

  return true;
}

export function moveTask(cst: TodoCST, taskId: string, targetSection: string, position?: number): boolean {
  // Find and remove the task from its current location
  let removedNode: TaskNode | null = null;

  for (let i = 0; i < cst.nodes.length; i++) {
    const node = cst.nodes[i];
    if (node.type === 'task' && (node as TaskNode).id === taskId) {
      removedNode = node as TaskNode;
      cst.nodes.splice(i, 1);
      break;
    }
  }

  if (!removedNode) return false;

  let range = findSectionRange(cst.nodes, targetSection);

  if (!range) {
    // Create the target section
    const blankNode: BlankNode = {
      type: 'blank',
      raw: '',
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
    };
    const headingNode: HeadingNode = {
      type: 'heading',
      raw: `## ${targetSection}`,
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
      level: 2,
      text: targetSection,
    };
    cst.nodes.push(blankNode, headingNode);
    range = findSectionRange(cst.nodes, targetSection)!;
  }

  // Find task positions within the section
  const tasksInSection: number[] = [];
  for (let i = range.headingIdx + 1; i < range.endIdx; i++) {
    if (cst.nodes[i].type === 'task') {
      tasksInSection.push(i);
    }
  }

  let insertIdx: number;
  if (position !== undefined && position < tasksInSection.length) {
    insertIdx = tasksInSection[position];
  } else {
    // After the last task, or right after the heading if no tasks
    insertIdx = tasksInSection.length > 0
      ? tasksInSection[tasksInSection.length - 1] + 1
      : range.headingIdx + 1;
  }

  cst.nodes.splice(insertIdx, 0, removedNode);
  return true;
}

export function completeTask(cst: TodoCST, taskId: string): boolean {
  return updateTask(cst, taskId, { completed: true });
}

export function reorderTask(cst: TodoCST, taskId: string, newPosition: number): boolean {
  // Find which section the task is in
  let taskIdx = -1;
  let sectionHeadingIdx = -1;
  let sectionEndIdx = cst.nodes.length;

  for (let i = 0; i < cst.nodes.length; i++) {
    const node = cst.nodes[i];
    if (node.type === 'heading' && (node as HeadingNode).level === 2) {
      if (taskIdx === -1) {
        sectionHeadingIdx = i;
      }
    }
    if (node.type === 'task' && (node as TaskNode).id === taskId) {
      taskIdx = i;
      // Now find the end of this section
      for (let j = i + 1; j < cst.nodes.length; j++) {
        if (cst.nodes[j].type === 'heading' && (cst.nodes[j] as HeadingNode).level <= 2) {
          sectionEndIdx = j;
          break;
        }
      }
      // Find the actual section heading
      for (let j = i - 1; j >= 0; j--) {
        if (cst.nodes[j].type === 'heading' && (cst.nodes[j] as HeadingNode).level === 2) {
          sectionHeadingIdx = j;
          break;
        }
      }
      break;
    }
  }

  if (taskIdx === -1) return false;

  const taskNode = cst.nodes.splice(taskIdx, 1)[0];

  // Find task positions in the same section (after removal)
  const tasksInSection: number[] = [];
  const currentEnd = Math.min(sectionEndIdx - 1, cst.nodes.length);
  for (let i = sectionHeadingIdx + 1; i < currentEnd; i++) {
    if (cst.nodes[i].type === 'task') {
      tasksInSection.push(i);
    }
  }

  let insertIdx: number;
  if (newPosition >= tasksInSection.length) {
    insertIdx = tasksInSection.length > 0
      ? tasksInSection[tasksInSection.length - 1] + 1
      : sectionHeadingIdx + 1;
  } else {
    insertIdx = tasksInSection[newPosition];
  }

  cst.nodes.splice(insertIdx, 0, taskNode);
  return true;
}

// ---- Roadmap Operations ----

export function addMilestone(cst: RoadmapCST, milestone: NewMilestone): void {
  const blankNode: BlankNode = {
    type: 'blank',
    raw: '',
    lineStart: 0,
    lineEnd: 0,
    children: [],
    dirty: false,
  };
  const headingNode: HeadingNode = {
    type: 'heading',
    raw: `## ${milestone.title}`,
    lineStart: 0,
    lineEnd: 0,
    children: [],
    dirty: false,
    level: 2,
    text: milestone.title,
  };

  const nodes: AnyCSTNode[] = [blankNode, headingNode];

  const status = milestone.status ?? 'planned';
  nodes.push({
    type: 'metadata',
    raw: `status: ${status}`,
    lineStart: 0,
    lineEnd: 0,
    children: [],
    dirty: false,
    key: 'status',
    value: status,
  } as MetadataNode);

  if (milestone.progress !== undefined) {
    nodes.push({
      type: 'metadata',
      raw: `progress: ${milestone.progress}%`,
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
      key: 'progress',
      value: `${milestone.progress}%`,
    } as MetadataNode);
  }

  if (milestone.description) {
    nodes.push({
      type: 'blank',
      raw: '',
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
    } as BlankNode);
    nodes.push({
      type: 'text',
      raw: milestone.description,
      lineStart: 0,
      lineEnd: 0,
      children: [],
      dirty: false,
      content: milestone.description,
    } as TextNode);
  }

  cst.nodes.push(...nodes);
}

function findMilestoneRange(nodes: AnyCSTNode[], milestoneId: string): { headingIdx: number; endIdx: number } | null {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === 'heading') {
      const h = node as HeadingNode;
      if (h.level === 2) {
        const id = generateTaskId(h.text, h.lineStart);
        if (id === milestoneId) {
          let endIdx = nodes.length;
          for (let j = i + 1; j < nodes.length; j++) {
            if (nodes[j].type === 'heading' && (nodes[j] as HeadingNode).level <= 2) {
              endIdx = j;
              break;
            }
          }
          return { headingIdx: i, endIdx };
        }
      }
    }
  }
  return null;
}

export function updateMilestone(
  cst: RoadmapCST,
  milestoneId: string,
  updates: { status?: string; progress?: number; title?: string },
): boolean {
  const range = findMilestoneRange(cst.nodes, milestoneId);
  if (!range) return false;

  if (updates.title !== undefined) {
    const heading = cst.nodes[range.headingIdx] as HeadingNode;
    heading.text = updates.title;
    heading.dirty = true;
  }

  for (let i = range.headingIdx + 1; i < range.endIdx; i++) {
    const node = cst.nodes[i];
    if (node.type === 'metadata') {
      const m = node as MetadataNode;
      if (m.key === 'status' && updates.status !== undefined) {
        m.value = updates.status;
        m.dirty = true;
      }
      if (m.key === 'progress' && updates.progress !== undefined) {
        m.value = `${updates.progress}%`;
        m.dirty = true;
      }
    }
  }

  // If status update requested but no status metadata line exists, add one
  if (updates.status !== undefined) {
    let hasStatus = false;
    for (let i = range.headingIdx + 1; i < range.endIdx; i++) {
      if (cst.nodes[i].type === 'metadata' && (cst.nodes[i] as MetadataNode).key === 'status') {
        hasStatus = true;
        break;
      }
    }
    if (!hasStatus) {
      const metaNode: MetadataNode = {
        type: 'metadata',
        raw: `status: ${updates.status}`,
        lineStart: 0,
        lineEnd: 0,
        children: [],
        dirty: false,
        key: 'status',
        value: updates.status,
      };
      cst.nodes.splice(range.headingIdx + 1, 0, metaNode);
    }
  }

  if (updates.progress !== undefined) {
    let hasProgress = false;
    const currentEnd = findMilestoneRange(cst.nodes, milestoneId)?.endIdx ?? cst.nodes.length;
    const currentStart = findMilestoneRange(cst.nodes, milestoneId)?.headingIdx ?? 0;
    for (let i = currentStart + 1; i < currentEnd; i++) {
      if (cst.nodes[i].type === 'metadata' && (cst.nodes[i] as MetadataNode).key === 'progress') {
        hasProgress = true;
        break;
      }
    }
    if (!hasProgress) {
      // Insert after status line or after heading
      let insertIdx = currentStart + 1;
      for (let i = currentStart + 1; i < currentEnd; i++) {
        if (cst.nodes[i].type === 'metadata' && (cst.nodes[i] as MetadataNode).key === 'status') {
          insertIdx = i + 1;
          break;
        }
      }
      const metaNode: MetadataNode = {
        type: 'metadata',
        raw: `progress: ${updates.progress}%`,
        lineStart: 0,
        lineEnd: 0,
        children: [],
        dirty: false,
        key: 'progress',
        value: `${updates.progress}%`,
      };
      cst.nodes.splice(insertIdx, 0, metaNode);
    }
  }

  return true;
}

export function addMilestoneItem(cst: RoadmapCST, milestoneId: string, item: NewTask): boolean {
  const range = findMilestoneRange(cst.nodes, milestoneId);
  if (!range) return false;

  const taskNode = createTaskNode(item, 0);
  cst.nodes.splice(range.endIdx, 0, taskNode);
  return true;
}

export function removeMilestoneItem(cst: RoadmapCST, milestoneId: string, itemId: string): boolean {
  const range = findMilestoneRange(cst.nodes, milestoneId);
  if (!range) return false;

  for (let i = range.headingIdx + 1; i < range.endIdx; i++) {
    if (cst.nodes[i].type === 'task' && (cst.nodes[i] as TaskNode).id === itemId) {
      cst.nodes.splice(i, 1);
      return true;
    }
  }
  return false;
}
