# Content extraction brief

Instructions for the agent that will populate the site's content from the source texts.
The site is built and running; every `null` field in `public/content/**/*.json` renders as
"pending extraction". Your job is to replace those nulls with faithful, cited content from
the sources in `raw/extracted/` (markdown conversions of the PDFs/EPUBs — prefer these;
fall back to `raw/pdfs/` and `raw/epubs/` only if a conversion is broken).

## Ground rules

1. **Never fabricate.** Every description, quotation and meaning must be traceable to a
   passage in the named source. If a source does not cover an item, leave the field `null`
   and add a note to `EXTRACTION_NOTES.md` (create it at repo root).
2. **Quote sparingly, paraphrase mostly.** Short verbatim quotations (a sentence or two)
   are welcome and should keep the translator's wording exactly. Mark them with quotation
   marks in the JSON string. Longer content should be a faithful paraphrase.
3. **Cite everything.** Fill `citation` fields with source + section/chapter, e.g.
   `"Lalitavistara, ch. 7"` or `"DN 16, 5.8"`.
4. **Keep the register of each tradition.** Śrāvaka content: plain, human, grounded
   (Pali terms). Mahāyāna: cosmic, devotional (Sanskrit terms). Vajrayāna: esoteric,
   inner-yoga reading (Sanskrit/Tibetan terms). Use IAST diacritics throughout.
5. **Length targets.** `body`/`description` fields: 40–120 words. `meaning` fields:
   1–2 sentences. Landing `body` fields: 50–90 words.
6. **JSON discipline.** Do not change any schema, key, `n` numbering, `anchor` value or
   file location. Only replace `null` values (and empty `major`/`minor` objects) with
   strings/objects. Validate every file with `node -e "JSON.parse(...)"` after editing.
7. The extracted markdown files are large (some >1 MB). Search them with grep for key
   terms rather than reading start to finish; read only the relevant chapters.

## Source map

| Topic | Śrāvakayāna | Mahāyāna | Vajrayāna |
|---|---|---|---|
| Who the Buddha is (landing) | `Ariyapariyesana Sutta_ The Noble Search.md`, `MN 26_ Pāsarāsisutta—I.B. Horner.md`, `DN 16_ Mahāparinibbānasutta—Bhikkhu Sujato.md` | `play-in-full-lalitavistara-toh95.md`, `Suvarṇaprabhāsottamasūtra-toh555.md`, `Avatamsaka+Sutra+(Flower-Ornament).md` | `Mahavairocana-sutra.md`, both Tattvasaṃgraha files, `guhyasamaja.md`, `kalachakra-tantra-commentary.md` |
| 32 major marks | `raw/txt/lakkhana-sutta.txt` (DN 30) | `play-in-full-lalitavistara-toh95.md` | Same marks as Mahāyāna, but the *meaning* from `kalachakra-tantra-commentary.md`, `Samvarodaya-tantra.md`, `sarvadurgatiparishodhana-tantra-pdf-draft.md` |
| 80 minor marks | `raw/txt/pali-eighty-minor-marks.txt` (Milindaṭīkā) | `play-in-full-lalitavistara-toh95.md` (ch. 7 area) | Same list as Mahāyāna; tantric meaning from the three tantra sources above |
| Deeds | `DN 16_...md` (the four places of pilgrimage) | `In Praise of the Twelve Deeds of the Buddha.md` (Nāgārjuna) + `play-in-full-lalitavistara-toh95.md` | `kalachakra-tantra-commentary.md`, `guhyasamaja.md` |
| Teachings | MN 26 + DN 16 | Lalitavistara, Suvarṇaprabhāsottama, Avataṃsaka | The tantra sources |
| Tripiṭaka page | Structure fixed (see below); fill `description` fields only | same | same |
| Three Kāyas | n/a (page shows an explanatory notice) | `Suvarṇaprabhāsottamasūtra-toh555.md` (teaches the trikāya directly), `Avatamsaka+Sutra+(Flower-Ornament).md` | `guhyasamaja.md`, `kalachakra-tantra-commentary.md` |

## File-by-file tasks

