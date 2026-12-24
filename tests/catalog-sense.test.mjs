// A work's facts and its lesson must agree with each other: no borrowed lines, no working notes, no impossible places or dates.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simplifyMedium } from '../scripts/lib/domain.mjs';
import { readGlobal } from '../scripts/lib/static-module.mjs';

const html = readFileSync('index.html', 'utf8');
const pool = readGlobal('data/pool.js', 'ARTEFACTUM_POOL');
const lessons = readGlobal('data/teach-works.js', 'ARTEFACTUM_CUES').work;
const cues = readGlobal('data/cues.js', 'ARTEFACTUM_CUES');
const daily = readGlobal('data/daily-order.js', 'ARTEFACTUM_DAILY').byDate;
const countries = readGlobal('data/countries.js', 'ARTEFACTUM_COUNTRIES');
const visible = pool.filter(p => p.img && p.cats && p.play !== false);
const name = p => `${p.id} "${p.title}"`;
const none = (bad, why) => assert.equal(bad.length, 0, `${bad.length} works: ${why}\n  ${bad.slice(0, 25).join('\n  ')}`);

// 1. A work without its own lesson never borrows a line about a whole continent, people or place.
const src = html.match(/^function studyFor\(it\)\{[\s\S]*?^\}/m)[0];
const studyFor = new Function('CUES', 'dateLine', src + ';return studyFor')({ ...cues, work: {} }, p => String(p.y));
const lines = kind => new Set(Object.values(cues[kind] || {}).map(c => c.why).filter(Boolean));
const borrowed = new Set([...lines('region'), ...lines('culture'), ...lines('medium')]);
none(visible.filter(p => borrowed.has(studyFor(p).why)).map(name), 'shown a line written for a whole region or people');

// 2. A question the catalogue marks as unfair is really removed.
const at = html.indexOf('p.skip');
assert(at > 0 && /cats/.test(html.slice(at - 200, at + 200)), 'index.html must take p.skip out of the questions');

// 3. Lessons are written for players, so they never mention our files or argue with our own labels.
const text = (o, k = '') => typeof o === 'string' ? [[k, o]] : o && typeof o === 'object' ? Object.entries(o).flatMap(([a, b]) => text(b, k ? `${k}/${a}` : a)) : [];
const working = /\b(metadata|dataset|wikidata|file ?name|the prompt|supplied (record|title|data)|record you gave|the record here|game data|this batch|previous notes|our (record|records|catalogue|database)|(dated|listed|catalogued|labelled) here\b|here dated)/i;
none(visible.flatMap(p => text(lessons[p.id]).filter(([, s]) => working.test(s)).map(([k, s]) => `${name(p)} ${k}: ${s.slice(0, 120)}`)), 'lesson contains working notes');
none(visible.filter(p => /\b(as catalogued|appears to be|listed as|per the)\b/i.test(p.medium || '')).map(p => `${name(p)}: ${p.medium}`), 'material contains a remark');

// 4. Coordinates fall in or next to a country the place names.
const alias = { 'usa': 'united states of america', 'united states': 'united states of america', 'england': 'united kingdom', 'scotland': 'united kingdom', 'wales': 'united kingdom', 'great britain': 'united kingdom', 'the netherlands': 'netherlands', 'holland': 'netherlands', 'czech republic': 'czechia', 'türkiye': 'turkey' };
const box = new Map(countries.map(c => [c.n.toLowerCase(), c.b]));
const near = ([w, s, e, n], p) => p.lat >= s - 3 && p.lat <= n + 3 && (p.lng >= w - 3 && p.lng <= e + 3);
none(visible.filter(p => p.place && p.lat != null && !/rapa nui|easter island|hawai|guam/i.test(p.place)).filter(p => {
  const said = p.place.toLowerCase().split(/[(),;/]|\bor\b|\band\b/).map(s => s.trim()).map(s => alias[s] || s).filter(s => box.has(s));
  return said.length && !said.some(s => near(box.get(s), p));
}).map(p => `${name(p)}: ${p.place} at ${p.lat}, ${p.lng}`), 'the map pin is not in the country named');

none(visible.filter(p => /\b(periods?|century|centuries|dynasty)\b/i.test(p.place || '')).map(p => `${name(p)}: ${p.place}`), 'the place names a time, not a place');

// 5. A date range runs forwards and holds the year the player is scored on.
none(visible.filter(p => p.yr && (p.yr[0] > p.yr[1] || p.y < p.yr[0] || p.y > p.yr[1])).map(p => `${name(p)}: ${p.y} not in ${p.yr}`), 'year outside its own range');

// 6. One picture, one work.
const byPicture = Map.groupBy(visible, p => decodeURIComponent(p.img).replace(/^https?:/, '').replace(/([?&])width=\d+/, '').replaceAll('_', ' '));
none([...byPicture].filter(([, ps]) => ps.length > 1).map(([, ps]) => ps.map(name).join(' = ')), 'two works share a picture');

// 7. A copy, a workshop piece or a follower's work never asks for the master.
const isNamedArtist = new Function(html.match(/^const isNamedArtist=.*$/m)[0] + ';return isNamedArtist')();
none(visible.filter(p => p.artist && p.cats.includes('artist') && !p.skip?.includes('artist') && /^(after|follower|workshop|studio|style|manner|circle|school|copy|imitator|attributed to the workshop)\b.*\b(of|after)\b|^after /i.test(p.artist) && isNamedArtist(p.artist)).map(p => `${name(p)}: ${p.artist}`), 'asks who made a work that is not by the named artist');

// 8. A lesson does not open by calling the work a different kind of object.
const kinds = [
  [['Photograph'], /^[^.]*\b(oil painting|watercolou?r|engraving|etching|marble|bronze) /i],
  [['Lithograph', 'Engraving', 'Woodblock print'], /^[^.]*\b(oil painting|oil on canvas|marble (sculpture|statue)|pen drawing|ink drawing)\b/i],
  [['Oil paint', 'Tempera', 'Fresco'], /^[^.]*\b(woodcut|engraving|etching|lithograph|photograph|watercolou?r) (by|from|of)\b/i],
  [['Ceramic', 'Textile', 'Glass', 'Gold', 'Silver', 'Bone', 'Shell'], /^[^.]*\b(oil painting|watercolou?r|engraving|etching|stone object|stone (sculpture|carving))\b/i],
];
none(visible.filter(p => { const why = lessons[p.id]?.why, m = simplifyMedium(p.medium); return why && kinds.some(([ms, re]) => ms.includes(m) && re.test(why.split(/\brather than\b|\bnot an?\b|\binstead of\b/i)[0])); }).map(p => `${name(p)} [${p.medium}]: ${lessons[p.id].why.slice(0, 130)}`), 'lesson opens with a different kind of object');

// 9. Every scheduled day can be played as scheduled. One unplayable work would replace the whole day.
const byId = new Map(pool.map(p => [p.id, p]));
const today = new Date().toISOString().slice(0, 10);
none(Object.entries(daily).filter(([d]) => d >= today).flatMap(([d, tiers]) => Object.entries(tiers).flatMap(([tier, ids]) => [
  ...(ids.length === 5 && new Set(ids).size === 5 ? [] : [`${d} ${tier}: needs five different works`]),
  ...ids.filter(id => { const p = byId.get(id); return !(p?.img && p.cats && p.play !== false && (p.medium || p.style)); }).map(id => `${d} ${tier}: ${id}`)])), 'scheduled but cannot be played');

console.log(`ok, ${visible.length} works agree with their lessons, maps, dates and schedule`);
