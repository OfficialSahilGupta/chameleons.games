#!/usr/bin/env python3
"""
Compile 'Word pairs game bank.xlsx' into free4talk/assets/girgit-pairs.js.
- Reads every sheet (1 sheet = 1 category) using Python stdlib only.
- Strips BOM/CRLF/extra whitespace.
- Removes empty rows, self-identical pairs (W1 == W2), exact duplicate pairs,
  and duplicate Word 1 entries within the same sheet (keeping the first row).
- Keeps cross-sheet Word 1 overlaps (e.g. Bat in Animals vs Sports & Games).
"""
import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
XLSX_PATH = os.path.join(ROOT, "Word pairs game bank.xlsx")
OUT_PATH = os.path.join(ROOT, "free4talk", "assets", "girgit-pairs.js")

NS = {
    "a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

CATEGORY_ICONS = {
    "Animals": "paw",
    "Food & Drink": "pizza",
    "Around the House": "home",
    "Nature & Weather": "cloud",
    "Body & Health": "heart",
    "People & Family": "users",
    "Feelings & Thoughts": "brain",
    "Jobs, Money & Politics": "briefcase",
    "Travel & Places": "plane",
    "Technology": "cpu",
    "Materials": "grid",
    "Music": "music",
    "Art & Stories": "book",
    "Sports & Games": "trophy",
    "Clothes & Fabric": "shirt",
    "Fantasy & Crime": "flame",
    "Colours": "sparkles",
    "Numbers & Time": "clock",
    "School & Learning": "bag",
    "Ideas & Concepts": "bolt",
    "Film & Movies": "film",
    "Hollywood": "crown",
    "Bollywood": "play",
}


def col_idx(ref):
    m = re.match(r"([A-Z]+)", ref or "")
    if not m:
        return -1
    idx = 0
    for ch in m.group(1):
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return idx - 1


def clean_cell(val):
    if val is None:
        return ""
    s = str(val).replace("\ufeff", "")
    return re.sub(r"\s+", " ", s.strip())


def build():
    if not os.path.exists(XLSX_PATH):
        print(f"ERROR: Workbook not found: {XLSX_PATH}", file=sys.stderr)
        sys.exit(1)

    bank = {}
    stats = {
        "sheets": 0,
        "raw": 0,
        "clean": 0,
        "dropped_empty": 0,
        "dropped_same": 0,
        "dropped_exact_dup": 0,
        "dropped_w1_dup": 0,
    }

    with zipfile.ZipFile(XLSX_PATH) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            ss_root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in ss_root.findall("a:si", NS):
                shared.append("".join(t.text or "" for t in si.findall(".//a:t", NS)))

        rels_root = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_root}

        wb_root = ET.fromstring(z.read("xl/workbook.xml"))
        sheets = []
        for sh in wb_root.findall(".//a:sheet", NS):
            name = clean_cell(sh.attrib["name"])
            rid = sh.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rid_to_target[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            sheets.append((name, target))

        for sname, target in sheets:
            root = ET.fromstring(z.read(target))
            rows = []
            for row in root.findall(".//a:sheetData/a:row", NS):
                cells = {}
                for c in row.findall("a:c", NS):
                    ci = col_idx(c.attrib.get("r", ""))
                    if ci not in (0, 1):
                        continue
                    ctype = c.attrib.get("t", "")
                    v = c.find("a:v", NS)
                    isel = c.find("a:is", NS)
                    val = ""
                    if ctype == "s" and v is not None and v.text is not None:
                        val = shared[int(v.text)]
                    elif ctype == "inlineStr" and isel is not None:
                        val = "".join(t.text or "" for t in isel.findall(".//a:t", NS))
                    elif v is not None and v.text is not None:
                        val = v.text
                    cells[ci] = clean_cell(val)
                if any(cells.values()):
                    rows.append(cells)

            if len(rows) <= 1:
                continue

            seen_pair = set()
            seen_w1 = set()
            pairs = []
            sheet_raw = len(rows) - 1
            stats["raw"] += sheet_raw

            for c in rows[1:]:
                w1 = c.get(0, "")
                w2 = c.get(1, "")
                if not w1 or not w2:
                    stats["dropped_empty"] += 1
                    continue
                if w1.lower() == w2.lower():
                    stats["dropped_same"] += 1
                    continue
                pk = (w1.lower(), w2.lower())
                if pk in seen_pair:
                    stats["dropped_exact_dup"] += 1
                    continue
                if w1.lower() in seen_w1:
                    stats["dropped_w1_dup"] += 1
                    continue
                seen_pair.add(pk)
                seen_w1.add(w1.lower())
                pairs.append([w1, w2])

            bank[sname] = {
                "icon": CATEGORY_ICONS.get(sname, "sparkles"),
                "pairs": pairs,
            }
            stats["sheets"] += 1
            stats["clean"] += len(pairs)
            print(f"  {sname:26s} {len(pairs):3d} clean pairs (from {sheet_raw})")

    js_lines = [
        "/**",
        " * girgit-pairs.js — Generated from Word pairs game bank.xlsx",
        f" * {stats['sheets']} categories, {stats['clean']} deduplicated curated pairs.",
        " * Pair format: [word1 (Agents secret word), word2 (Girgit decoy word)].",
        " * Re-run: python3 free4talk/scripts/build-girgit-pairs.py",
        " */",
        "(function (global) {",
        "  'use strict';",
        "  global.GirgitPairBank = " + json.dumps(bank, ensure_ascii=True, separators=(",", ":")) + ";",
        "})(window);",
        "",
    ]

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(js_lines))

    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"\nWrote {OUT_PATH} ({size_kb:.1f} KB)")
    print("Stats:", stats)


if __name__ == "__main__":
    build()
