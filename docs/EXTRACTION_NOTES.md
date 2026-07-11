# Extraction notes

Decisions, discrepancies and editorial flags from populating `public/content/**`.
Every field is traceable to a named source unless flagged **editorial** below.

## Source corrections

- **The two "Tattvasaṃgraha" PDFs are different texts.**
  `raw/extracted/Tattvasamgraha, ...Todaro.md` is Dale Todaro's translation of the
  *Sarvatathāgata-tattvasaṃgraha* (**STTS**), the Yoga Tantra "Compendium of Truth of All
  the Tathāgatas". Despite the all-pages-scanned warning it has substantial extractable text,
  and it is the correct source for the Vajrayāna landing §2 (the five awakenings of
  Sarvārthasiddhi, STTS §A, extracted lines 783–827).
  `raw/extracted/Tattvasangraha-Of-Santaraksita--Vol1.md` is Śāntarakṣita's unrelated
  philosophical *Tattvasaṃgraha*; it extracted as genuinely empty/scanned and was not needed.

## Marks

- **Ordering discrepancy (kept existing order).** The Lalitavistara (§7.98) and DN 30 both
  order the 32 marks differently from each other and from `shared/marks-base.json`. Per the
  brief I kept marks-base's order and matched each mark to the sources **by identity, not
  position** (e.g. the uṣṇīṣa is LV's mark 1 but base/DN 30's mark 32).
- **Major-mark `native` (Sanskrit) — supplied, not lifted. [editorial]** The provided
  Lalitavistara file is 84000's English translation and romanises no Sanskrit mark names
  inline; DN 30 (Sujato) gives no Pali terms either. The 32 `native` values therefore follow
  standard canonical Sanskrit nomenclature (Mahāvyutpatti / Dharmasaṃgraha tradition),
  cross-checked for identity against the Lalitavistara's English descriptions. They are
  established terminology, not invented, but are supplied rather than quoted from raw/.
- **Minor-mark `native` omitted.** The minor base schema has no `native` field; the LV English
  gives no romanised terms, and the Pali Milindaṭīkā list does not map one-to-one onto the LV
  list. Minor marks carry English name + anchor only.
- **Minor-mark anchors set** from the allowed set (crown, brow, eyes, face, mouth, ears,
  throat, shoulders, chest, torso, arms, hands, hips, legs, feet, full), overriding the
  placeholder `"full"`, per the brief.
