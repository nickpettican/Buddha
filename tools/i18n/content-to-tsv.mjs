// Flattens the site's content JSON (public/content/<lang>/**/*.json) into one
// TSV per language at tools/i18n/i18n-tsv/<lang>.tsv, for translators.
//
// Row format: <mode/page.keyPath><TAB><value>, matching the escape and
// key-path conventions of i18n-tsv-lib.ts. Only STRING leaves are emitted —
// numbers, booleans and nulls (deed numbers, restricted flags, empty
// citations) stay in the JSON and are never round-tripped, so their types
// survive. Apply edits back with tsv-to-content.mjs.
//
// Usage: node tools/i18n/content-to-tsv.mjs [lang ...]   (default: en es)

import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const contentRoot = resolve(here, '../../public/content');
const outDir = resolve(here, 'i18n-tsv');
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'es'];

const escapeTsv = (v) =>
  v.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\r/g, '\\r').replace(/\n/g, '\\n');

// Emit [keyPath, value] for every string leaf only.
function flattenStrings(node, prefix = '') {
  const rows = [];
  if (Array.isArray(node)) {
    node.forEach((item, i) => rows.push(...flattenStrings(item, prefix ? `${prefix}.${i}` : `${i}`)));
  } else if (node !== null && typeof node === 'object') {
    for (const [key, child] of Object.entries(node)) {
      rows.push(...flattenStrings(child, prefix ? `${prefix}.${key}` : key));
    }
  } else if (typeof node === 'string') {
    rows.push([prefix, node]);
  }
  return rows;
}

async function* jsonFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* jsonFiles(full);
    else if (entry.name.endsWith('.json')) yield full;
  }
}

for (const lang of langs) {
  const root = join(contentRoot, lang);
  const lines = [];
  let files = 0;
  try {
    for await (const file of jsonFiles(root)) {
      const rel = relative(root, file).replace(/\.json$/, '');
      const data = JSON.parse(await readFile(file, 'utf8'));
      for (const [path, value] of flattenStrings(data)) {
        lines.push(`${rel}.${path}\t${escapeTsv(value)}`);
      }
      files++;
    }
  } catch (e) {
    if (e.code === 'ENOENT') { console.log(`${lang}: no content directory, skipped`); continue; }
    throw e;
  }
  await mkdir(outDir, { recursive: true });
  const out = join(outDir, `${lang}.tsv`);
  await writeFile(out, lines.join('\n') + '\n', 'utf8');
  console.log(`${lang}: ${lines.length} rows from ${files} files -> ${relative(process.cwd(), out)}`);
}
