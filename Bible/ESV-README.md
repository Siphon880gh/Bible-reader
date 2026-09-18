# ESV setup

The English Standard Version is loaded **live** from Crossway’s official API.
There is no full-text `en_esv.json`. Only book names and verse counts live
on disk (`json/en_esv.meta.json`). Chapter text and search go through
`esv.php` → [api.esv.org](https://api.esv.org/).

Unlike NLT, **anonymous access is not available**. ESV will not load until
you put a Crossway API key in `.env`.

Crossway’s site (visited 18 September 2026): *“Crossway allows you to access
the ESV Bible text from our server and include it on your website, free of
charge for non-commercial use.”*

## Get an API key

From [ESV API Overview](https://api.esv.org/docs/): *“To obtain an API key,
you will first need to create an API Application.”*

### 1. Create a Crossway / ESV.org account

Open **[Create an Account](https://www.esv.org/account/register/)**
(`https://www.esv.org/account/register/`).

The form asks for:

| Field | Required |
| --- | --- |
| First Name | yes |
| Last Name | yes |
| Email | yes |
| Confirm Email | yes |
| Password | yes |
| Confirm Password | yes |
| Agree to Terms of Service and Privacy Policy | yes |

Submit **Submit**.

### 2. Sign in and create an API application

1. Sign in at
   [api.esv.org/login/](https://api.esv.org/login/?next=/account/create-application/)
   (email + password).
2. You are sent to
   [Create an API Application](https://api.esv.org/account/create-application/).
3. Fill in the application details Crossway asks for and save.
4. Copy the **API key** they issue. Do not publish or commit it.
   Crossway: *“You may not sell, share, or publish your access key.”*

### 3. Put the key in this app

Copy `.env.example` to `.env` if you do not already have one. Set:

```
ESV_API_KEY=your_key_here
```

Do not commit `.env`. `esv-config.php` reads `ESV_API_KEY` from that file.

### 4. Check it

From [Passage Text](https://api.esv.org/docs/passage-text/) the key goes in
an `Authorization` header, not a query string:

```bash
curl -H "Authorization: Token YOUR_API_KEY" \
  "https://api.esv.org/v3/passage/text/?q=John+11:35"
```

This app’s proxy (PHP must be serving the project):

```bash
curl -sS "http://localhost/esv.php?action=chapter&q=John%201"
```

A good proxy response is JSON with a `verses` array. If the key is missing,
`esv.php` returns HTTP 503 telling you to add `ESV_API_KEY`.

## Conditions of use (from api.esv.org)

Summarized from [api.esv.org](https://api.esv.org/) (read the live page for
the full terms):

- Up to **500 verses per query**, or half a book, whichever is less
- **5,000 queries per day**, at most **1,000 per hour** and **60 per minute**
- Do not store more than 500 verses or half of any book locally
- Do not display more than 500 verses or half of any book on a page
- **Non-commercial** site and use (no paywall, ads, or sponsorships as
  Crossway defines them)
- Include the standard ESV copyright notice and a link to
  [www.esv.org](https://www.esv.org/)
- Do not change the words of the text
- Cache at most 500 verses; clear the cache periodically

This app fetches **one chapter at a time** and keeps a session cache of
chapters already opened, which stays within those limits for normal reading.

## What this app calls

From [ESV API Overview](https://api.esv.org/docs/), endpoints are REST.
Every request sends `Authorization: Token YOUR_API_KEY`. The only required
query parameter is `q`.

`esv.php` uses:

| App action | Crossway endpoint | Example |
| --- | --- | --- |
| Load a chapter | `/v3/passage/text/` | `https://api.esv.org/v3/passage/text/?q=John+1` |
| Search | `/v3/passage/search/` | `https://api.esv.org/v3/passage/search/?q=Nicodemus` |

Passage HTML and audio endpoints exist but are not used here.

## Files

| File | Role |
| --- | --- |
| `json/en_esv.meta.json` | Book names, abbreviations, verse counts (no verse text) |
| `esv.php` | Server-side proxy to api.esv.org |
| `esv-config.php` | Loads `ESV_API_KEY` from `.env` |
| `.env.example` | `ESV_API_KEY=` placeholder |

## Copyright

The notice this app shows (required by Crossway):

> Scripture quotations are from the ESV® Bible (The Holy Bible, English
> Standard Version®), © 2001 by Crossway, a publishing ministry of Good News
> Publishers. Used by permission. All rights reserved. The ESV text may not
> be quoted in any publication made available to the public by a Creative
> Commons license. The ESV may not be translated into any other language.
>
> Users may not copy or download more than 500 verses of the ESV Bible or
> more than one half of any book of the ESV Bible.

Do not bundle a full ESV JSON dump.
