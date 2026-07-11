// flattens each i18n catalogue (src/i18n/<locale>.ts) into a tab-separated file
// of "keyPath<TAB>value" rows, written to tools/i18n-tsv/<locale>.tsv.
//
// purpose: sort the value column to find duplicate copy (so redundant keys can be
// collapsed to one shared key), and to hand a flat file to translators.
//
// every leaf is emitted, including non-translatable ones like icon names
// ("mdi-check"), so the file round-trips losslessly via tsv-to-i18n.ts.
//
// run from the client/ directory: npx vite-node tools/i18n-to-tsv.ts

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { LOCALES, flatten, escapeTsv, guardKeyLoss } from "./i18n-tsv-lib";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "i18n-tsv");

async function main() {
    await mkdir(outDir, { recursive: true });
    // two-phase: flatten + guard every locale before writing any tsv.
    const planned: { locale: string; tsv: string; rows: number; outPath: string }[] = [];
    for (const locale of LOCALES) {
        const mod = await import(`../src/i18n/${locale}.ts`);
        const rows = flatten(mod.default);
        const tsv = rows.map(([path, value]) => `${path}\t${escapeTsv(value)}`).join("\n") + "\n";
        const outPath = resolve(outDir, `${locale}.tsv`);

        // guard: overwriting the tsv discards any rows it holds that the .ts does not
        // (e.g. keys you appended to the tsv but never ran `i18n:from-tsv` to apply).
        const nextKeys = new Set(rows.map(([k]) => k));
        let currentKeys = new Set<string>();
        try {
            const existing = await readFile(outPath, "utf8");
            currentKeys = new Set(
                existing
                    .split("\n")
                    .filter(Boolean)
                    .map((line) => {
                        const tab = line.indexOf("\t");
                        return tab === -1 ? line : line.slice(0, tab);
                    })
            );
        } catch {
            // no existing tsv yet — nothing to lose, skip the guard
        }
        guardKeyLoss(`${locale}.ts -> tsv`, currentKeys, nextKeys);

        planned.push({ locale, tsv, rows: rows.length, outPath });
    }

    for (const { locale, tsv, rows, outPath } of planned) {
        await writeFile(outPath, tsv, "utf8");
        console.log(`${locale}: ${rows} rows -> ${outPath}`);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
