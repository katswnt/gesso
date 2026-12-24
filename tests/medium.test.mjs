// Fixtures for the medium classifier — the domain rule that "medium" is the material/process, not the
// support. Runs each case against BOTH scripts/lib/domain.mjs AND the copy extracted from index.html,
// so the two can't silently drift. Run: node tests/medium.test.mjs
import { readFileSync } from "node:fs";
import { simplifyMedium as libSimplify } from "../scripts/lib/domain.mjs";

// extract the client's simplifyMedium straight from index.html so we test the shipped code
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const fnSrc = html.match(/function simplifyMedium\(s\)\{[\s\S]*?tidyFallback\(raw\);\s*\}/);
if(!fnSrc) throw new Error("could not extract client simplifyMedium from index.html");
const clientSimplify = new Function(fnSrc[0] + "\nreturn simplifyMedium;")();

const CASES = [
  ["Oil on panel", "Oil paint"],            // paint beats the wood support
  ["oil on canvas", "Oil paint"],
  ["Tempera on wood", "Tempera"],
  ["Gelatin silver print", "Photograph"],   // process, not the silver
  ["Silver", "Silver"],                       // a genuine silver object
  ["Copper", "Copper"],                       // not Bronze
  ["Engraving on copperplate", "Engraving"], // intaglio print, distinct from East-Asian woodblock
  ["Bronze", "Bronze"],
  ["Wood", "Wood"],
  ["Carved olive pit", "Wood"],               // fruit-stone carving → Wood, not Mixed media
  ["Albumen silver print from glass negative", "Photograph"],
  ["Fritware, underglaze-painted", "Ceramic"],
  ["Fritware, polychrome underglaze painted", "Ceramic"],
  ["Quartzite", "Stone"],
  ["Greywacke", "Stone"],
  ["Granodiorite", "Stone"],
  ["Travertine (tecali)", "Stone"],
  ["Ink and gold on paper", "Ink"],
  ["Leather", "Leather"],
  ["leather", "Leather"],
  ["Wax", "Wax"],
  ["wax", "Wax"],
  ["egyptian blue", "Egyptian blue"],
  ["gesso", "Gesso"],
  ["unclassified material, secondary material", "Unclassified material"],
  ["verbose unclassified material record", "Verbose"],
  ["Carving", ""],                            // technique, not a material → dropped (no guess/score)
  ["carved", ""],
  ["Carved ivory", "Ivory"],                  // material still wins when present
  ["", ""],
  ["—", ""],
  ["mixed media on paper", "Mixed media"],   // mixed media IS a valid, guessable answer
  ["mixed-media collage", "Mixed media"],
  ["assemblage of found plastic and wire", "Mixed media"],
  ["Silver, gold, and enamel", "Silver"],    // composite → bucket by primary (first-named) material
  ["Silver, gilt", "Silver"],
  ["Hammered brass inlaid with gold, silver, and black paste", "Bronze"], // brass basin → primary metal, guessable
  // metals are NOT all "Bronze" (regression: a steel sword / pewter photo plate scored as Bronze — wrong)
  ["Steel", "Steel"],
  ["Steel, gold, fish skin, wood", "Steel"],          // sabre → primary steel, not Bronze
  ["Cut steel with gold accents", "Steel"],
  ["Iron", "Iron"],
  ["Etching on iron plate", "Engraving"],             // the PROCESS (etching) wins over the plate metal
  ["Heliograph on pewter plate coated with bitumen", "Photograph"], // Niépce's first photo — not Bronze
  ["Daguerreotype", "Photograph"],
  ["ironwood", "Wood"],                                // \biron\b must NOT match ironwood
];

let pass=0, fail=0;
for(const [input, expected] of CASES){
  const a=libSimplify(input), b=clientSimplify(input);
  if(a!==expected){ fail++; console.error(`  ✗ lib("${input}") = ${a}, expected ${expected}`); }
  else pass++;
  if(a!==b){ fail++; console.error(`  ✗ DRIFT: lib("${input}")=${a} but client=${b}`); }
  else pass++;
}
// Both copies must also agree on every material the catalogue really uses.
{ const { readGlobal } = await import('../scripts/lib/static-module.mjs');
  for(const m of new Set(readGlobal('data/pool.js','ARTEFACTUM_POOL').map(p=>p.medium).filter(Boolean)))
    if(libSimplify(m)===clientSimplify(m)) pass++; else { fail++; console.error(`  ✗ DRIFT on catalogue material "${m}": lib=${libSimplify(m)} client=${clientSimplify(m)}`); } }
console.log(`\nmedium.test: ${pass} passed, ${fail} failed`);
if(fail) process.exit(1);