### `public/content/shared/marks-base.json`
- The 32 `major` entries have standard English names and camera `anchor` values already.
  Add the `native` term for each (Pali from DN 30 for cross-checking; Sanskrit from the
  Lalitavistara). If the two sources order the marks differently, keep the existing order
  and note discrepancies in EXTRACTION_NOTES.md.
- The 80 `minor` entries are empty slots (`name: null`). Fill `name` (English) and
  `native` from the **Lalitavistara** list (it is the fuller one), and set a sensible
  `anchor` per mark from this set: `crown, brow, eyes, face, mouth, ears, throat,
  shoulders, chest, torso, arms, hands, hips, legs, feet, full`.

### `public/content/{mode}/marks.json`
These are overlays keyed by mark number as a string:
```json
{ "major": { "1": { "description": "...", "meaning": "..." } }, "minor": { "1": { "name": "...", "description": "..." } } }
```
- **sravaka**: for each major mark, `description` = what the Lakkhana Sutta says the mark
  is, `meaning` = the kamma DN 30 assigns to it. Minor marks from
  `pali-eighty-minor-marks.txt`; where the Pali list's item differs from the shared
  Lalitavistara name, override `name` in the overlay.
- **mahayana**: descriptions from the Lalitavistara.
- **vajrayana**: keep Mahāyāna descriptions (copy or re-extract), but `meaning` = the
  tantric correspondence from the Kālacakra commentary / Saṃvarodaya /
  Sarvadurgatipariśodhana. If a given mark has no attested tantric meaning, leave
  `meaning` null — do not invent correspondences.

### `public/content/{mode}/deeds.json`
Fill each deed's `description` (+ `citation`). Śrāvaka: from DN 16's account of the four
places. Mahāyāna: one verse-faithful paraphrase per deed from Nāgārjuna's praise,
supplemented by the Lalitavistara narrative. Vajrayāna: the inner reading where the
sources give one.

### `public/content/{mode}/landing.json`
Each section's `body` (50–90 words) from the cited source. Keep headings unless the
source suggests a sharper one.

### `public/content/{mode}/teachings.json` and `tripitaka.json` — fixed frameworks
These two pages use established, referenced categorisation systems. The `system` field
(name, url, note), the section/basket headings and their order are FIXED — do not
restructure, rename or reorder them. Fill only `body`/`description` fields:

- **sravaka/teachings** — the 37 wings to awakening (bodhipakkhiyā dhammā), the
  Buddha's own summary in DN 16 (his words at Kusinārā list the seven sets). For each
  set, describe it from the Pali suttas; DN 16 and MN 26 in `raw/extracted/` first,
  general Sutta Piṭaka knowledge with citations otherwise.
- **mahayana/teachings** — the Three Turnings of the Wheel of Dharma
  (Saṃdhinirmocana framework). Describe each turning; where possible ground in the
  repo sources (e.g. Lalitavistara ch. 26 for the first turning at Vārāṇasī,
  Avataṃsaka for third-turning themes).
- **vajrayana/teachings** — the Four Classes of Tantra (Sarma classification, per
  studybuddhism.com). Describe each class; ground Yoga tantra in Tattvasaṃgraha /
  Sarvadurgatipariśodhana and Unexcelled Yoga in Guhyasamāja / Kālacakra / Saṃvarodaya
  from the repo sources.
- **sravaka/tripitaka** — divisions per SuttaCentral (suttacentral.net). Describe each
  basket neutrally (encyclopaedic; flag as editorial in EXTRACTION_NOTES.md).
- **mahayana/tripitaka** — Degé Kangyur sections per 84000 (84000.co), Toh numbers
  already in place. Describe each section; 84000's own section descriptions are the
  reference (fetch from 84000.co if web access is available, else neutral encyclopaedic
  text flagged as editorial).
- **vajrayana/tripitaka** — Kangyur tantra sections per 84000 plus the fourfold Sarma
  classification. Same rules.

### `public/content/{mode}/kayas.json`
Fill `body`/`description` fields from the mapped sources with citations.

## Verification pass (required)

After filling content, re-read a random sample of 10 filled fields against their cited
source passages and confirm fidelity. Record the sample and result in
EXTRACTION_NOTES.md. Then run `npm run dev` and check each page renders in all three
modes with no "pending extraction" notices except those logged as genuinely unavailable.
