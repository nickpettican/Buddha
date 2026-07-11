// Reverse of content-to-tsv.mjs: applies tools/i18n/i18n-tsv/<lang>.tsv back
// onto public/content/<lang>/**/*.json.
//
// Values are MERGED into the existing JSON files (falling back to the English
// file's structure when the target file does not exist yet), so non-string
// leaves — deed numbers, restricted flags, null citations — keep their types.
// A row whose key path does not exist in the base structure is an error: it
// means the TSV is stale relative to the English content.
//
// Usage: node tools/i18n/tsv-to-content.mjs [lang ...]   (default: es)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const contentRoot = resolve(here, '../../public/content');
const tsvDir = resolve(here, 'i18n-tsv');
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['es'];

const unescapeTsv = (v) => {
  let out = '';
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '\\' && i + 1 < v.length) {
      const n = v[++i];
      out += n === 't' ? '\t' : n === 'r' ? '\r' : n === 'n' ? '\n' : n;
    } else out += v[i];
  }
  return out;
};

// Set a string leaf, refusing to invent structure the base JSON lacks.
function setString(root, path, value, fileLabel) {
  const segments = path.split('.');
  let node = root;
  for (const seg of segments.slice(0, -1)) {
    node = node?.[/^\d+$/.test(seg) ? Number(seg) : seg];
    if (node === undefined) throw new Error(`${fileLabel}: no container at "${path}" — stale TSV? Re-run content-to-tsv first.`);
  }
  const last = segments.at(-1);
  const key = /^\d+$/.test(last) ? Number(last) : last;
  const existing = node[key];
  if (existing !== undefined && existing !== null && typeof existing !== 'string') {
    throw new Error(`${fileLabel}: "${path}" is a ${typeof existing} in the JSON; TSV rows must only target strings.`);
  }
  node[key] = value;
}

for (const lang of langs) {
  const raw = await readFile(join(tsvDir, `${lang}.tsv`), 'utf8');

  // Group rows by content file (first path segments up to the page name).
  const byFile = new Map();
  for (const line of raw.split('\n')) {
    if (!line) continue;
    const tab = line.indexOf('\t');
    const fullPath = tab === -1 ? line : line.slice(0, tab);
    const value = tab === -1 ? '' : unescapeTsv(line.slice(tab + 1));
    // File prefix is "<dir>/<page>" (two segments); the rest is the key path.
    const [dir, page, ...keyParts] = fullPath.split(/[./]/);
    const file = `${dir}/${page}`;
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push([keyParts.join('.'), value]);
  }

  for (const [file, rows] of byFile) {
    const target = join(contentRoot, lang, `${file}.json`);
    let base;
    try {
      base = JSON.parse(await readFile(target, 'utf8'));
    } catch {
      // First conversion for this file: clone structure from English.
      base = JSON.parse(await readFile(join(contentRoot, 'en', `${file}.json`), 'utf8'));
    }
    for (const [path, value] of rows) setString(base, path, value, `${lang}/${file}`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(base, null, 2) + '\n', 'utf8');
    console.log(`${lang}/${file}: ${rows.length} strings -> ${relative(process.cwd(), target)}`);
  }
}
