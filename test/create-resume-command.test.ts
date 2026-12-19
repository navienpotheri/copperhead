import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { resumeCommand, shellQuote } from '../src/commands/create.js';

describe('the printed resume command quotes for the shell it will be pasted into', () => {
  it('POSIX is unchanged: bare when safe, single quotes (and the quote trick) otherwise', () => {
    expect(shellQuote('/srv/proj/brief.md', 'linux')).toBe('/srv/proj/brief.md');
    expect(shellQuote('/srv/my proj/brief.md', 'darwin')).toBe("'/srv/my proj/brief.md'");
    expect(shellQuote("/srv/it's here", 'linux')).toBe("'/srv/it'\\''s here'");
    expect(shellQuote('/srv/$HOME', 'linux')).toBe("'/srv/$HOME'");
  });

  it('Windows: a path with backslashes is bare, one with a space gets double quotes (cmd.exe and PowerShell both read them)', () => {
    expect(shellQuote('C:\\Work\\proj\\brief.md', 'win32')).toBe('C:\\Work\\proj\\brief.md');
    expect(shellQuote('C:\\Work\\My Project\\brief.md', 'win32')).toBe('"C:\\Work\\My Project\\brief.md"');
    expect(shellQuote('C:\\Work\\Tom & Jerry\\brief.md', 'win32')).toBe('"C:\\Work\\Tom & Jerry\\brief.md"');
  });

  it('Windows: a character that stays live inside double quotes (%, $, backtick) gets PowerShell single quotes', () => {
    expect(shellQuote('C:\\Work\\100%\\brief.md', 'win32')).toBe("'C:\\Work\\100%\\brief.md'");
    expect(shellQuote('C:\\Work\\$(whoami)\\brief.md', 'win32')).toBe("'C:\\Work\\$(whoami)\\brief.md'");
    expect(shellQuote("C:\\Work\\it's $x\\brief.md", 'win32')).toBe("'C:\\Work\\it''s $x\\brief.md'");
  });

  it('the whole command, for each platform', () => {
    const repo = path.resolve('some-project');
    const brief = path.join(repo, 'brief.md');
    const opts = { repoRoot: repo, briefPath: brief, model: 'gpt-5', log: () => {} };
    expect(resumeCommand(opts, 'linux')).toBe(`copperhead --repo ${shellQuote(repo, 'linux')} create --brief ${shellQuote(brief, 'linux')} --model gpt-5`);
    expect(resumeCommand({ ...opts, interactive: true }, 'win32')).toBe(
      `copperhead --repo ${shellQuote(repo, 'win32')} create --brief ${shellQuote(brief, 'win32')} --model gpt-5 --interactive`,
    );
    // a model name with a space, as a Windows user could pass one
    expect(resumeCommand({ ...opts, model: 'my model' }, 'win32')).toContain('--model "my model"');
  });
});
