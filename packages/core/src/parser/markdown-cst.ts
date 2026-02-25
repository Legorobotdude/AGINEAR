import { createHash } from 'crypto';
import type { Priority } from '../schema/types.js';

export type CSTNodeType = 'heading' | 'task' | 'metadata' | 'blank' | 'text';

export interface CSTNode {
  type: CSTNodeType;
  raw: string;
  lineStart: number;
  lineEnd: number;
  children: CSTNode[];
  dirty: boolean;
}

export interface HeadingNode extends CSTNode {
  type: 'heading';
  level: number;
  text: string;
}

export interface TaskInlineMetadata {
  assignee?: string;
  tags: string[];
  priority?: Priority;
  dueDate?: string;
}

export type TaskChildEntry =
  | { kind: 'subtask'; node: TaskNode }
  | { kind: 'note'; raw: string; text: string };

export interface TaskNode extends CSTNode {
  type: 'task';
  id: string;
  indent: number;
  completed: boolean;
  title: string;
  meta: TaskInlineMetadata;
  notes: string[];
  rawNotes: string[];
  childContent: TaskChildEntry[];
}

export interface MetadataNode extends CSTNode {
  type: 'metadata';
  key: string;
  value: string;
}

export interface BlankNode extends CSTNode {
  type: 'blank';
}

export interface TextNode extends CSTNode {
  type: 'text';
  content: string;
}

export type AnyCSTNode = HeadingNode | TaskNode | MetadataNode | BlankNode | TextNode;

