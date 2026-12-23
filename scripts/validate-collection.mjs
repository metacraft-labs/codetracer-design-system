// validate-collection.mjs — normalize a committed DTCG collection file the same
// way build-tokens produces it (keep $type/$value/$description and
// $extensions.modes, drop other $extensions, sort keys),
// then print { count, len, hash }. The Figma-side reflection computes the SAME
// three numbers with the SAME stable()/djb2() below; equal numbers ⇒ parity.
import { readFileSync } from 'node:fs';

// Keeps $extensions.modes (Light mode counts); drops any other $extensions.
export const strip = (o) => Array.isArray(o) ? o.map(strip)
  : (o && typeof o === 'object')
    ? Object.fromEntries(Object.entries(o)
        .map(([k, v]) => k === '$extensions' ? (v?.modes ? [k, { modes: v.modes }] : null) : [k, strip(v)])
        .filter(Boolean))
    : o;
export const stable = (o) => Array.isArray(o) ? '[' + o.map(stable).join(',') + ']'
  : (o && typeof o === 'object') ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}'
  : JSON.stringify(o);
export const djb2 = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; };
export const count = (o, n = 0) => (o && typeof o === 'object' && '$value' in o) ? n + 1
  : (o && typeof o === 'object') ? Object.values(o).reduce((a, v) => count(v, a), n) : n;

// The parity numbers for one committed collection file. Throws when the file
// is missing or is not JSON; scripts/collections.test.mjs relies on that.
export const summarize = (file) => {
  const norm = strip(JSON.parse(readFileSync(file, 'utf8')));
  const s = stable(norm);
  return { file, count: count(norm), len: s.length, hash: djb2(s) };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(summarize(process.argv[2])));
}
