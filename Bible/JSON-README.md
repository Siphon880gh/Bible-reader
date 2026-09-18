# Local JSON Bibles

Some translations in this app are **files on disk**. They do not use an API key and nothing belongs in `.env`.

| Switcher | File | Notes |
| --- | --- | --- |
| **NIV** | `json/en_niv.json` | Default translation. Built from [aruljohn/Bible-niv](https://github.com/aruljohn/Bible-niv) (23 August 2026). |
| **KJV** | `json/en_kjv.json` | King James Version (public domain). |
| **BE** | `json/en_bbe.json` | Bible in Basic English. |

ESV and NLT are **not** in this group. They only store book/chapter metadata
locally and fetch verse text from publisher APIs:

- [ESV-README.md](ESV-README.md)
- [NLT-README.md](NLT-README.md)

## What you need

If you cloned this repo, the JSON files should already be in `Bible/json/`.
Confirm:

```bash
ls -lh Bible/json/en_niv.json Bible/json/en_kjv.json Bible/json/en_bbe.json
```

Each full-text file is a few megabytes. `index.php` points `data-src` at
these paths. No further setup.

## File shape

UTF-8 JSON: an array of 66 book objects. This app uses `abbrev`, `name`,
and nested chapter arrays of verse strings (0-based chapter and verse
indexes):

```json
[
  {
    "abbrev": "gn",
    "name": "Genesis",
    "chapters": [
      ["In the beginning God created the heavens and the earth.", "Now the earth was formless and empty..."]
    ]
  }
]
```

Book names must match across versions so switching NIV → KJV (and the
ESV/NLT metadata files) keeps the same book selected.

## Add another JSON translation

1. Build a file in the shape above (66 Protestant books, same `name` values
   as `en_niv.json`).
2. Save it as `Bible/json/en_<id>.json`.
3. Add a row in `index.php` next to the other JSON versions:

```html
<a href="#" data-src="Bible/json/en_<id>.json" data-copyright="" data-restriction="" data-tip="Full name" aria-label="Full name" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;">ABBR</a>
```

Do **not** dump a copyrighted translation this way unless you have the
right to redistribute the full text. ESV and NLT must stay on their APIs.

## Rebuild NIV from GitHub

`en_niv.json` was converted from the 66 per-book files in
[aruljohn/Bible-niv](https://github.com/aruljohn/Bible-niv)
(retrieved 23 August 2026). That repo is MIT-licensed; the NIV **text**
is not (see Copyright below). One JSON file per book.

From the repo root:

```bash
git clone --depth 1 https://github.com/aruljohn/Bible-niv.git /tmp/Bible-niv

python3 << 'PY'
import json
from pathlib import Path

src = Path("/tmp/Bible-niv")
meta = json.loads(Path("Bible/json/en_esv.meta.json").read_text())
abbrev_by_name = {b["name"]: b["abbrev"] for b in meta}

out = []
for book in meta:
    raw = json.loads((src / f"{book['name']}.json").read_text())
    chapters = []
    for ch in raw["chapters"]:
        verses = [v["text"] for v in sorted(ch["verses"], key=lambda x: int(x["verse"]))]
        chapters.append(verses)
    out.append({
        "abbrev": abbrev_by_name[book["name"]],
        "name": book["name"],
        "chapters": chapters,
    })

dest = Path("Bible/json/en_niv.json")
dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print("wrote", dest, "books", len(out))
PY
```

KJV and BE in this folder came with the bundled Bible JSON/XML sources
documented in [README.md](README.md).

## Copyright

- **NIV** — Biblica. Scripture quotations taken from The Holy Bible, New
  International Version®, NIV®. Copyright © 1973, 1978, 1984, 2011 by
  Biblica, Inc. All rights reserved worldwide.
- **KJV** — public domain.
- **BE** — Bible in Basic English; follow the notice in the source files /
  [README.md](README.md).
