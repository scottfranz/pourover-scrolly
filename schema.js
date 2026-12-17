// schema.js — everything about the shape of the spreadsheet lives here,
// so the sheet can evolve without touching build logic.

// Sheet header -> field name. Columns not listed here cause a build error
// (schema drift) is reported as a warning and the column is ignored, unless it's in IGNORED_COLUMNS.
export const COLUMNS = {
  'Bag ID': 'bag_id', // optional; recommended — see README notes in chat
  'My Rating': 'rating',
  'Roast Date': 'roast_date',
  'Opened Bag Date': 'opened_date',
  'Roaster': 'roaster',
  'Name': 'name',
  'Country': 'country',
  'Region': 'region',
  'Producer': 'producer',
  'Farm/Washing Station': 'farm',
  'Harvest Date': 'harvest',
  'Variety': 'variety',
  'Altitude (masl)': 'altitude_m',
  'Process': 'process',
  'clean/funk': 'funk',
  'Roast Level': 'roast_level',
  'development': 'development',
  'Roaster Notes': 'roaster_notes',
  'My Notes': 'my_notes',
  'Weight (grams)': 'weight_g',
  'Price I Paid': 'price_usd',
  // Added to the sheet in Nov 2026; optional so older exports still build.
  'Rest Days': 'rest_days_planned', // Scott's planned rest; actual rest is computed from the dates
  'Frozen': 'frozen_date',
  'Thawed': 'thawed_date',
};

export const OPTIONAL_COLUMNS = ['Bag ID', 'Rest Days', 'Frozen', 'Thawed'];
export const REQUIRED_COLUMNS = Object.keys(COLUMNS).filter(c => !OPTIONAL_COLUMNS.includes(c));

// Spreadsheet-computed columns we recompute ourselves.
export const IGNORED_COLUMNS = ['Price per cup (~250ml)'];

// Dose for a ~250 ml cup. Your sheet's price-per-cup column implies 15 g.
export const DOSE_G = 15;

// Earliest plausible date in the log; anything before is a typo.
export const MIN_DATE = '2020-01-01';

export const RANGES = {
  rating: [0, 10],
  funk: [1, 10],
  development: [1, 10],
  altitude_m: [500, 3000], // outside -> warning, not error
  weight_g: [20, 2000], // sample bags can be ~40 g,
  rest_days_warn: 90,
};

// Roast level: lowercase/whitespace-normalized key -> canonical label.
// Decision to confirm: "Light Medium" and "Medium Light" are treated as the same level.
export const ROAST_LEVELS = {
  'light': 'Light',
  'light medium': 'Medium-Light',
  'medium light': 'Medium-Light',
  'medium': 'Medium',
  'medium dark': 'Medium-Dark',
  'dark': 'Dark',
};
export const ROAST_ORDER = ['Light', 'Medium-Light', 'Medium', 'Medium-Dark', 'Dark'];

// Process: keep the raw label, but assign a coarse group for charts.
// Order matters — first match wins, so experimental markers beat base process.
const EXPERIMENTAL = /experimental|anaerobic|carbonic|thermal|ferment|coferment|co-ferment|leachate|tropical|infused|yeast|koji/i;
export function processGroup(raw) {
  if (!raw) return null;
  if (EXPERIMENTAL.test(raw)) return 'Experimental';
  if (/honey|pulped natural/i.test(raw)) return 'Honey';
  if (/natural|dry/i.test(raw)) return 'Natural';
  if (/washed|wet/i.test(raw)) return 'Washed';
  return undefined; // unrecognized -> warning
}
export const PROCESS_GROUPS = ['Washed', 'Natural', 'Honey', 'Experimental'];

// Home roasts: roaster values beginning with "Me" ("Me - Roastmasters"), plus green-coffee suppliers
// logged without the "Me - " prefix (Scott: Sweet Maria's bags are home roasts).
export const HOME_ROAST = /^me\b|^sweet maria'?s\b/i;

// Variety spellings drift between roasters; map them to one name. Keys are lowercase.
export const VARIETY_ALIASES = {
  'ethiopian landrace': 'Ethiopian Landraces',
  'sl-28': 'SL28',
  'sl-34': 'SL34',
  'ruiru11': 'Ruiru 11',
  'heirloom landraces': 'Ethiopian Landraces', // Scott: same thing
  'and other heirloom varieties': 'Ethiopian Landraces',
  'walega': 'Walega (74158)', // Scott: same selection
  '74158': 'Walega (74158)',
  'geisha': 'Gesha', // same variety, two spellings
  'typica mejorado': 'Mejorado', // Scott: same variety
};
// Values that say "several/unknown" rather than naming a variety. Kept in variety_raw, left out of variety stats.
export const NOT_A_VARIETY = /^(various|blend|field blend|typica varietals)$/i;
export function canonicalVariety(v) {
  if (NOT_A_VARIETY.test(v)) return null;
  return VARIETY_ALIASES[v.toLowerCase()] ?? v;
}
export const MULTI_VARIETY = 'Multiple varieties';

// Chart groups for variety stats. A bag whose varieties all fall in one group counts as that group.
// `mixesOnly`: single named varieties keep their own name (e.g. Walega (74158) stays its own row);
// only lots that list several of them together become the group. Other multi-variety bags → MULTI_VARIETY.
export const VARIETY_GROUPS = {
  'Kenyan Landraces': { members: ['SL28', 'SL34', 'Ruiru 11', 'Batian'] },
  // Scott: Ethiopian lots that list several named selections are Ethiopian landraces.
  'Ethiopian Landraces': { members: ['Ethiopian Landraces', '74110', '74112', '74165', 'Walega (74158)', 'Mikicho', 'Kurume', 'Wolisho', 'Dega'], mixesOnly: true },
};
export function varietyGroup(varieties) {
  if (!varieties.length) return null;
  const groupOf = v => Object.keys(VARIETY_GROUPS).find(g => VARIETY_GROUPS[g].members.includes(v));
  if (varieties.length === 1) {
    const g = groupOf(varieties[0]);
    return g && !VARIETY_GROUPS[g].mixesOnly ? g : varieties[0];
  }
  const unique = [...new Set(varieties.map(v => groupOf(v) ?? v))];
  return unique.length === 1 ? unique[0] : MULTI_VARIETY;
}
