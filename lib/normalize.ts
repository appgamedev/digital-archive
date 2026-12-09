/**
 * Search normalisation for Tigrinya (Ge'ez/Ethiopic script), Latin
 * transliteration and English.
 *
 * Ethiopic: Tigrinya writers often use homophonous letter families
 * interchangeably (ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, ጸ/ፀ), and many keyboards make it easy to
 * type ቅ for ቕ or ክ for ኽ. We fold each family onto one base so a search for
 * "ፍቅሪ" also finds "ፍቕሪ". Display text is never altered — only search keys.
 *
 * Latin: transliteration schemes vary widely (Fiqri / Fikri / Fiqri, Nafqot /
 * Nafkot, Tsehaytu / Tsehaitu). We lowercase, strip diacritics and
 * apostrophes, and fold common spelling alternations.
 */

// Each Ethiopic syllable family occupies a block of 8 code points.
const FAMILY_FOLD: Array<[number, number]> = [
  [0x1210, 0x1200], // ሐ → ሀ
  [0x1280, 0x1200], // ኀ → ሀ
  [0x1220, 0x1230], // ሠ → ሰ
  [0x12d0, 0x12a0], // ዐ → አ
  [0x1340, 0x1338], // ፀ → ጸ
  [0x1250, 0x1240], // ቐ → ቀ  (Tigrinya ቕ often typed as ቅ)
  [0x12b8, 0x12a8], // ኸ → ከ  (ኽ often typed as ክ)
];

export function foldEthiopic(input: string): string {
  let out = "";
  for (const ch of input) {
    const cp = ch.codePointAt(0)!;
    let mapped = cp;
    for (const [from, to] of FAMILY_FOLD) {
      if (cp >= from && cp < from + 8) {
        mapped = to + (cp - from);
        break;
      }
    }
    out += String.fromCodePoint(mapped);
  }
  return out;
}

export function foldLatin(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // diacritics: ä → a, ḥ → h
    .replace(/[`'’ʼʻʿʾ]/g, "") // glottal/ayin marks
    .replace(/kh/g, "k")
    .replace(/q/g, "k")
    .replace(/ts/g, "s")
    .replace(/ai/g, "ay")
    .replace(/(.)\1+/g, "$1"); // collapse geminates: Abbay → Abay
}

const ETHIOPIC = /[ሀ-᎟ⶀ-⷟꬀-꬯]/;

export function hasEthiopic(s: string): boolean {
  return ETHIOPIC.test(s);
}

/** Normalise any text into a comparable search key. */
export function searchKey(input: string | null | undefined): string {
  if (!input) return "";
  const cleaned = input.replace(/[፡።፣፤፥፦፧፨]/g, " ").replace(/\s+/g, " ").trim();
  return foldLatin(foldEthiopic(cleaned));
}

/** True if every term in the query appears somewhere in the haystack fields. */
export function matches(query: string, fields: Array<string | null | undefined>): boolean {
  const q = searchKey(query);
  if (!q) return true;
  const hay = fields.map(searchKey).join(" | ");
  return q.split(" ").every((term) => hay.includes(term));
}

/** Simple relevance score: exact > prefix > contains. */
export function score(query: string, field: string | null | undefined): number {
  const q = searchKey(query);
  const f = searchKey(field);
  if (!q || !f) return 0;
  if (f === q) return 100;
  if (f.startsWith(q)) return 60;
  if (f.split(" ").some((w) => w.startsWith(q))) return 40;
  if (f.includes(q)) return 20;
  return 0;
}
