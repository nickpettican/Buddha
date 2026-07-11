// shared helpers for the i18n <-> tsv round-trip scripts.
// the i18n catalogues are nested objects and arrays of objects, so paths use
// dot segments with numeric indices for arrays, e.g. "quotes.dana.0.text".

// the locales we round-trip; mirrors the messages map in src/i18n/index.ts.
export const LOCALES = ["en", "es", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

// escape a value so it survives one tab-separated line.
export function escapeTsv(value: string): string {
    return value
        .replace(/\\/g, "\\\\")
        .replace(/\t/g, "\\t")
        .replace(/\r/g, "\\r")
        .replace(/\n/g, "\\n");
}

// inverse of escapeTsv; processes escapes left-to-right so "\\t" stays a literal backslash-t.
export function unescapeTsv(value: string): string {
    let out = "";
    for (let i = 0; i < value.length; i++) {
        if (value[i] === "\\" && i + 1 < value.length) {
            const next = value[++i];
            out += next === "t" ? "\t" : next === "r" ? "\r" : next === "n" ? "\n" : next;
        } else {
            out += value[i];
        }
    }
    return out;
}

// walk a nested object/array, emitting [keyPath, value] for every leaf.
export function flatten(node: Json, prefix = ""): [string, string][] {
    const rows: [string, string][] = [];
    if (Array.isArray(node)) {
        node.forEach((item, i) => {
            rows.push(...flatten(item, prefix ? `${prefix}.${i}` : `${i}`));
        });
    } else if (node !== null && typeof node === "object") {
        for (const [key, child] of Object.entries(node)) {
            rows.push(...flatten(child, prefix ? `${prefix}.${key}` : key));
        }
    } else {
        // leaf: string, number or boolean
        rows.push([prefix, String(node)]);
    }
    return rows;
}

// safety guard for the round-trip: both scripts overwrite a file (.ts or .tsv) from
// the other side, so a stale/short input silently destroys keys. before overwriting,
// the caller compares the key set it is about to write against the key set already on
// disk; if the write would DELETE more than `threshold` keys it is almost certainly a
// stale input (e.g. rebuilding .ts from a tsv that was never resynced). abort loudly,
// printing the delta, unless I18N_FORCE=1 is set for a genuinely large intentional cut.
export function guardKeyLoss(
    label: string,
    currentKeys: Set<string>,
    nextKeys: Set<string>,
    threshold = 50
): void {
    const removed = [...currentKeys].filter((k) => !nextKeys.has(k));
    const added = [...nextKeys].filter((k) => !currentKeys.has(k));
    console.log(`${label}: +${added.length} / -${removed.length} keys`);
    if (removed.length > threshold && process.env.I18N_FORCE !== "1") {
        throw new Error(
            `refusing ${label}: it would delete ${removed.length} keys (threshold ${threshold}).\n` +
                `this usually means a stale input — run the opposite direction first to resync, ` +
                `or set I18N_FORCE=1 to proceed deliberately.\n` +
                `sample of keys that would be lost: ${removed.slice(0, 8).join(", ")}`
        );
    }
}

// numeric segments are array indices, everything else is an object key.
const isIndex = (segment: string) => /^\d+$/.test(segment);

// assign a leaf value at the given path, creating containers as needed.
// the next segment decides whether a freshly-created container is an array or object.
export function setByPath(root: Record<string, Json> | Json[], path: string, value: string): void {
    const segments = path.split(".");
    let current: Record<string, Json> | Json[] = root;
    for (let i = 0; i < segments.length - 1; i++) {
        const segment = segments[i];
        const key = isIndex(segment) ? Number(segment) : segment;
        const nextIsIndex = isIndex(segments[i + 1]);
        // deno-lint style indexing works for both arrays and objects here
        const container = current as Record<string | number, Json>;
        if (container[key] === undefined) {
            container[key] = nextIsIndex ? [] : {};
        }
        current = container[key] as Record<string, Json> | Json[];
    }
    const last = segments[segments.length - 1];
    (current as Record<string | number, Json>)[isIndex(last) ? Number(last) : last] = value;
}
