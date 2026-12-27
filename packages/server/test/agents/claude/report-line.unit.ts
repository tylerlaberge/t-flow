import { setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, test } from 'vitest';
import { ReportLine } from '../../../src/agents/claude/report-line.js';

describe('what an agent reports', () => {
  test('is reported one thing after the other, in the order it was added', async () => {
    const line = new ReportLine();
    const reported: string[] = [];

    void line.add(async () => {
      await sleep(5);
      reported.push('a slow report');
    });
    await line.add(async () => {
      reported.push('a quick one after it');
    });

    expect(reported).toEqual(['a slow report', 'a quick one after it']);
  });

  test('goes on after a report that failed', async () => {
    const line = new ReportLine();

    const failed = line.add(async () => {
      throw new Error('refused');
    });
    const next = line.add(async () => 'reported');

    await expect(failed).rejects.toThrow('refused');
    expect(await next).toBe('reported');
  });

  test('puts what a tool call led to after the account of that call, though the call came first', async () => {
    const line = new ReportLine();
    const reported: string[] = [];

    // The handoff arrives before the message in which the agent calls for it has been read.
    const handoff = line.addAfter('call-1', async () => {
      reported.push('the handoff');
    });
    void line.add(async () => {
      reported.push('what the agent said before it');
    });
    line.reach('call-1');
    await handoff;

    expect(reported).toEqual(['what the agent said before it', 'the handoff']);
  });

  test('reports at once what a call led to, when the account has come to the call already', async () => {
    const line = new ReportLine();
    line.reach('call-1');

    expect(await line.addAfter('call-1', async () => 'the handoff')).toBe('the handoff');
  });
});
