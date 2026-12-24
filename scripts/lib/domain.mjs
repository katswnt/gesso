// Single source of truth for medium classification (domain rule: "medium" = the art-making material or
// process, NOT the support). Imported by pipeline scripts; the client keeps a mirror in index.html that
// tests/medium.test.mjs asserts stays in sync. Keep this and the client copy identical.

// Normalize a Wikidata artist label so the same person doesn't appear under multiple spellings.
// Conservative: strips appended CJK/Japanese characters (and the space before them) and tidies
// whitespace — e.g. "Katsushika Hokusai 葛飾北斎" → "Katsushika Hokusai". Leaves Latin diacritics
// (ō/é/ʿ) intact and never merges genuinely different names (no hyphen/case guessing).
const CJK_RE = /[぀-ヿ㐀-䶿一-鿿豈-﫿　]/;
// Same-person variants that differ only by diacritics, trivial spacing/punctuation, an appended
// "(alt name)", or an English-vs-translit form \u2014 collapsed to the canonical (most-complete, correctly-
// accented) spelling so one painter never appears under two names. ONLY genuine same-person dupes belong
// here; attribution qualifiers ("Studio of X", "Imitator of X", "Formerly attributed to X") and the
// anonymous "<culture> artist"/"<name> Painter" conventions are deliberately LEFT distinct. Keyed on the
// post-CJK-strip Latin form.
export const ARTIST_MERGE = {
  "Auguste Renoir":"Pierre-Auguste Renoir",
  "Edouard Manet":"\u00c9douard Manet",
  "Paul Cezanne":"Paul C\u00e9zanne",
  "Edouard Vuillard":"\u00c9douard Vuillard","Edouard Jean Vuillard":"\u00c9douard Vuillard",
  "Michelangelo Buonarroti":"Michelangelo",
  "Joaqu\u00edn Sorolla y Bastida":"Joaqu\u00edn Sorolla",
  "Bada Shanren (Zhu Da)":"Bada Shanren",
  "Honami K\u014detsu":"Hon'ami K\u014detsu",
  "Willard Metcalf":"Willard Leroy Metcalf",
  "Jean Fr\u00e9d\u00e9ric Bazille":"Fr\u00e9d\u00e9ric Bazille",
  "Jean-Baptiste-Camille Corot":"Jean-Baptiste Camille Corot",
  "Jean Sim\u00e9on Chardin":"Jean-Baptiste-Sim\u00e9on Chardin",
  "Joseph Mallord William Turner":"J. M. W. Turner",
  "Rembrandt van Rijn":"Rembrandt",
  "Habiballah Savaji":"Habiballah of Sava",
  "Mir Mossavvir":"Mir Musavvir",
};

