# NLT data source

Setup guide: [NLT-README.md](NLT-README.md).

The New Living Translation is copyrighted by Tyndale House Foundation.
This app does not bundle the full NLT text.

`json/en_nlt.meta.json` stores book names, abbreviations, and verse counts
only (no verse text), matching `en_esv.meta.json`. Chapter text is fetched
one chapter at a time from Tyndale’s official NLT API:

https://api.nlt.to/

via `nlt.php`. Optional `NLT_API_KEY` in `.env` raises the daily request
limit; without a key the proxy uses Tyndale’s anonymous `TEST` access.

GitHub repositories that publish a full NLT JSON dump (for example
[Amosamevor/Bible-json](https://github.com/Amosamevor/Bible-json)) are
unofficial copies of copyrighted text and are not used here, for the
same reason the ESV is not stored as a local JSON file.

> Scripture quotations marked (NLT) are taken from the Holy Bible, New
> Living Translation, copyright ©1996, 2004, 2015 by Tyndale House
> Foundation. Used by permission of Tyndale House Publishers, Carol
> Stream, Illinois 60188. All rights reserved.
