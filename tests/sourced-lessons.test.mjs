// Lessons marked teaching-v2/1 come from the sourced pipeline. They have no introduction, every note and
// question must show, and pins sit exactly where they were checked. Also holds their minimum content.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readGlobal } from '../scripts/lib/static-module.mjs';

const html = readFileSync('index.html', 'utf8');
const CUES = { work: {}, style: {}, culture: {}, region: { r: { why: 'Region text', cues: ['Old cue'] } } };
const { studyFor, notesHTML, guideHTML, hotspotText } = new Function('CUES', 'dateLine', [
  html.match(/^function esc\(s\).*$/m)[0],
  html.match(/function studyFor\(it\)\{[\s\S]*?\n\}/)[0],
  html.slice(html.indexOf('const GENERIC_Q='), html.indexOf('// De-clutter look-closer')),
  'return {studyFor, notesHTML, guideHTML, hotspotText}',
].join('\n'))(CUES, p => String(p.y));
const lesson = { renderPolicy: 'teaching-v2/1', cues: ['Clue'],
  notes: [{ head: 'Unpinned', body: 'Wide' }, { head: 'Second', body: 'Left', x: 14, y: 20 }, { head: 'Third', body: 'Right', x: 80, y: 36 }],
  guide: [{ q: 'Who made it?', a: 'A & B' }, { q: 'One?', a: '1' }, { q: 'Two?', a: '2' }, { q: 'Three?', a: '3' }] };
CUES.work.a = lesson;
assert.equal(studyFor({ id: 'a', region: 'r' }), lesson, 'a lesson without an introduction must not fall back to region text');
assert.match(notesHTML(lesson.notes, true), /Unpinned/);
assert.doesNotMatch(notesHTML(lesson.notes), /Unpinned/, 'older lessons still hide unpinned filler');
assert.match(guideHTML(lesson.guide, true), /Who made it\?/);
assert.doesNotMatch(guideHTML(lesson.guide), /Who made it\?/);
assert.equal(hotspotText(lesson, { n: 2 }), 'Second');
assert.equal(hotspotText({ cues: ['c'] }, { n: 1 }), 'c');
CUES.work.b = { notes: lesson.notes, why: 'Intro' };
assert.equal(studyFor({ id: 'b', region: 'r' }), CUES.work.b);
assert.match(studyFor({ id: 'none', region: 'r' }).why, /^Made in r, .*haven’t written/, 'a work without a lesson says so instead of borrowing one');
CUES.work.c = { notes: lesson.notes };
const onlyNotes = studyFor({ id: 'c', region: 'r' });
assert.equal(onlyNotes.notes, lesson.notes, 'a work with only notes must still show them');
assert.match(onlyNotes.why, /^Made in r, /);
assert.doesNotMatch(onlyNotes.why, /haven’t written/, 'and must not say there is no note');

// A shared link, a gallery page and a reopened answer have no round to prefetch the lesson: each must load it and redraw.
for (const view of ['renderGalleryDetail', 'renderWorkPage', 'qaView', 'renderReveal']) {
  const at = html.indexOf(`function ${view}(`), end = html.indexOf('\nfunction ', at + 1);
  assert.match(html.slice(at, end), /redrawWithNotes\(/, view + ' must load its lesson');
}
{ const loader = html.slice(html.indexOf('const NOTE_SHARDS'), html.indexOf('const HOTSPOTS ='));
  const stage = { firstElementChild: {} }, C = { work: {} }; let drawn = 0;
  const { redrawWithNotes } = new Function('CUES', 'fetch', 'document', loader + 'return {redrawWithNotes}')(C, async () => ({ ok: true, json: async () => ({ a: lesson }) }), { getElementById: () => stage });
  redrawWithNotes(['a'], () => drawn++); await new Promise(r => setTimeout(r, 5)); assert.equal(drawn, 1); assert.equal(C.work.a, lesson);
  redrawWithNotes(['a'], () => drawn++); await new Promise(r => setTimeout(r, 5)); assert.equal(drawn, 1, 'no redraw when already loaded');
  redrawWithNotes(['b'], () => drawn++); stage.firstElementChild = {}; await new Promise(r => setTimeout(r, 5)); assert.equal(drawn, 1, 'no redraw after moving on'); }

const works = readGlobal('data/teach-works.js', 'ARTEFACTUM_CUES').work, spots = readGlobal('data/hotspots.js', 'ARTEFACTUM_HOTSPOTS');
const ids = new Set(readGlobal('data/pool.js', 'ARTEFACTUM_POOL').map(p => p.id)), bad = []; let n = 0;
const flat = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), split = s => s.split(/(?<=[.!?])\s+/);
for (const [id, L] of Object.entries(works)) {
  if (L.renderPolicy !== 'teaching-v2/1') continue; n++;
  const all = [...L.cues, ...L.notes.flatMap(x => split(x.body)), ...L.guide.flatMap(x => split(x.a))], say = (ok, why) => ok || bad.push(`${id}: ${why}`);
  say(ids.has(id), 'not in the catalogue'); say(!L.why, 'has an introduction');
  say(L.cues.length >= 2, 'fewer than 2 clues'); say(L.notes.length >= 3, 'fewer than 3 notes'); say(L.guide.length >= 4, 'fewer than 4 questions');
  say(new Set(all.map(flat)).size === all.length, 'repeats a sentence'); say(all.every(t => t.trim() && !/->|\[object|\bF\d+\b/.test(t)), 'leftover working text');
  say(L.notes.every(x => x.head && x.body), 'empty note'); say(L.guide.every(x => x.q.endsWith('?') && x.a), 'empty question');
  const pins = L.notes.flatMap((x, i) => x.x == null ? [] : [{ n: i + 1, x: x.x, y: x.y }]);
  say(pins.every(p => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100), 'pin outside the picture');
  say(JSON.stringify(spots[id] || []) === JSON.stringify(pins), 'pins differ from hotspots');
}
assert.deepEqual(bad, []);
console.log(`✅ sourced lessons: display rules hold, ${n} lessons complete`);
