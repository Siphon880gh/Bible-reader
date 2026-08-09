# Learning resources loop

Reusable prompt for `/loop`. Ensures book Study + chapter Study panels have complete learning resources.

## How to run

```text
/loop @Synopsis/learning-resources-loop.md
```

**Drain:** keep running passes until Done criteria are met, then stop (do not re-arm).

---

## Prompt (each pass)

Repo: Bible app.

### Panels

1. **Book Study** — `<summary>` via `showSynopsis()` in [`js/synopsis.js`](../js/synopsis.js); data in [`synopsis.json`](synopsis.json).
2. **Chapter Study** — `#chapter-study` via `showChapterStudy(chapterNum)`; shown under the book panel; updated when the chapter changes in [`js/bible.js`](../js/bible.js).

### Required links

#### Every canonical book in `synopsis.json` (skip `"Choose book"`)

| Kind | Rule |
|------|------|
| Shmoop | At least one `shmoop.com` URL |
| Quizlet | `https://quizlet.com/subject/Bible%20{Book}` (or existing Quizlet subject URL) |
| YouTube cartoon | `.../results?search_query=Bible+{BookSlug}+cartoon+or+animation` |
| YouTube sermon | `.../results?search_query={Book}+sermon` |
| Synopsis text | Non-empty `synopsis` |

**Do not** store static BibleHub URLs in `links[]`. Chapter Study builds them at runtime.

#### Chapter Study panel (runtime)

For the selected book + active chapter `n`:

- BibleHub: `https://biblehub.com/{slug}/{n}.htm#summary`  
  - Slugs live in `window.bibleHubSlugs` in `js/synopsis.js` (Song of Solomon → `songs`).
  - `{n}` is the chapter number from the chapter nav (passage/chapter), not a fixed `1`.
- Shmoop: `https://www.shmoop.com/search/?&query={book}%20chapter%20{n}&start=0&num=10&pageNumber=1`  
  - Example: Numbers ch. 26 → [query=numbers chapter 26](https://www.shmoop.com/search/?&query=numbers%20chapter%2026&start=0&num=10&pageNumber=1)
  - Built by `shmoopChapterSearchUrl()` (not the static book Shmoop URL in JSON)
- Quizlet: same book’s Quizlet link(s) from `synopsis.json`

Both panels must expose **Shmoop and Quizlet**.

### Pass steps

1. Load `Synopsis/synopsis.json` and audit all 66 books for Shmoop, Quizlet, cartoon, sermon, non-empty synopsis.
2. Confirm no `biblehub.com` URLs remain in `links[]` (chapter panel owns BibleHub).
3. Confirm `bibleHubSlugs` covers all 66 books and `bibleHubChapterUrl` / `showChapterStudy` produce `{slug}/{n}.htm#summary`.
4. Confirm `#chapter-study` exists in `index.php`, is styled in `css/app.css`, and `showChapter` calls `showChapterStudy(chapter + 1)`.
5. Fix any gaps (JSON and/or JS). Prefer adding missing Shmoop/Quizlet over deleting other guides (SparkNotes, etc. may remain).
6. Re-audit; short pass report with `remaining_gaps=…`.

### Done criteria (stop / drain complete)

- All 66 books: Shmoop + Quizlet + cartoon + sermon + non-empty synopsis
- Zero static `biblehub.com` entries in `synopsis.json` `links`
- Chapter Study builds `https://biblehub.com/{slug}/{n}.htm#summary` from the active chapter
- Both panels can show Shmoop and Quizlet
- Report `remaining_gaps=0`

If already complete at pass start, report “already complete” and do not re-arm.

### Out of scope

- Footer / author YouTube promo
- Rewriting synopsis prose unless empty
- Embedding BibleHub in an iframe
