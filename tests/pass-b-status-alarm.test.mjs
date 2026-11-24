// Stuck alarm (owner 2026-10-21): silent when healthy or explained; ALERT on a deliberate stop, an abandoned lock,
// or hours with no calls. Builds throwaway evidence repos with backdated commits. Offline.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

let n = 0; const check = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`FAIL ${name}`); throw e; } };
const ago = h => new Date(Date.now() - h * 3600000).toISOString();
function evidence({ commits, lease, status }) {
  const d = mkdtempSync(join(tmpdir(), 'alarm-'));
  execFileSync('git', ['init', '-q', d]); mkdirSync(join(d, 'state'));
  writeFileSync(join(d, 'state', 'schedule.json'), JSON.stringify({ timeZone: 'Europe/Paris', hours: 'all-day' }));
  if (lease) writeFileSync(join(d, 'state', 'lease.json'), JSON.stringify(lease));
  if (status) writeFileSync(join(d, 'state', 'status.json'), JSON.stringify(status));
  for (const [h, msg] of commits) execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', msg],
    { env: { ...process.env, GIT_AUTHOR_DATE: ago(h), GIT_COMMITTER_DATE: ago(h) } });
  return d;
}
const alarm = d => execFileSync('node', ['scripts/pass-b-status-report.mjs', '--evidence', d, '--alarm'], { encoding: 'utf8' }).trim();

check('healthy run in progress: OK', () => {
  const d = evidence({ commits: [[0.5, 'lease: acquire by routine-x'], [0.1, 'reserve cf-1 w']], lease: { holder: 'routine-x', acquiredAt: ago(0.5) } });
  assert.equal(alarm(d), 'OK'); rmSync(d, { recursive: true });
});
check('fresh deliberate stop holding the lock: ALERT', () => {
  const d = evidence({ commits: [[1, 'reserve cf-1 w'], [0.5, 'status: FAIL-CLOSED: x']], lease: { holder: 'routine-x', acquiredAt: ago(2) },
    status: { holder: 'routine-x', exit: 1, summary: 'FAIL-CLOSED: preserved-pause: w/B3', updatedAt: ago(0.5) } });
  assert.match(alarm(d), /^ALERT: .*stopped on purpose: FAIL-CLOSED: preserved-pause/); rmSync(d, { recursive: true });
});
check('abandoned lock (no activity 5 h): ALERT; at 3 h it is still self-healing territory: OK', () => {
  const d = evidence({ commits: [[5, 'reserve cf-1 w']], lease: { holder: 'routine-x', acquiredAt: ago(6) } });
  assert.match(alarm(d), /^ALERT: .*lock held by routine-x/); rmSync(d, { recursive: true });
  const e = evidence({ commits: [[3, 'reserve cf-1 w']], lease: { holder: 'routine-x', acquiredAt: ago(4) } });
  assert.equal(alarm(e), 'OK'); rmSync(e, { recursive: true });
});
check('no calls for 7 h with nothing explaining it: ALERT; a pacing pause: OK', () => {
  const d = evidence({ commits: [[7, 'reserve cf-1 w'], [6.9, 'status: done']], status: { holder: 'routine-x', exit: 0, summary: 'finished', updatedAt: ago(6.9) } });
  assert.match(alarm(d), /^ALERT: .*no calls since/); rmSync(d, { recursive: true });
  const e = evidence({ commits: [[7, 'reserve cf-1 w'], [6.9, 'status: paced']], status: { holder: 'routine-x', exit: 0, summary: 'stop=pacing: weekly ahead', updatedAt: ago(6.9) } });
  assert.equal(alarm(e), 'OK'); rmSync(e, { recursive: true });
});
check('VSD-075: a stage holding >= 25% of at least 10 outcomes is flagged in the report; a normal rate is not', () => {
  const report = d => execFileSync('node', ['scripts/pass-b-status-report.mjs', '--evidence', d], { encoding: 'utf8' });
  const outs = (run, held, acc) => [...Array(held)].map((_, i) => [1, `outcome ${run} w${i}: held`]).concat([...Array(acc)].map((_, i) => [1, `outcome ${run} a${i}: accepted`]));
  const d = evidence({ commits: [...outs('cf-aaaa', 6, 6), ...outs('cf-bbbb', 1, 19)] });
  const r = report(d); assert.match(r, /High hold rate .*cf-aaaa 50% of 12/); assert.doesNotMatch(r, /cf-bbbb/); rmSync(d, { recursive: true });
  const e = evidence({ commits: outs('cf-aaaa', 3, 4) }); assert.doesNotMatch(report(e), /High hold rate/, 'too few outcomes to judge'); rmSync(e, { recursive: true });
});
check('a deliberate pause is not a stall: OK in the alarm, "Paused on purpose" in the report (2026-11-24)', () => {
  const d = evidence({ commits: [[90, 'reserve cf-1 w']], status: { holder: 'laptop-x', exit: 0, summary: 'ten complete; nightly routine left paused', updatedAt: ago(89) } });
  assert.equal(alarm(d), 'OK');
  assert.match(execFileSync('node', ['scripts/pass-b-status-report.mjs', '--evidence', d], { encoding: 'utf8' }), /Paused on purpose/); rmSync(d, { recursive: true });
});
check('a stall older than the log window is not a new stall at every check (2026-11-24)', () => {
  const d = evidence({ commits: [[90, 'reserve cf-1 w']], status: { holder: 'routine-x', exit: 0, summary: 'done', updatedAt: ago(89) } });
  // A zone where now is not the daily 09:00-10:59 reminder.
  const h = new Date().getUTCHours(); writeFileSync(join(d, 'state', 'schedule.json'), JSON.stringify({ timeZone: h === 9 || h === 10 ? 'Asia/Tokyo' : 'UTC' }));
  assert.match(alarm(d), /^STILL STUCK/); rmSync(d, { recursive: true });
});
console.log(`pass-b-status-alarm.test: ${n} checks passed`);