- **Śrāvaka minor marks follow the Milindaṭīkā.** The shared base minor names come from the
  Lalitavistara (the fuller list). The `sravaka` overlay overrides all 80 names + anchors +
  short descriptions with the Milindaṭīkā list (matching that page's stated basis). The two
  eighty-mark lists differ in order and some items and are **not** aligned by index, so the
  śrāvaka overlay carries its own anchors.
- **Śrāvaka major marks:** `description` = the physical mark as the Lakkhana Sutta (DN 30)
  describes it; `meaning` = the kamma DN 30 assigns to it. Where DN 30 groups marks under one
  cause, that cause is given for each mark in the group.
- **Vajrayāna major-mark `meaning` left null (all 32).** The provided tantra sources
  (Kālacakra commentary, Saṃvarodaya, Sarvadurgatipariśodhana) give no per-mark tantric
  correspondence — searched; only incidental mentions that a Buddha's subtle body bears the
  marks. Per the brief, meanings are left null rather than invented. Descriptions are copied
  from the Mahāyāna (Lalitavistara).

## Deeds, kāyas, teachings, canon

- **Mahāyāna deeds** are verse-faithful paraphrases of Nāgārjuna's *In Praise of the Twelve
  Deeds* (Toh 1135), with Lalitavistara chapters named where they supplement. Nāgārjuna's own
  enumeration differs from the standard twelve used in the JSON (he merges descent + womb-entry
  and lists Śrāvastī miracles and the relic-division); deeds were matched by identity. The
  Lalitavistara ends at the first turning of the wheel, so deed 12 (parinirvāṇa) rests on
  Nāgārjuna vv. 12–13.
- **Vajrayāna deeds — inner reading. [editorial]** The tantra sources give no per-deed gloss.
  The descriptions are a restrained, traditional inner reading framed with the completion-stage
  vocabulary the Kālacakra commentary *does* describe (central channel, winds, drops, clear
  light, illusory body, the four māras, generation/completion). They are interpretive synthesis,
  not verbatim passages, and carry null citations.
- **Vajrayāna kāyas — [editorial].** Framed through the three vajras (body/speech/mind of
  Vajradhara, per the Guhyasamāja) plus standard Anuttarayoga doctrine; the svābhāvikakāya is
  their inseparability. Interpretive; null citations. The three-body definitions themselves
  echo the Golden Light ch. 3 (used directly in the Mahāyāna kāyas).
- **Mahāyāna kāyas** are sourced directly from the *Suvarṇaprabhāsottama* (Golden Light) ch. 3
  (extracted lines 602–610).
- **Mahāyāna landing §5** — the heading "for as long as space endures" is the traditional
  rendering of Samantabhadra's aspiration; the Cleary Avataṃsaka grounds it in its pervasive
  "inexhaustible as space" vow language rather than that exact phrase.
- **Teachings pages follow the reference schemes the site cites in its own `system` blocks.**
  - Śrāvaka: the 37 wings to awakening (bodhipakkhiyā dhammā) — the Buddha's **own** summary in
    DN 16 §20 (extracted lines 911–919); bodies sourced from DN 16 and the Pali canon.
  - Mahāyāna: the Three Turnings (Saṃdhinirmocana framework). **[editorial]** faithful summaries
    of standard doctrine; the framework text is not in raw/.
  - Vajrayāna: the Four Classes of Tantra (Sarma classification, per Study Buddhism).
    **[editorial]** standard doxography.
- **Canon / Tripiṭaka pages — [editorial].** Basket and section descriptions are neutral
  encyclopaedic summaries grounded in the schemes the pages cite (SuttaCentral for Śrāvaka;
  84000's Degé Kangyur, with the site author's Toh ranges, for Mahāyāna and Vajrayāna).

## Classification reference

`CLASSIFICATION_REFERENCE.md` (repo root) records how 84000, Study Buddhism and SuttaCentral
classify the teachings, and why this site organises by vehicle instead. Compiled from pages
fetched live (see its Sources list).

## Verification sample (10 filled fields re-checked against sources — all faithful)

| # | Field | Source checked | Result |
|---|-------|----------------|--------|
| 1 | śrāvaka landing §5 (last words) | DN 16, "Conditions fall apart. Persist with diligence." | ✓ |
| 2 | śrāvaka marks major 8 meaning (antelope calves) | DN 30 §11, teaching a craft so others learn quickly | ✓ |
| 3 | śrāvaka deeds 3 (first discourse) | DN 16 §28, "the supreme Wheel of Dhamma was rolled forth" | ✓ |
| 4 | śrāvaka teachings, Seven Factors | DN 16 §20, the seven awakening factors | ✓ |
| 5 | mahāyāna deeds 6 (great departure) | Nāgārjuna v. 6, "ordained yourself before the Viśuddha Stūpa" | ✓ |
| 6 | mahāyāna kāyas 1 (dharmakāya) | Golden Light ch. 3, "the basis for those two other bodies" | ✓ |
| 7 | mahāyāna landing §3 (lifespan) | Golden Light ch. 2, four Buddhas: lifespan cannot be calculated | ✓ |
| 8 | vajrayāna landing §1 (Mahāvairocana) | MVS: "bodhicitta its cause, compassion its root, means its culmination" | ✓ |
| 9 | vajrayāna landing §2 (five awakenings) | STTS §A (lines 783–827), consecration "Vajradhātu, Vajradhātu!" | ✓ |
| 10 | base/mahāyāna minor 80 (auspicious emblems) | LV §7.100 (80), "endless knot… auspiciousness… prosperity" | ✓ |

All 19 content JSON files validate (`json.loads`) and contain no unexpected null/empty fields;
the only remaining nulls are deliberate (Vajrayāna major-mark meanings; Vajrayāna deeds/kāyas
and landing §5 citations).