export function normalizeArtist(name){
  let s = String(name||"")
    .replace(/[\u3000\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g, "")  // strip ALL CJK (trailing names AND "(attrib)" marks)
    .replace(/\(\s*\)/g, "");                       // drop empty parens left behind, e.g. "Wu Daozi (X)" -> "Wu Daozi"
  s = s.replace(/\s+/g, " ").trim();
  return ARTIST_MERGE[s] || s;
}

// --- style + copyright cleaners (shared by promote-shortlist.mjs and check-pool.mjs, single source of truth) ---
export const STYLE_MERGE = {
  "Sumerian art":"Sumerian","Sumer":"Sumerian",
  "Hudson River school":"Hudson River School","Neoclassical":"Neoclassicism","Safavid Iran":"Safavid",
  "Naïve":"Naïve art","Edo people":"Edo peoples","Benin (Edo) art":"Edo peoples","Pre-Raphaelite Brotherhood":"Pre-Raphaelite",
  // adjective / variant forms of movements that already exist in MOVEMENTS — collapse, don't add anew
  "Impressionist":"Impressionism","Realist":"Realism","Romantic":"Romanticism","Post-Impressionist":"Post-Impressionism",
  "Neo-Impressionism":"Post-Impressionism","Symbolist":"Symbolism","Neoclassic":"Neoclassicism",
  "Spanish Baroque":"Baroque","Italian Baroque painting":"Italian Baroque","Caravaggism":"Italian Baroque",
  "Venetian Renaissance":"Venetian school","Spanish Renaissance":"Renaissance","Florentine Renaissance":"Italian Renaissance",
  "Renaissance humanism":"Italian Renaissance","Sienese School":"Sienese school","Umbrian school":"Italian Renaissance",
  "Bolognese school":"Italian Baroque","Modernist":"American modernism","Modern art":"American modernism",
  "Arts and Crafts":"Arts and Crafts (movement)","Gothic Revival":"Gothic art","Kano school":"Kanō school",
  "Meiji":"Meiji era","Northern Song dynasty":"Song dynasty","Yuan dynasty literati painting":"Literati painting",
  "Qing court painting":"Chinese court painting","Shan shui":"Literati painting","Etruscan art":"Etruscan",
  "Classical Greek":"Greek Classical","Ancient Egyptian art":"Ancient Egypt","Yoruba art":"Yoruba",
  "Bambara":"Bamana","Akan people":"Akan (Asante)","Ancient Rome":"Roman","Roman Republic":"Roman",
  "Mexica":"Aztec (Mexica)","Mexica (Aztec)":"Aztec (Mexica)",
  // batch 2
  "Graeco-Roman":"Greece / Rome","Sienese school":"Italian Renaissance","Pre-Romanticism":"Pre-romanticism",
  "Mughal India":"Mughal painting","Kathmandu Valley":"Nepal, Kathmandu Valley","Byzantium":"Byzantine",
  "Joseon":"Korea, Joseon dynasty","Second Empire":"Empire style","École de Paris":"Modernism",
  "Modern sculpture":"Modernism","Sino-Tibetan":"Tibet","Tibetan":"Tibet","Indian Buddhist art":"India",
  "Northern Low Countries":"Dutch Golden Age","Empire of Ethiopia":"Ethiopian art","Edo State":"Edo peoples",
  "Flanders":"Flemish Baroque","Republic of Venice":"Venetian school","Kei school":"Kamakura period",
  "Sanjō school":"Heian period","Israelite":"Canaanite",
  // batch 3: descriptive composites → primary movement; granular regions → broad culture
  "Danish Symbolism / Interior painting":"Danish Symbolism","Abstract / Bauhaus":"Bauhaus",
  "Skagen Painters / Naturalism":"Naturalism","Academic / Neoclassicism":"Academic art",
  "Symbolism / Classical Revival":"Symbolism","Southwestern India":"India","Northeast India":"India",
  "Vili people":"Kongo","Loango coast":"Kongo","Upper Lomami Province":"Luba",
  "Segou area":"Bamana","Bougouni area":"Bamana","Twifo-Hemang region":"Akan (Asante)",
  "Bonwire":"Akan (Asante)","Grassfields region":"Bamileke people","Sarmato-Gothic":"Visigothic",
  "Bangladesh or India (Bengal)":"India","Vietnam or Southern Cambodia":"Vietnam","Vietnam (Champa)":"Vietnam",
  "Central or northeastern Thailand":"Thailand","Uzbek and Mughal":"Mughal painting","Native American":"Native North America",
  // batch 4: a bare place-string used as a vase-painting "style" → the broad culture it belongs to
  "East Greek, Clazomenian":"Ancient Greece",
};
// style strings that are really a nationality / country / region, not a movement-or-culture → dropped.
export const BAD_STYLE = /^(americans?|koreans?|chinese|austrian|turkey|ethiopia|colombia|arab world|africa(,.*)?|democratic republic.*|sierra leone|holy roman empire|netherlandish|contemporary art|french|italians?|indian|persian|iranian|turkish|japanese|nepalese|syrian|colombian|peruvian|thai|buddhists|muslims|middle easterners|southeast asians|brass|polychrome|monochrome \(asia\)|kingdom of prussia|kingdom of portugal|czech republic|wales|free imperial city of strasbourg)$/i;
// Order- and case-independent signature of a style label (diacritics stripped, split on space/slash/comma/
// hyphen, sorted) — two labels with the same signature are the same vocabulary item written differently
// ("Academic realism"≡"Academic Realism", "Archaic Greek"≡"Greek Archaic"). Used to fold a new label onto
// an existing canonical one and to gate near-dups. Deliberately does NOT strip generic descriptors, so
// "Ming dynasty" and "Ming dynasty painting" get DIFFERENT signatures (that near-dup class is a judgement
// call surfaced as a warning, not silently merged).
export const styleSignature = s => String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"")
  .toLowerCase().split(/[\s/,-]+/).filter(Boolean).sort().join(" ");
