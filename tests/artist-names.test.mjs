// The game must never ask players for an artist when the record only gives a place, a people or an unknown maker.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artistIsPlaceOrPeople } from '../scripts/lib/domain.mjs';
import { readGlobal } from '../scripts/lib/static-module.mjs';

const isNamedArtist = new Function(readFileSync('index.html', 'utf8').match(/^const isNamedArtist=.*$/m)[0] + ';return isNamedArtist')();
for (const a of ['Iran', 'Egypt, probably Akhmin', 'Bursa, Republic of Türkiye', 'Eastern Iran or Central Asia', 'Turkish', 'Nasca-Wari',
  'Late Roman or Byzantine; Eastern Mediterranean', 'Albrecht Dürer, German, 1471–1528']) assert(artistIsPlaceOrPeople(a), a);
for (const a of ['', 'Albrecht Dürer', 'Nasca artist', 'Berlin Painter', 'Paris Bordone', 'William Louis Sonntag, Sr.', 'Jean-Baptiste-Siméon Chardin',
  'Heinrich Strack and Friedrich Drake', 'Master of Frankfurt', 'The Berlin Painter', 'George Inness']) assert(!artistIsPlaceOrPeople(a), a);
for (const a of ['Dutch 17th Century', 'Dogon blacksmith', 'Lower Niger Bronze Industry', 'The Cathedral of Monopoli', 'Imitator of Vincent van Gogh',
  'Copy after Qiu Ying', 'Spurious signature of Yuan Qian', 'First generation after Nainsukh', 'Nasca artist',
  'Style of Bihzad', 'Studio of Kano Takanobu', 'After Giambologna', 'Possibly Hans Holbein', 'Workshop of Lucas Cranach']) assert(!isNamedArtist(a), a);
for (const a of ['Albrecht Dürer', 'Berlin Painter', 'Exekias']) assert(isNamedArtist(a), a);
const pool = readGlobal('data/pool.js', 'ARTEFACTUM_POOL');
const cultures = new Set(pool.filter(p => p.styleKind === 'culture' && p.style).map(p => p.style.toLowerCase()));
const bad = pool.filter(p => artistIsPlaceOrPeople(p.artist, cultures));
assert.equal(bad.length, 0, `${bad.length} works name a place or a people as the artist, e.g. ${[...new Set(bad.map(p => p.artist))].slice(0, 60).join(' | ')}`);
console.log('ok, artist names are people or marked anonymous');
