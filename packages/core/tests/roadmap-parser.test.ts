import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseRoadmap } from '../src/parser/roadmap-parser.js';

const FIXTURES_DIR = join(import.meta.dirname, 'fixtures');

function readFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), 'utf-8');
}

describe('Roadmap Parser', () => {
  it('parses simple roadmap with milestones, status, and progress', () => {
    const doc = parseRoadmap(readFixture('simple-roadmap.md'));

    expect(doc.title).toBe('Product Roadmap');
    expect(doc.milestones).toHaveLength(2);

    const mvp = doc.milestones[0];
    expect(mvp.title).toBe('MVP Launch');
    expect(mvp.status).toBe('in-progress');
    expect(mvp.progress).toBe(60);
    expect(mvp.description).toBe('Core features needed for initial release.');
    expect(mvp.items).toHaveLength(3);
    expect(mvp.items[0].title).toBe('User authentication');
    expect(mvp.items[0].completed).toBe(true);
    expect(mvp.items[2].title).toBe('Payment integration');
    expect(mvp.items[2].completed).toBe(false);

    const v2 = doc.milestones[1];
    expect(v2.title).toBe('V2 Features');
    expect(v2.status).toBe('planned');
    expect(v2.progress).toBeUndefined();
    expect(v2.description).toBe('Nice-to-have features for the second release.');
    expect(v2.items).toHaveLength(3);
  });

  it('parses roadmap with mixed metadata and inline task metadata', () => {
    const doc = parseRoadmap(readFixture('roadmap-mixed.md'));

    expect(doc.title).toBe('Roadmap');
    expect(doc.milestones).toHaveLength(2);

    const q1 = doc.milestones[0];
    expect(q1.title).toBe('Q1 2025 - Foundation');
    expect(q1.status).toBe('completed');
    expect(q1.progress).toBe(100);
    expect(q1.description).toBe('Built the core infrastructure.');
    expect(q1.items).toHaveLength(3);
    expect(q1.items.every(i => i.completed)).toBe(true);

    const q2 = doc.milestones[1];
    expect(q2.title).toBe('Q2 2025 - Growth');
    expect(q2.status).toBe('in-progress');
    expect(q2.progress).toBe(30);
    expect(q2.items).toHaveLength(3);

    const socialLogin = q2.items[1];
    expect(socialLogin.title).toBe('Social login');
    expect(socialLogin.assignee).toBe('team');
    expect(socialLogin.tags).toEqual(['feature']);
    expect(socialLogin.priority).toBe('high');
  });

  it('generates stable milestone IDs', () => {
    const doc1 = parseRoadmap(readFixture('simple-roadmap.md'));
    const doc2 = parseRoadmap(readFixture('simple-roadmap.md'));

    expect(doc1.milestones[0].id).toBe(doc2.milestones[0].id);
    expect(doc1.milestones[0].id).toHaveLength(8);
  });

  it('defaults milestone status to planned when no status line', () => {
    const input = `# Roadmap\n\n## Upcoming\n- [ ] Something`;
    const doc = parseRoadmap(input);

    expect(doc.milestones[0].status).toBe('planned');
    expect(doc.milestones[0].progress).toBeUndefined();
  });
});
