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
const src = html.match(/^function studyFor\(it\)\{[\s\S]*?^\}/m)[0] + (html.match(/^function completeLesson\(.*$/m)?.[0] || '');
const studyFor = new Function('CUES', 'dateLine', src + ';return studyFor')({ ...cues, work: {} }, p => String(p.y));
const lines = kind => new Set(Object.values(cues[kind] || {}).map(c => c.why).filter(Boolean));
const borrowed = new Set([...lines('region'), ...lines('culture'), ...lines('medium')]);
none(visible.filter(p => borrowed.has(studyFor(p).why)).map(name), 'shown a line written for a whole region or people');

// 2. A question the catalogue marks as unfair is really removed.
const at = html.indexOf('p.skip');
assert(at > 0 && /cats/.test(html.slice(at - 200, at + 200)), 'index.html must take p.skip out of the questions');

// 3. Lessons are written for players, so they never mention our files or argue with our own labels.
const text = (o, k = '') => typeof o === 'string' ? [[k, o]] : o && typeof o === 'object' ? Object.entries(o).flatMap(([a, b]) => text(b, k ? `${k}/${a}` : a)) : [];
const working = /\b(metadata|dataset|wikidata|file ?name|the prompt|supplied (record|title|data)|record you gave|the record here|game data|this batch|previous notes|our (record|records|catalogue|database)|(dated|listed|catalogued|labelled) here\b|here dated|text(-generated)? notes|without viewing the image|medium is unknown here|museum lists|catalogued in the united states)/i;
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
const byPicture = new Map();
for (const p of visible) {
  const picture = decodeURIComponent(p.img).replace(/^https?:/, '').replace(/([?&])width=\d+/, '').replaceAll('_', ' ');
  byPicture.set(picture, [...(byPicture.get(picture) || []), p]);
}
none([...byPicture].filter(([, ps]) => ps.length > 1).map(([, ps]) => ps.map(name).join(' = ')), 'two works share a picture');

// 7. A copy, a workshop piece or a follower's work never asks for the master.
const isNamedArtist = new Function(html.match(/^const isNamedArtist=.*$/m)[0] + ';return isNamedArtist')();
none(visible.filter(p => p.artist && p.cats.includes('artist') && !p.skip?.includes('artist') && /^(near|close to|seal of|traditionally attributed to|after|follower|workshop|studio|style|manner|circle|school|copy|imitator|attributed to the workshop)\b.*\b(of|after)\b|^(after|near|close to|traditionally attributed to) /i.test(p.artist) && isNamedArtist(p.artist)).map(p => `${name(p)}: ${p.artist}`), 'asks who made a work that is not by the named artist');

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

// 10. A title is a title, not a catalogue number or a picture's file name.
none(visible.filter(p => !p.title?.trim() || /^Q\d+$|_|\.(jpe?g|png|tiff?)$/i.test(p.title)).map(name), 'title is a number or a file name');

// 11. A place says where the work was made: never empty, and not simply the maker's nationality or the museum's country.
none(visible.filter(p => !p.place?.trim()).map(name), 'no place');
const lived = [ // maker, first year, last year, what the place must (or must not) say, from their well-documented lives
  [/^Mary Cassatt$/, 1875, 1926, /France/], [/^Vincent van Gogh$/, 1887, 1890, /France/], [/^Amedeo Modigliani$/, 1907, 1920, /France/],
  [/^Wassily Kandinsky$/, 1922, 1933, /Germany/], [/^Paul Klee$/, 1921, 1931, /Germany/], [/^Claude Lorrain$/, 1628, 1682, /Italy/], [/^Jusepe de Ribera$/, 1620, 1652, /Italy/],
  [/^Nicolas Poussin$/, 1624, 1640, /Italy/], [/^Nicolas Poussin$/, 1643, 1665, /Italy/],
  [/^Benjamin West$/, 1764, 1820, /^(?!.*United States)/], [/^John Singleton Copley$/, 1776, 1815, /^(?!.*United States)/], [/Whistler$/, 1860, 1903, /^(?!.*United States)/], [/^Helen Hyde$/, 1900, 1913, /^(?!.*United States)/],
];
none(visible.flatMap(p => lived.filter(([who, a, b, ok]) => who.test(p.artist || '') && p.y >= a && p.y <= b && !ok.test(p.place)).map(() => `${name(p)}: ${p.artist}, ${p.y}, ${p.place}`)), 'the maker was living somewhere else');
none(visible.filter(p => /^Ethiopian/.test(p.style || '') && !/Ethiopia|Eritrea/.test(p.place) || /^(Pahari|Rajput|Mughal|Western Indian)/.test(p.style || '') && /Nepal|Tibet|United States/.test(p.place)).map(p => `${name(p)}: ${p.style} from ${p.place}`), 'style and place contradict each other');

// 12. Rembrandt and Piranesi etched, so "engraving" alone is the wrong technique.
none(visible.filter(p => /Rembrandt|Piranesi/.test(p.artist || '') && /^engraving$/i.test(p.medium || '')).map(name), 'an etching is called an engraving');

// 13. A finished lesson is shown, and says each thing once.
const ownLesson = new Function('CUES', 'dateLine', src + ';return studyFor')({ ...cues, work: lessons }, p => String(p.y));
none(visible.filter(p => (lessons[p.id]?.why || lessons[p.id]?.notes?.length) && /haven.t written a study note/.test(ownLesson(p)?.why || '')).map(name), 'has a lesson but says nobody has written one');
const plain = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
none(visible.filter(p => { const l = lessons[p.id], said = new Set((l?.guide || []).map(g => plain(g.a))); return l?.notes?.some(n => said.has(plain(n.body))); }).map(name), 'a note repeats an answer from the same lesson');
// 14. The picture's own file name and the lesson agree with the catalogue about who made it.
const fold = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const file = p => { try { return fold(decodeURIComponent(p.img.split('/').pop().split('?')[0])); } catch { return ''; } };
const makers = [...new Set(visible.filter(p => isNamedArtist(p.artist) && p.artist.trim().split(/\s+/).length > 1).map(p => p.artist))].map(a => [a, ` ${fold(a)} `]);
const names = s => makers.filter(([, a]) => ` ${s} `.includes(a)).map(([a]) => a);
// Checked by hand: the other name is the sitter, the restorer, the studio shown, a co-author or an older attribution.
const makerKnownOther = new Set('Q3475272 Q116819147 Q1130759 Q20035655 Q2607072 Q3937596 Q20879052 Q119807330 Q3220204'.split(' '));
none(visible.filter(p => !p.artist && !makerKnownOther.has(p.id.split(/[/:]/).pop())).map(p => [p, names(file(p) + ' | ' + fold(lessons[p.id]?.why))]).filter(([, a]) => a.length).map(([p, a]) => `${name(p)}: ${a}`), 'the maker is blank, but the picture or lesson names one');
none(visible.filter(p => isNamedArtist(p.artist) && !makerKnownOther.has(p.id.split(/[/:]/).pop())).filter(p => { const a = names(file(p)).filter(n => !fold(p.artist).startsWith(fold(n))), last = fold(p.artist).split(' ').pop(); return a.length && !file(p).includes(last); }).map(p => `${name(p)}: ${p.artist}, picture says ${names(file(p))}`), 'the picture names a different maker');

// 15. The museum is the one that has the version in the picture, not a past owner or a loan.
const pastOwner = /^(F(ü|u)hrermuseum|Augusteum|Museum of Living Dutch Masters|Louvre-Lens|Kaiser[- ]Friedrich[- ]Museum|Corcoran Gallery of Art|Fondazione Prada|Australian Museum)$/;
none(visible.filter(p => pastOwner.test(p.museum || '')).map(p => `${name(p)}: ${p.museum}`), 'the museum is a past owner or a loan');
none(visible.filter(p => /(^|\.)loc\.gov\//.test(p.img.split('?')[0].replace(/^https?:\/\//, '')) && p.museum !== 'Library of Congress').map(p => `${name(p)}: ${p.museum}`), 'a Library of Congress picture under another museum');
const houses = [['Louvre Museum', /\blouvre\b(?! (abu|lens))/], ['Museo del Prado', /\b(museo del|museo nacional del) prado\b/], ['Rijksmuseum', /\brijksmuseum\b/], ['Mauritshuis', /\bmauritshuis\b/], ['Uffizi Gallery', /\buffizi\b/], ['National Gallery of Art', /\bnational gallery of art\b|\bnga \d/], ['Tate Britain', /\btate britain\b/], ['The Metropolitan Museum of Art', /\bmetropolitan museum\b/], ['Milwaukee Art Museum', /\bmilwaukee art museum\b/], ['Musée d\'Orsay', /\borsay\b/]];
const single = p => /Oil|Tempera|Fresco|Marble/.test(simplifyMedium(p.medium) || '');
none(visible.filter(p => p.museum && single(p) && !'Q17276109 Q17324463'.split(' ').includes(p.id.split(/[/:]/).pop())).flatMap(p => houses.filter(([m, re]) => re.test(file(p)) && m !== p.museum && !fold(p.museum).includes(fold(m).split(' ')[0])).map(([m]) => `${name(p)}: ${p.museum}, picture says ${m}`)), 'the picture says it is in another museum');
const sourceURL = new Function(html.match(/^function sourceURL\(it\)\{[\s\S]*?^\}/m)[0] + ';return sourceURL')();
none(visible.filter(p => /^aic\d/.test(p.id) && p.museum && p.museum !== 'Art Institute of Chicago' && /artic\.edu/.test(sourceURL(p))).map(p => `${name(p)}: ${p.museum}`), 'the source link opens another museum\'s version');

// 16. A painting's size is height by width, and a believable number.
const prints = JSON.parse(readFileSync('data/image-fingerprints.json', 'utf8'));
none(visible.filter(p => /Oil|Tempera|Watercolor|Ink|Drawing|print|Engraving|Lithograph|Photograph/i.test(simplifyMedium(p.medium) || '') && (p.dim || '').match(/[\d.]+/g)?.some(n => +n > 3000)).map(p => `${name(p)}: ${p.dim}`), 'impossible size');
none(visible.filter(p => /wikidata/.test(p.id) && /Oil|Tempera/.test(simplifyMedium(p.medium) || '')).filter(p => {
  const m = (p.dim || '').match(/^([\d.]+) × ([\d.]+) cm$/), f = prints[p.id]; if (!m || !f?.w || f.url !== p.img) return false;
  const shape = f.w / f.h, off = r => Math.abs(Math.log(shape / r)); return off(m[2] / m[1]) > 0.2 && off(m[1] / m[2]) < 0.1;
}).map(p => `${name(p)}: ${p.dim}, picture ${prints[p.id].w} × ${prints[p.id].h}`), 'height and width are the wrong way round');

// 17. No placeholder titles.
none(visible.filter(p => /^Untitled\b.*\((China|Japan|Ghana|Egypt|Nigeria|[A-Z][a-z]+)\)$/.test(p.title) && !/Reconstruction/.test(p.title)).map(name), 'the title is a placeholder');

// 18. The accession number or museum in the picture's file name is the museum we name, for prints and blanks too.
const rawFile = p => { try { return decodeURIComponent(p.img.split('/').pop().split('?')[0]).replace(/_/g, ' '); } catch { return ''; } };
const codes = [['National Gallery of Art', /\bNGA \d+|\bNational Gallery of Art\b/], ['The Metropolitan Museum of Art', /\bMET (DP|DT|ES|SF|sf)?\d+/], ['Los Angeles County Museum of Art', /\bLACMA (M|AC)?\.?\d/], ['Rijksmuseum', /\b(RP-[PFT]-|SK-[AC]-|BK-)[\dA-Z]/], ['British Museum', /\bBM (Af|As|EA|Oc)?\d{4}/], ['Cleveland Museum of Art', /\d{4}\.\d+(\.\w+)? - Cleveland Museum of Art/], ['Louvre Museum', /Louvre (Peintures|Sculptures)|Louvre,? (INV|RF|MR|MI)/]];
const lent = new Set(['Q17276109', 'Q17324463']); // on loan: the named museum shows it
none(visible.filter(p => !lent.has(p.id.split(/[/:]/).pop())).flatMap(p => codes.filter(([m, re]) => re.test(rawFile(p)) && p.museum !== m).map(([m]) => `${name(p)}: ${p.museum || 'blank'}, picture's number is ${m}`)), 'the museum does not match the number in the picture\'s file name');

// 19. A print or a painting is not filed under bare ink, wood, cloth or stone, which would mark a right answer wrong.
const bare = /^(ink|wood|textile|stone|ink on paper)$/i;
const printWords = /\b(engraving|woodcut|etching)\b/i, paintWords = /\b(panel painting|oil painting|painting on (wood|panel|silk|cloth)|portrait .{0,30}painted on wood)\b/i;
const notPrint = new Set('Q59399443'.split(' ')); // the lost painting itself was ink on paper
none(visible.filter(p => bare.test(p.medium || '') && !notPrint.has(p.id.split(/[/:]/).pop()) && (/D.rer/.test(p.artist || '') && !/draw|study/i.test(p.title + rawFile(p)) || printWords.test(p.title + ' ' + (lessons[p.id]?.why || '')) || paintWords.test(lessons[p.id]?.why || ''))).map(p => `${name(p)}: ${p.medium}`), 'a print or painting is filed under its bare material');
none(visible.filter(p => /\b(\w+) \1\b/i.test(p.medium || '')).map(p => `${name(p)}: ${p.medium}`), 'the material repeats a word');
none(visible.filter(p => /(catalog|record) (does not|doesn't) give us/i.test(JSON.stringify(lessons[p.id] || ''))).map(name), 'the lesson talks about our missing data');

// 20. A work asked "when" was not made after its artist died.
const lateKnown = new Set('Q465762 Q109344915 Q736832 Q105632698'.split(' ')); // copy, or life dates only roughly known
none(visible.filter(p => p.died && p.cats?.includes('when') && p.y > p.died + 1 && !lateKnown.has(p.id.split(/[/:]/).pop())).map(p => `${name(p)}: ${p.y}, ${p.artist} died ${p.died}`), 'made after the artist died');

// 21. A work that stands in a church is not listed under the museum that once owned some of its panels.
const inPlace = { 'wikidata:Q734834': /Bavo/ }; // the Ghent Altarpiece is in the cathedral it was made for
none(visible.filter(p => inPlace[p.id] && !inPlace[p.id].test(p.museum || '')).map(p => `${name(p)}: ${p.museum || 'blank'}`), 'the museum is not where the work stands');

console.log(`ok, ${visible.length} works agree with their lessons, maps, dates and schedule`);