// Build a signature→canonical-label map from an iterable of authoritative labels (the MOVEMENTS keys).
// First spelling wins. Pass the result to canonicalizeStyle so entry paths fold to the curated casing.
export const buildStyleCanon = labels => { const m=new Map(); for(const k of labels){ const sig=styleSignature(k); if(!m.has(sig)) m.set(sig,k); } return m; };
// canonical style; returns "" when the label is really a place (so movement just isn't quizzed).
// canonMap (optional, from buildStyleCanon): folds case/word-order variants onto the curated MOVEMENTS
// spelling so a harvest can't fork "Academic realism" from "Academic Realism".
export function canonicalizeStyle(style, canonMap){
  let s = String(style||"").trim(); if(!s) return "";
  s = STYLE_MERGE[s] || s;
  if(BAD_STYLE.test(s)) return "";
  if(/^[a-z]/.test(s)) s = s.charAt(0).toUpperCase()+s.slice(1); // sentence-case lowercase movement labels
  if(canonMap){ const hit = canonMap.get(styleSignature(s)); if(hit) return hit; } // fold onto the curated spelling
  return s;
}
// living / died-after-1955 creators that must never enter the pool (museum-API works the SPARQL audit skips).
export const IC_ARTISTS = /Georgia O.?Keeffe|Marcel Breuer|Berndt Friberg|Walter Gropius|Lyonel Feininger|Edward Steichen|Edward Weston|Ravinder Reddy|Pablo Picasso|Salvador Dal[ií]|Andy Warhol|Roy Lichtenstein|Jackson Pollock|Ren[ée] Magritte|Frida Kahlo|Mark Rothko|Edward Hopper|Diego Rivera/i;
export const isInCopyright = artist => IC_ARTISTS.test(String(artist||""));

// Player-facing medium → coarse family (used for "same family" partial credit + distractor selection).
export const MED_FAMILY = {
  // split out of the old catch-all "paint": paintings, drawings, and prints are no longer mutual 50%-givers
  "Oil paint":"paint","Tempera":"paint","Encaustic":"paint","Fresco":"paint","Watercolor":"paint","Ink":"paint",
  "Drawing":"draw",
  "Woodblock print":"print","Engraving":"print","Lithograph":"print",
  "Bronze":"sculpt","Copper":"sculpt","Marble":"sculpt","Stone":"sculpt","Plaster":"sculpt","Wood":"sculpt","Ivory":"sculpt","Bone":"sculpt","Jade":"sculpt",
  "Ceramic":"craft","Glass":"craft","Shell":"craft","Textile":"craft","Gold":"craft","Silver":"craft","Lacquer":"craft","Photograph":"craft","Mixed media":"craft"
};

