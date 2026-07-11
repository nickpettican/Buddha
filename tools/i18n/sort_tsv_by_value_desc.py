#!/usr/bin/env python
"""sort an i18n tsv in place by the value column (2nd), descending.

groups identical values next to each other so duplicates are easy to spot.
each line is "keyPath<TAB>value"; the value may contain escaped \\t/\\n but never
a raw tab, so splitting on the first tab is safe.

usage:  /path/to/python tools/sort_tsv_by_value_desc.py tools/i18n-tsv/en.tsv
        (defaults to tools/i18n-tsv/en.tsv and es.tsv when no path is given)
"""

import os
import sys


def sort_file(path):
    with open(path, encoding="utf-8") as fh:
        rows = [line.rstrip("\n") for line in fh if line.strip()]
    # sort by value (after first tab), descending; key as tiebreaker for stability
    rows.sort(key=lambda r: (r.partition("\t")[2], r.partition("\t")[0]), reverse=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(rows) + "\n")
    print(f"sorted {len(rows)} rows by value desc -> {path}")


def main(argv):
    if argv:
        paths = argv
    else:
        here = os.path.dirname(os.path.abspath(__file__))
        paths = [os.path.join(here, "i18n-tsv", f"{loc}.tsv") for loc in ("en", "es")]
    for path in paths:
        sort_file(path)


if __name__ == "__main__":
    main(sys.argv[1:])
