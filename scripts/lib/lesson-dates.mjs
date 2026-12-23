// Does a lesson's opening line ("why") give the same date as the catalog record the player was scored on?
// Only the opening line is read: it states the work's own date, while notes and answers also mention wars,
// births and later casts, which a pattern cannot tell apart.
const YEAR = '(1[0-9]{3}|20[0-2][0-9])';
const LEAD = new RegExp(`^(?:The|This|An?) (?:(c\\.|circa|around|about) ?)?${YEAR}(?!s|\\s*[-–])\\b`);
const MADE = new RegExp(`\\b(?:made|painted|carved|completed|finished|built|printed|woven|drawn|engraved|photographed|sculpted)\\b(?: [\\w’'-]+){0,4}? (in|around|about|c\\.|circa) ${YEAR}(?!s|\\s*[-–])\\b`, 'i');
const KIND = 'painting|portrait|oil|canvas|landscape|print|woodblock|etching|engraving|drawing|watercolou?r|sculpture|statue|relief|photograph|altarpiece|fresco|panel|lithograph|poster|bronze|marble|vase|bowl|screen|scroll|tapestry|building|still life';
// "oil painting of 1870", "print dated 1929": only in the first sentence, and only close to the word for the object.
const OF = new RegExp(`^[^.]*?\\b(?:${KIND})\\b(?: [\\w’'-]+){0,3}? (?:of|from|dated) (?:(c\\.|circa|around|about) ?)?${YEAR}(?!s|\\s*[-–])\\b`, 'i');
const LOOSE = 10; // years allowed when the lesson itself says "around"

export function openingDate(why) {
  const text = String(why || '');
  const lead = LEAD.exec(text);
  if (lead) return { year: +lead[2], about: Boolean(lead[1]), words: lead[0] };
  const made = MADE.exec(text);
  if (made) return { year: +made[2], about: made[1].toLowerCase() !== 'in', words: made[0] };
  const of = OF.exec(text);
  return of ? { year: +of[2], about: Boolean(of[1]), words: of[0] } : null;
}

export function dateConflict(work, why) {
  const said = openingDate(why);
  if (!said || !Number.isInteger(work?.y) || work.y < 1000) return null;
  const [from, to] = Array.isArray(work.yr) ? work.yr : [work.y, work.y];
  const gap = said.year < from ? from - said.year : said.year > to ? said.year - to : 0;
  return gap > (said.about ? LOOSE : 0) ? { id: work.id, catalog: Array.isArray(work.yr) ? `${from}–${to}` : String(work.y), lesson: said.words, gap } : null;
}
