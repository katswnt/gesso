import assert from 'node:assert/strict';
import { dateConflict, openingDate } from '../scripts/lib/lesson-dates.mjs';

const work = (y, yr) => ({ id: 'w', y, ...(yr ? { yr } : {}) });
// Real mismatches found in the live catalog.
assert.equal(dateConflict(work(1864), 'An 1850 American oil study of a tree by Albert Bierstadt.').gap, 14);
assert.equal(dateConflict(work(1635, [1635, 1635]), 'A 1632 Spanish Baroque oil by Velázquez.').gap, 3);
assert.equal(dateConflict(work(1618), 'Oil painting made in Rome around 1638, showing shepherds.').gap, 20);
assert.equal(dateConflict(work(1887), 'This is a French Impressionist oil painting of 1870, and the giveaway is the brushwork.').gap, 17);
assert.equal(dateConflict(work(1880), 'This is a Japanese woodblock print dated 1929.').gap, 49);
// Agreement, ranges and honest approximations pass.
assert.equal(dateConflict(work(1886), 'The 1886 Statue of Liberty is a colossal copper figure.'), null);
assert.equal(dateConflict(work(1625, [1620, 1630]), 'A 1622 Flemish landscape.'), null);
assert.equal(dateConflict(work(1603), 'A drawing made in Isfahan around 1600.'), null);
// Decades, ranges, other events and undated lines are not read as the work's date.
for (const why of ['The 1860s brought new paints.', 'A 1914-18 war memorial.', 'He died in 1890.', 'A painting of the 1860s.', 'An etching of the war of 1812-15.', 'A quiet harbour scene.', '', undefined]) assert.equal(openingDate(why), null, String(why));
// BCE and early works use another notation and are skipped.
assert.equal(dateConflict(work(-600), 'A 1922 excavation find.'), null);
console.log('✅ lesson-dates.test PASS');