// Collapse a verbose catalogue medium string into one guessable bucket. ORDER MATTERS: a paint/print/
// photograph signal must win over a support material (panel/paper/copper) that appears later in the
// string — that's why those supports are tested last.
export function simplifyMedium(s){
  const raw = String(s||"").trim();
  if(!raw || raw==="—")return "";
  const tidyFallback = value => {
    const cleaned = value.replace(/\s+/g, " ").trim();
    const firstToken = cleaned.split(/\s*(?:[,;]|\band\b|\bon\b)\s*/)[0].trim();
    const shortToken = firstToken.length > 28 ? firstToken.split(/\s+/)[0].trim() : firstToken;
    const fallback = (cleaned.length > 28 || /[,;]|\band\b|\bon\b/.test(cleaned)) && shortToken ? shortToken : cleaned;
    return fallback ? fallback.charAt(0).toUpperCase() + fallback.slice(1) : "";
  };
  // Bucket a single material phrase → canonical medium (or "" if nothing matches). Same rule order as before.
  const bucketOf=chunk=>{const t=" "+String(chunk).toLowerCase()+" ";
    if(/\boil\b/.test(t))return "Oil paint"; if(/encaustic/.test(t))return "Encaustic"; if(/tempera|distemper/.test(t))return "Tempera"; if(/fresco|wall[- ]painting|\bmural\b|painting on plaster/.test(t))return "Fresco";
    if(/water-?colou?r|gouache|body-?colou?r/.test(t))return "Watercolor";
    if(/photograph|photogravure|nitrate negative|gelatin|albumen|daguerreotype|collotype|platinum print|palladium print|carbon print|collodion|heliograph|calotype|tintype|ambrotype|cyanotype|autochrome|ferrotype|salt print/.test(t))return "Photograph"; // BEFORE the generic print rule (a "gelatin silver print" is a photo, not a woodblock); incl. early processes (heliograph=Niépce's first photo, on a pewter plate)
    if(/lithograph/.test(t))return "Lithograph";
    if(/engrav|\betch|drypoint|aquatint|mezzotint|intaglio/.test(t))return "Engraving";
    if(/woodcut|woodblock|\bwallpaper\b|screenprint|silkscreen|offset print|offset printing|printed matter|\bprint\b/.test(t))return "Woodblock print";
    if(/\bink\b/.test(t))return "Ink"; if(/chalk|charcoal|graphite|pencil|pastel|crayon|cont[eé]|drawing|tracing|cartoon/.test(t))return "Drawing";
    if(/marble/.test(t))return "Marble"; if(/jade|nephrite/.test(t))return "Jade";
    if(/terracotta|stone-?\s?paste|porcelain|stoneware|earthenware|eartheneware|faience|fritware|pottery|ceramic|celadon ware|\bclay\b/.test(t))return "Ceramic";
    if(/lacquer|maki-e/.test(t))return "Lacquer"; if((/\bivory\b/.test(t) && !/ivory\s*black|paper/.test(t)) || /\btusk\b/.test(t))return "Ivory"; if(/\bbone\b|whalebone/.test(t))return "Bone"; if(/glass|enamel|cloisonn/.test(t))return "Glass";
    if(/vermeil/.test(t))return "Silver"; // vermeil = gilt silver → base material is silver
    if(/\bgold\b|electrum/.test(t))return "Gold"; if(/silver/.test(t))return "Silver"; // solid gold/silver only — surface gilding handled after base metals
    if(/\bcopper\b/.test(t))return "Copper";
    if(/bronze|brass/.test(t))return "Bronze"; // brass (copper-zinc) reads as bronze-family; guessable
    if(/\bsteel\b/.test(t))return "Steel"; if(/\biron\b/.test(t))return "Iron"; // ferrous — NOT bronze (swords, ironwork, etching plates)
    if(/pewter|\btin\b|\blead\b(?!-| glaze)|nickel|\bmetal\b/.test(t))return "Metal"; // rare soft/unspecified base metals
    if(/gilt|gild/.test(t))return "Gold"; // gilded object with no structural metal named (e.g. giltwood, gesso+gilding)
    if(/silk|muka|harakeke|\btwine\b|cotton|\bwool\b|linen|textile|tapestry|embroider|velvet|cloth|canvas|flax|raffia|fiber|fibre|carpet|thread|hessian/.test(t))return "Textile";
    if(/plaster|stucco/.test(t))return "Plaster"; // cast or modeled, not cut from stone
    if(/limestone|sandstone|granite|alabaster|steatite|soapstone|basalt|quartzite|greywacke|graywacke|granodiorite|diorite|gabbro|travertine|schist|serpentin(?:e|ite)|porphyry|gneiss|dolomite|calcite|gypsum|chlorite|argillite|malachite|fluorite|carnelian|lapis lazuli|chalcedony|quartz|chert|flint|jasper|greenstone|pounamu|andesite|dacite|feldspathoid|rock crystal|pietra serena|diamond|magnesite|\btuff\b|\bstone\b/.test(t))return "Stone";
    if(/lacquer|wood|panel|\boak\b|\bpine\b|walnut|bamboo|sugi|sycamore|sycomore|olive.?pit|fruit.?stone|nutshell|coquilla|\bnut\b|coconut|living tree|cassia|fistula|teak|ebony|mahogany|rosewood|boxwood|sandalwood|ironwood|hardwood|linden|\bcedar\b|cypress|\bbirch\b|\bbeech\b|chestnut|dalbergia|shorea/.test(t))return "Wood";
    if(/\bshell\b|abalone|mother-of-pearl/.test(t))return "Shell";
    if(/\bpaper\b|parchment|cardboard/.test(t))return "Ink";
    return ""; };
  const t = " " + raw.toLowerCase() + " ";
  // technique-only strings name a process, not a material — drop them (e.g. "Carving").
  if(/^\s*(carv(ing|ed)|cast(ing)?|moulded|molded|modell?ed|incised|engraved|sculpted|relief|repouss[ée]|technique)\s*$/.test(t.trim()))return "";
  if(/mixed[- ]media|multimedia|assemblage|mixed technique/.test(t))return "Mixed media"; // a valid, guessable answer
  // Bucket by the PRIMARY (first-named) material so composite works stay GUESSABLE by their dominant material:
  // "Silver, gold, and enamel" → Silver; "Hammered brass inlaid with gold" → Bronze; "Oil on canvas" → Oil paint.
  const primary = bucketOf(raw.split(/\s*(?:[,;]|\band\b|\bon\b|\bwith\b|\binlaid\b)\s*/i)[0]) || bucketOf(raw);
  return primary || tidyFallback(raw);
}