const HEADING_RE = /^(#{1,6})\s+(.*)/;
const TASK_RE = /^(\s*)- \[([ xX])\]\s+(.*)/;
const METADATA_KV_RE = /^(\s*)(status|progress):\s*(.*)/i;
const BLANK_RE = /^\s*$/;

const ASSIGNEE_RE = /@(\S+)/g;
const TAG_RE = /#(\S+)/g;
const PRIORITY_RE = /!(critical|high|medium|low)/g;
const DUE_DATE_RE = /\^(\d{4}-\d{2}-\d{2})/g;

const VALID_PRIORITIES = new Set<string>(['critical', 'high', 'medium', 'low']);

export function generateTaskId(title: string, lineNum: number): string {
  const hash = createHash('sha256').update(`${title}:${lineNum}`).digest('hex');
  return hash.slice(0, 8);
}

export function parseInlineMetadata(rawText: string): { title: string; meta: TaskInlineMetadata } {
  const meta: TaskInlineMetadata = { tags: [] };
  let title = rawText;

  const assignees: string[] = [];
  title = title.replace(ASSIGNEE_RE, (_match, name) => {
    assignees.push(name);
    return '';
  });
  if (assignees.length > 0) {
    meta.assignee = assignees[0];
  }

  title = title.replace(TAG_RE, (_match, tag) => {
    meta.tags.push(tag);
    return '';
  });

  title = title.replace(PRIORITY_RE, (_match, p) => {
    if (VALID_PRIORITIES.has(p)) {
      meta.priority = p as Priority;
    }
    return '';
  });

  title = title.replace(DUE_DATE_RE, (_match, date) => {
    meta.dueDate = date;
    return '';
  });

  title = title.replace(/\s{2,}/g, ' ').trim();

  return { title, meta };
}

export function serializeInlineMetadata(title: string, meta: TaskInlineMetadata): string {
  const parts = [title];

  if (meta.assignee) {
    parts.push(`@${meta.assignee}`);
  }
  for (const tag of meta.tags) {
    parts.push(`#${tag}`);
  }
  if (meta.priority) {
    parts.push(`!${meta.priority}`);
  }
  if (meta.dueDate) {
    parts.push(`^${meta.dueDate}`);
  }

  return parts.join(' ');
}

function parseSubtaskBlock(
  lines: string[],
  startJ: number,
  subIndent: number,
  subCompleted: boolean,
  subRawContent: string,
  subRaw: string,
): { subtaskNode: TaskNode; nextJ: number } {
  const { title: subTitle, meta: subMeta } = parseInlineMetadata(subRawContent);
  const subId = generateTaskId(subTitle, startJ + 1);

  const subRawNotes: string[] = [];
  const subNotes: string[] = [];
  const subChildren: CSTNode[] = [];
  const subChildContent: TaskChildEntry[] = [];

  let k = startJ + 1;
  while (k < lines.length) {
    const subNextLine = lines[k];
    if (BLANK_RE.test(subNextLine)) {
      break;
    }
    const subNextIndent = subNextLine.match(/^(\s*)/)?.[1].length ?? 0;
    if (subNextIndent <= subIndent) {
      break;
    }
    const deepTaskMatch = subNextLine.match(TASK_RE);
    if (deepTaskMatch) {
      const deepIndent = deepTaskMatch[1].length;
      const deepCompleted = deepTaskMatch[2].toLowerCase() === 'x';
      const deepRawContent = deepTaskMatch[3];
      const { title: deepTitle, meta: deepMeta } = parseInlineMetadata(deepRawContent);
      const deepId = generateTaskId(deepTitle, k + 1);
      const deepNode: TaskNode = {
        type: 'task',
        raw: subNextLine,
        lineStart: k + 1,
        lineEnd: k + 1,
        children: [],
        dirty: false,
        id: deepId,
        indent: deepIndent,
        completed: deepCompleted,
        title: deepTitle,
        meta: deepMeta,
        notes: [],
        rawNotes: [],
        childContent: [],
      };
      subChildren.push(deepNode);
      subChildContent.push({ kind: 'subtask', node: deepNode });
    } else {
      subRawNotes.push(subNextLine);
      subNotes.push(subNextLine.trim());
      subChildContent.push({ kind: 'note', raw: subNextLine, text: subNextLine.trim() });
    }
    k++;
  }

  const subtaskNode: TaskNode = {
    type: 'task',
    raw: subRaw,
    lineStart: startJ + 1,
    lineEnd: k,
    children: subChildren,
    dirty: false,
    id: subId,
    indent: subIndent,
    completed: subCompleted,
    title: subTitle,
    meta: subMeta,
    notes: subNotes,
    rawNotes: subRawNotes,
    childContent: subChildContent,
  };

  return { subtaskNode, nextJ: k };
}

export function parseLines(input: string): AnyCSTNode[] {
  const lines = input.split('\n');
  const nodes: AnyCSTNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const lineNum = i + 1;

    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      nodes.push({
        type: 'heading',
        raw: line,
        lineStart: lineNum,
        lineEnd: lineNum,
        children: [],
        dirty: false,
        level: headingMatch[1].length,
        text: headingMatch[2],
      } as HeadingNode);
      i++;
      continue;
    }

    const taskMatch = line.match(TASK_RE);
    if (taskMatch) {
      const indent = taskMatch[1].length;
      const completed = taskMatch[2].toLowerCase() === 'x';
      const rawContent = taskMatch[3];
      const { title, meta } = parseInlineMetadata(rawContent);
      const id = generateTaskId(title, lineNum);

      const rawNotes: string[] = [];
      const notes: string[] = [];
      const subtaskChildren: CSTNode[] = [];
      const childContent: TaskChildEntry[] = [];

      let j = i + 1;
      while (j < lines.length) {
        const nextLine = lines[j];

        if (BLANK_RE.test(nextLine)) {
          let k = j + 1;
          let hasMoreContent = false;
          while (k < lines.length && BLANK_RE.test(lines[k])) {
            k++;
          }
          if (k < lines.length) {
            const nextContentLine = lines[k];
            const nextIndent = nextContentLine.match(/^(\s*)/)?.[1].length ?? 0;
            if (nextIndent > indent) {
              hasMoreContent = true;
            }
          }
          if (!hasMoreContent) {
            break;
          }
          rawNotes.push(nextLine);
          notes.push(nextLine.trim());
          childContent.push({ kind: 'note', raw: nextLine, text: nextLine.trim() });
          j++;
          continue;
        }

        const nextLineIndent = nextLine.match(/^(\s*)/)?.[1].length ?? 0;
        if (nextLineIndent <= indent) {
          break;
        }

        const subtaskMatch = nextLine.match(TASK_RE);
        if (subtaskMatch) {
          const subIndent = subtaskMatch[1].length;
          const subCompleted = subtaskMatch[2].toLowerCase() === 'x';
          const subRawContent = subtaskMatch[3];

          const { subtaskNode, nextJ } = parseSubtaskBlock(
            lines, j, subIndent, subCompleted, subRawContent, nextLine,
          );
          subtaskChildren.push(subtaskNode);
          childContent.push({ kind: 'subtask', node: subtaskNode });
          j = nextJ;
          continue;
        }

        // It's indented text — notes
        rawNotes.push(nextLine);
        notes.push(nextLine.trim());
        childContent.push({ kind: 'note', raw: nextLine, text: nextLine.trim() });
        j++;
      }

      const taskNode: TaskNode = {
        type: 'task',
        raw: line,
        lineStart: lineNum,
        lineEnd: j,
        children: subtaskChildren,
        dirty: false,
        id,
        indent,
        completed,
        title,
        meta,
        notes,
        rawNotes,
        childContent,
      };
      nodes.push(taskNode);
      i = j;
      continue;
    }

    const metadataMatch = line.match(METADATA_KV_RE);
    if (metadataMatch) {
      nodes.push({
        type: 'metadata',
        raw: line,
        lineStart: lineNum,
        lineEnd: lineNum,
        children: [],
        dirty: false,
        key: metadataMatch[2].toLowerCase(),
        value: metadataMatch[3].trim(),
      } as MetadataNode);
      i++;
      continue;
    }

    if (BLANK_RE.test(line)) {
      nodes.push({
        type: 'blank',
        raw: line,
        lineStart: lineNum,
        lineEnd: lineNum,
        children: [],
        dirty: false,
      } as BlankNode);
      i++;
      continue;
    }

    nodes.push({
      type: 'text',
      raw: line,
      lineStart: lineNum,
      lineEnd: lineNum,
      children: [],
      dirty: false,
      content: line,
    } as TextNode);
    i++;
  }

  return nodes;
}

