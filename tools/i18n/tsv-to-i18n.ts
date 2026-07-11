// reverse of i18n-to-tsv.ts: reads tools/i18n-tsv/<locale>.tsv back into the nested
// object and rewrites src/i18n/<locale>.ts, prettier-formatted to match repo style.
//
// row order in the tsv is preserved as object key order, so an unmodified tsv
// round-trips to a byte-identical .ts file. reordering rows reorders the output.
//
// run from the client/ directory: npx vite-node tools/tsv-to-i18n.ts

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import prettier from "prettier";
import { LOCALES, flatten, guardKeyLoss, setByPath, unescapeTsv } from "./i18n-tsv-lib";

const here = dirname(fileURLToPath(import.meta.url));
const tsvDir = resolve(here, "i18n-tsv");
const i18nDir = resolve(here, "../src/i18n");

async function main() {
    // two-phase: build + guard every locale before writing any, so a stale tsv for one
    // locale aborts the whole run instead of half-rewriting the catalogues.
    const planned: { locale: string; root: Record<string, unknown>; targetPath: string }[] = [];
    for (const locale of LOCALES) {
        const tsvPath = resolve(tsvDir, `${locale}.tsv`);
        const raw = await readFile(tsvPath, "utf8");

        const root: Record<string, unknown> = {};
        for (const line of raw.split("\n")) {
            if (line === "") continue;
            const tab = line.indexOf("\t");
            // a row with no value (trailing tab missing) yields an empty string value
            const path = tab === -1 ? line : line.slice(0, tab);
            const value = tab === -1 ? "" : unescapeTsv(line.slice(tab + 1));
            setByPath(root as never, path, value);
        }

        const targetPath = resolve(i18nDir, `${locale}.ts`);
        // guard: rebuilding .ts from a stale .tsv would silently delete keys. compare the
        // tsv key set against the .ts currently on disk and abort if it would gut it.
        const nextKeys = new Set(flatten(root as never).map(([k]) => k));
        let currentKeys = new Set<string>();
        try {
            const mod = await import(`../src/i18n/${locale}.ts`);
            currentKeys = new Set(flatten(mod.default).map(([k]) => k));
        } catch {
            // no existing catalogue (first conversion) — nothing to lose, skip the guard
        }
        guardKeyLoss(`tsv -> ${locale}.ts`, currentKeys, nextKeys);

        planned.push({ locale, root, targetPath });
    }

    for (const { locale, root, targetPath } of planned) {
        // emit compact JSON and let prettier own the layout: it collapses short objects
        // and expands long ones per .prettierrc (printWidth 100). this is deterministic
        // and idempotent, so once converted the file is stable under `npm run qc`. note
        // that the first conversion of a hand-written catalogue reformats object wrapping
        // (a one-off cosmetic diff); the content is preserved exactly.
        const body = `// src/i18n/${locale}.ts\nexport default ${JSON.stringify(root)};\n`;
        const config = await prettier.resolveConfig(targetPath);
        const formatted = await prettier.format(body, { ...config, parser: "typescript" });
        await writeFile(targetPath, formatted, "utf8");
        console.log(`${locale}: ${Object.keys(root).length} top-level keys -> ${targetPath}`);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
