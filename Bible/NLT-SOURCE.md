# NLT data source

Setup guide: [NLT-README.md](NLT-README.md).

The New Living Translation is copyrighted by Tyndale House Foundation.
This app does not bundle the full NLT text.

`json/en_nlt.meta.json` stores book names, abbreviations, and verse counts
only (no verse text), matching `en_esv.meta.json`. Chapter text is fetched
one chapter at a time from API.Bible:

https://rest.api.bible/v1/bibles/d6e14a625393b4da-01

via `nlt.php`. `API_BIBLE_KEY` in `.env` is required. The key is the
`api-key` request header.

GitHub repositories that publish a full NLT JSON dump (for example
[Amosamevor/Bible-json](https://github.com/Amosamevor/Bible-json)) are
unofficial copies of copyrighted text and are not used here, for the
same reason the ESV is not stored as a local JSON file.

> Scripture quotations marked (NLT) are taken from the Holy Bible, New
> Living Translation, copyright ©1996, 2004, 2015 by Tyndale House
> Foundation. Used by permission of Tyndale House Publishers, Carol
> Stream, Illinois 60188. All rights reserved.
