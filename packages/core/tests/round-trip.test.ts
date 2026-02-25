import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseLines, serializeNodes } from '../src/parser/markdown-cst.js';

const FIXTURES_DIR = join(import.meta.dirname, 'fixtures');

function readFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), 'utf-8');
}

function assertRoundTrip(filename: string) {
  const input = readFixture(filename);
  const nodes = parseLines(input);
  const output = serializeNodes(nodes);
  expect(output).toBe(input);
}

describe('Round-trip: parse -> serialize === identity', () => {
  it('simple-todo.md', () => assertRoundTrip('simple-todo.md'));
  it('nested-subtasks.md', () => assertRoundTrip('nested-subtasks.md'));
  it('prose-between-sections.md', () => assertRoundTrip('prose-between-sections.md'));
  it('all-metadata.md', () => assertRoundTrip('all-metadata.md'));
  it('simple-roadmap.md', () => assertRoundTrip('simple-roadmap.md'));
  it('empty-sections.md', () => assertRoundTrip('empty-sections.md'));
  it('single-task.md', () => assertRoundTrip('single-task.md'));
  it('whitespace-edge-cases.md', () => assertRoundTrip('whitespace-edge-cases.md'));
  it('roadmap-mixed.md', () => assertRoundTrip('roadmap-mixed.md'));
});
