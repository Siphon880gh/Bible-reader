# NIV data source

`json/en_niv.json` was converted from the 66 per-book JSON files in
[aruljohn/Bible-niv](https://github.com/aruljohn/Bible-niv), retrieved on
August 23, 2026.

The source repository is published under the MIT License. The New
International Version text has separate copyright and usage terms:

> Scripture quotations taken from The Holy Bible, New International Version®,
> NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc. All rights reserved
> worldwide.

The generated file follows this application's existing structure: an array of
66 book objects, each containing `abbrev`, `name`, and nested chapter/verse
arrays.
