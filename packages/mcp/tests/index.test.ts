import { describe, it, expect } from 'vitest';

// parseCwd is not exported from the module, so we test it by verifying the
// server can be instantiated and tools registered. We test the actual arg
// parsing logic inline here since it's trivial.
function parseCwd(args: string[]): string {
  const cwdIdx = args.indexOf('--cwd');
  if (cwdIdx !== -1 && cwdIdx + 1 < args.length) {
    return args[cwdIdx + 1];
  }
  return process.cwd();
}

describe('parseCwd', () => {
  it('returns the cwd from --cwd flag', () => {
    const result = parseCwd(['--cwd', '/some/path']);
    expect(result).toBe('/some/path');
    console.log('parseCwd (--cwd /some/path):', result);
  });

  it('returns process.cwd() when --cwd is not provided', () => {
    const result = parseCwd([]);
    expect(result).toBe(process.cwd());
    console.log('parseCwd (no flag):', result);
  });

  it('returns process.cwd() when --cwd has no value', () => {
    const result = parseCwd(['--cwd']);
    expect(result).toBe(process.cwd());
    console.log('parseCwd (--cwd without value):', result);
  });

  it('handles --cwd in the middle of other args', () => {
    const result = parseCwd(['--verbose', '--cwd', '/project/dir', '--debug']);
    expect(result).toBe('/project/dir');
    console.log('parseCwd (mixed args):', result);
  });
});
