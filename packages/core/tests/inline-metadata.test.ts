import { describe, it, expect } from 'vitest';
import { parseInlineMetadata, serializeInlineMetadata } from '../src/parser/markdown-cst.js';

describe('Inline Metadata Parsing', () => {
  it('parses assignee', () => {
    const result = parseInlineMetadata('Build the thing @aditya');
    expect(result.title).toBe('Build the thing');
    expect(result.meta.assignee).toBe('aditya');
  });

  it('parses multiple tags', () => {
    const result = parseInlineMetadata('Build the thing #backend #api');
    expect(result.title).toBe('Build the thing');
    expect(result.meta.tags).toEqual(['backend', 'api']);
  });

  it('parses priority', () => {
    const result = parseInlineMetadata('Fix the bug !critical');
    expect(result.title).toBe('Fix the bug');
    expect(result.meta.priority).toBe('critical');
  });

  it('parses due date', () => {
    const result = parseInlineMetadata('Ship feature ^2025-03-15');
    expect(result.title).toBe('Ship feature');
    expect(result.meta.dueDate).toBe('2025-03-15');
  });

  it('parses all metadata types in one line', () => {
    const result = parseInlineMetadata('Implement search @aditya #backend #search !high ^2025-06-01');
    expect(result.title).toBe('Implement search');
    expect(result.meta.assignee).toBe('aditya');
    expect(result.meta.tags).toEqual(['backend', 'search']);
    expect(result.meta.priority).toBe('high');
    expect(result.meta.dueDate).toBe('2025-06-01');
  });

  it('handles metadata tokens in the middle of the title', () => {
    const result = parseInlineMetadata('Build @aditya the auth #backend flow');
    expect(result.title).toBe('Build the auth flow');
    expect(result.meta.assignee).toBe('aditya');
    expect(result.meta.tags).toEqual(['backend']);
  });

  it('handles task with no metadata', () => {
    const result = parseInlineMetadata('Just a plain task');
    expect(result.title).toBe('Just a plain task');
    expect(result.meta.assignee).toBeUndefined();
    expect(result.meta.tags).toEqual([]);
    expect(result.meta.priority).toBeUndefined();
    expect(result.meta.dueDate).toBeUndefined();
  });

  it('ignores invalid priority values', () => {
    const result = parseInlineMetadata('Task !unknown');
    expect(result.title).toBe('Task !unknown');
    expect(result.meta.priority).toBeUndefined();
  });

  it('collapses extra whitespace after removing tokens', () => {
    const result = parseInlineMetadata('Build  @aditya  #tag  !high  thing');
    expect(result.title).not.toContain('  ');
  });
});

describe('Inline Metadata Serialization', () => {
  it('serializes title only', () => {
    const result = serializeInlineMetadata('Build thing', { tags: [] });
    expect(result).toBe('Build thing');
  });

  it('serializes all metadata', () => {
    const result = serializeInlineMetadata('Build thing', {
      assignee: 'aditya',
      tags: ['backend', 'api'],
      priority: 'high',
      dueDate: '2025-06-01',
    });
    expect(result).toBe('Build thing @aditya #backend #api !high ^2025-06-01');
  });

  it('round-trips metadata correctly', () => {
    const original = 'Implement search @aditya #backend #search !high ^2025-06-01';
    const { title, meta } = parseInlineMetadata(original);
    const serialized = serializeInlineMetadata(title, meta);
    expect(serialized).toBe('Implement search @aditya #backend #search !high ^2025-06-01');
  });
});