// A museum often puts a place or a people where the maker's name goes ("Iran", "Nasca", "Egypt, probably Akhmin",
// "Bursa, Republic of Türkiye"), or glues them to a name ("Albrecht Dürer, German, 1471–1528"). The game would then ask
// players for an artist and score a country. True when any part of the text is a country, a
// people or a culture. "Nasca artist" and "Artist unknown (Moche)" are fine: the game already treats those as anonymous.
const COUNTRIES = (() => {
  const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  const out = new Set(["turkey", "türkiye", "persia", "burma", "tibet", "central asia", "mediterranean"]);
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const n = names.of(String.fromCharCode(a, b)); if (n) out.add(n.toLowerCase()); }
  return out;
})();
const PEOPLES = new Set("american,french,italian,dutch,german,spanish,british,english,flemish,netherlandish,belgian,austrian,russian,japanese,chinese,korean,indian,mexican,greek,roman,egyptian,persian,iranian,turkish,ottoman,swiss,swedish,norwegian,danish,polish,scottish,irish,canadian,venetian,florentine,byzantine,islamic,coptic,syrian,peruvian,african,nasca,nazca,wari,inca,maya,moche,chimú,chimu,paracas,ethiopian,ethiopian orthodox".split(","));
export const artistIsPlaceOrPeople = (artist, cultures = new Set()) => !/\bartist$|\bunknown\b/i.test(artist || "") && String(artist || "").toLowerCase()
  .split(/[,;()-]|\bor\b|\band\b/)
  .map(x => x.trim().replace(/^((probably|possibly|perhaps|late|early|eastern|western|northern|southern|republic of|kingdom of)\s+)+/, ""))
  .some(x => x && (COUNTRIES.has(x) || PEOPLES.has(x) || cultures.has(x)));
