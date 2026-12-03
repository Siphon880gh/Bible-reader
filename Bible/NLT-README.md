# NLT setup

The New Living Translation is loaded **live** from [API.Bible](https://rest.api.bible).
Tyndale’s `api.nlt.to` service is retired. There is no full-text `en_nlt.json`.
Only book names and verse counts live on disk (`json/en_nlt.meta.json`).
Chapter text and search go through `nlt.php`.

The NLT bible id is `d6e14a625393b4da-01`.

## API key

API.Bible requires a key. Create one at [scripture.api.bible](https://scripture.api.bible/)
and put it in `.env` in the project root (copy from `.env.example` if needed):

```
API_BIBLE_KEY=your_key_here
```

Do not commit `.env`. `nlt-config.php` reads `API_BIBLE_KEY` from that file.
The key is sent as the `api-key` header and is not placed in the query string.

### Check it

```bash
php tests/api-bible-nlt.php

# this app’s proxy (after PHP is serving the project)
curl -sS "http://localhost/nlt.php?action=chapter&q=John%201"
```

A good proxy response is JSON with a `verses` array, not an `error` field.
John 1 has 51 verses. The first verse begins “In the beginning the Word already existed.”

## What this app calls

Requests are HTTP GET. Responses are JSON. Reference: [api.bible/api-reference](https://api.bible/api-reference).

| App action | API.Bible endpoint | Example |
| --- | --- | --- |
| Load a chapter | `/v1/bibles/{bibleId}/chapters/{chapterId}` | `.../bibles/d6e14a625393b4da-01/chapters/JHN.1?content-type=json` |
| Search | `/v1/bibles/{bibleId}/search` | `.../bibles/d6e14a625393b4da-01/search?query=Nicodemus&limit=50` |

The proxy turns chapter JSON into the same verse-array shape the reader uses for ESV.
Search hits are returned as `{ reference, content }`. API.Bible’s “Acts of the Apostles”
and “Song of Songs” are renamed to this app’s book names, “Acts” and “Song of Solomon”.

## Files

| File | Role |
| --- | --- |
| `json/en_nlt.meta.json` | Book names, abbreviations, verse counts (no verse text) |
| `nlt.php` | Server-side proxy to API.Bible |
| `nlt-config.php` | Loads `API_BIBLE_KEY` from `.env` |
| `.env.example` | `API_BIBLE_KEY=` placeholder |
| `tests/api-bible-nlt.php` | Live check for the NLT bible, John 1, and search |

## Copyright

> Scripture quotations marked (NLT) are taken from the Holy Bible, New
> Living Translation, copyright ©1996, 2004, 2015 by Tyndale House
> Foundation. Used by permission of Tyndale House Publishers, Carol
> Stream, Illinois 60188. All rights reserved.

Do not bundle a full NLT JSON dump. GitHub copies of the complete NLT
text are unofficial and are not used in this project.
