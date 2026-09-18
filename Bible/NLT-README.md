# NLT setup

The New Living Translation is loaded **live** from Tyndale’s official API.
There is no full-text `en_nlt.json`. Only book names and verse counts live
on disk (`json/en_nlt.meta.json`). Chapter text and search go through
`nlt.php` → [api.nlt.to](https://api.nlt.to/).

Tyndale’s site (visited 18 September 2026): *“Tyndale provides this API to
the NLT for other web applications to use to include NLT text and search
results on their own web pages.”*

## Quick start (no key)

Anonymous access works immediately. This app already does that: if
`NLT_API_KEY` is empty, `nlt.php` sends `key=TEST`.

From [api.nlt.to](https://api.nlt.to/), anonymous limits are:

- No more than **50 verses per request**
- No more than **500 requests per day**
- **Non-commercial** use (sign up for a commercial license)
- Use must be consistent with [Tyndale’s purpose](https://api.nlt.to/)

[Usage docs](https://api.nlt.to/Documentation): if `key=TEST` or the key
is omitted, your IP address is used as the key, with those same limits.

Choose **NLT** in the reader. No `.env` change is required for this mode.

Psalm 119 and other long chapters can exceed 50 verses. If a chapter
fails or you hit the daily cap, request a key (below).

## Optional: get an API key

Key-based limits from [api.nlt.to](https://api.nlt.to/):

- No more than **500 verses per request** (matches the NLT copyright statement)
- No more than **5000 requests per day**
- **Non-commercial** by default (explain commercial use when you sign up)
- Use must be consistent with Tyndale’s purpose

### 1. Sign up

Open **[Sign Up](https://api.nlt.to/Account/Register)**
(`https://api.nlt.to/Account/Register`).

The form asks for:

| Field | Required |
| --- | --- |
| First Name | yes |
| Last Name | yes |
| Email | yes |
| Phone | no |
| Password / Confirm password | yes |
| Organization | no |
| Website | no |
| Purposed Use | no |

Submit **Register**. If you already have an account,
[log in](https://api.nlt.to/Account/Login).

### 2. Copy the key into this app

After Tyndale issues a key, put it in `.env` in the project root (copy
from `.env.example` if needed):

```
NLT_API_KEY=your_key_here
```

Do not commit `.env`. `nlt-config.php` reads `NLT_API_KEY` from that file.

### 3. Check it

```bash
# anonymous / TEST
curl -sS "https://api.nlt.to/api/passages?ref=John.1&version=NLT&key=TEST" | head

# this app’s proxy (after PHP is serving the project)
curl -sS "http://localhost/nlt.php?action=chapter&q=John%201"
```

A good proxy response is JSON with a `verses` array, not an `error` field.

## What this app calls

From [NLT API Usage Documentation](https://api.nlt.to/Documentation):
requests are HTTP GET; passage and search results are HTML. The key is
the `key` query parameter.

`nlt.php` uses:

| App action | Tyndale endpoint | Example |
| --- | --- | --- |
| Load a chapter | `/api/passages` | `https://api.nlt.to/api/passages?ref=John.1&version=NLT&key=…` |
| Search | `/api/search` | `https://api.nlt.to/api/search?text=Nicodemus&version=NLT&key=…` |

The proxy strips Tyndale’s HTML (verse numbers, footnotes, headings) into
the same verse-array shape the reader uses for ESV.

Other documented endpoints (`/api/parse`, `/api/plans`, `/api/reading`)
are not used here.

## Files

| File | Role |
| --- | --- |
| `json/en_nlt.meta.json` | Book names, abbreviations, verse counts (no verse text) |
| `nlt.php` | Server-side proxy to api.nlt.to |
| `nlt-config.php` | Loads `NLT_API_KEY` from `.env` |
| `.env.example` | `NLT_API_KEY=` placeholder |

## Copyright

> Scripture quotations marked (NLT) are taken from the Holy Bible, New
> Living Translation, copyright ©1996, 2004, 2015 by Tyndale House
> Foundation. Used by permission of Tyndale House Publishers, Carol
> Stream, Illinois 60188. All rights reserved.

Do not bundle a full NLT JSON dump. GitHub copies of the complete NLT
text are unofficial and are not used in this project.