function serializeTaskNode(taskNode: TaskNode, lines: string[]): void {
  if (taskNode.dirty) {
    lines.push(serializeDirtyNode(taskNode));
  } else {
    lines.push(taskNode.raw);
  }

  for (const entry of taskNode.childContent) {
    if (entry.kind === 'note') {
      lines.push(entry.raw);
    } else {
      serializeTaskNode(entry.node, lines);
    }
  }
}

export function serializeNodes(nodes: AnyCSTNode[]): string {
  const lines: string[] = [];

  for (const node of nodes) {
    if (node.type === 'task') {
      serializeTaskNode(node as TaskNode, lines);
    } else if (node.dirty) {
      lines.push(serializeDirtyNode(node));
    } else {
      lines.push(node.raw);
    }
  }

  return lines.join('\n');
}

function serializeDirtyNode(node: AnyCSTNode): string {
  switch (node.type) {
    case 'heading': {
      const h = node as HeadingNode;
      return `${'#'.repeat(h.level)} ${h.text}`;
    }
    case 'task': {
      const t = node as TaskNode;
      const checkbox = t.completed ? '[x]' : '[ ]';
      const content = serializeInlineMetadata(t.title, t.meta);
      const indentStr = ' '.repeat(t.indent);
      return `${indentStr}- ${checkbox} ${content}`;
    }
    case 'metadata': {
      const m = node as MetadataNode;
      return `${m.key}: ${m.value}`;
    }
    case 'blank':
      return '';
    case 'text': {
      const tx = node as TextNode;
      return tx.content;
    }
    default:
      return (node as CSTNode).raw;
  }
}
