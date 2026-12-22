#!/usr/bin/env node
// Fails when a lesson's opening line gives a different date from the catalog record.
//   node scripts/check-lesson-dates.mjs            compare with the known list
//   node scripts/check-lesson-dates.mjs --write    rewrite the known list (only to remove fixed works)
// data/lesson-date-known.json holds the conflicts found when this check was added. It may shrink, never grow.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readGlobal } from './lib/static-module.mjs';
import { dateConflict, openingDate } from './lib/lesson-dates.mjs';

const at = path => fileURLToPath(new URL(`../${path}`, import.meta.url));
const lessons = readGlobal(at('data/teach-works.js'), 'ARTEFACTUM_CUES').work;
const pool = readGlobal(at('data/pool.js'), 'ARTEFACTUM_POOL');
const known = JSON.parse(readFileSync(at('data/lesson-date-known.json'), 'utf8'));
const found = pool.map(work => dateConflict(work, lessons[work.id]?.why)).filter(Boolean);
const read = pool.filter(work => openingDate(lessons[work.id]?.why)).length;
const added = found.filter(c => !known.includes(c.id));
const fixed = known.filter(id => !found.some(c => c.id === id));

if (process.argv.includes('--write')) {
  if (added.length) { console.error('Refusing to add conflicts to the known list. Fix the lesson or the catalog.'); process.exit(1); }
  writeFileSync(at('data/lesson-date-known.json'), JSON.stringify(found.map(c => c.id), null, 1) + '\n');
}
for (const c of added) console.error(`✗ ${c.id}: catalog says ${c.catalog}, lesson says "${c.lesson}"`);
if (fixed.length && !process.argv.includes('--write')) console.error(`✗ ${fixed.length} known conflict(s) are fixed. Run with --write to drop: ${fixed.join(', ')}`);
if (read < 500) console.error(`✗ only ${read} opening dates could be read; the pattern or the data changed`);
if (added.length || (fixed.length && !process.argv.includes('--write')) || read < 500) process.exit(1);
console.log(`✅ lesson dates: ${read} opening dates read, ${found.length} known conflict(s) left, 0 new`);
