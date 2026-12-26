# Third-party notices

shirostack is released under the MIT License (see [LICENSE](LICENSE)). Parts of it adapt wording, lists and methods from the projects below. Their copyright and license notices apply to those parts. The design notes in [docs/](docs/) say which idea came from which file.

## mattpocock/skills

- Source: <https://github.com/mattpocock/skills>, read at commits `8497ce4`, `665a2d0` and `295a2de`
- Used in: `skills/grill` (question rounds), `skills/verify/references/standards-axis.md` (the 12-item smell list and the two review axes), `skills/retro/references/fix-levels.md`, the ADR conditions and glossary format in `skills/setup-project`, and methods in `skills/break-down`, `skills/ship`, `skills/feedback` and `skills/write-skill`. `docs/ship-sources.md` quotes it.

```text
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## pstack

- Source: <https://github.com/cursor/plugins/tree/main/pstack>, read at commits `67f6abc` and `f99500f`
- Used in: `skills/retro` (mistake classes and the order of fix levels), and methods in `skills/grill`, `skills/break-down`, `skills/verify`, `skills/ship`, `skills/feedback`, `skills/setup-project` and `skills/write-skill`

```text
MIT License

Copyright (c) 2026 Lauren Tan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## cursor-team-kit

- Source: <https://github.com/cursor/plugins/tree/main/cursor-team-kit>, read at commit `67f6abc`
- Used in: `skills/verify`, which follows the method of its `verify-this` skill: a falsifiable claim, a baseline run compared with a changed run, and an inconclusive verdict. A text comparison found no copied passage. The notice is included as a precaution.

```text
MIT License

Copyright (c) 2026 Cursor

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Credit

The code smell names in `skills/verify/references/standards-axis.md` come from Martin Fowler's *Refactoring*, chapter 3, by way of mattpocock/skills. The one-line descriptions are adapted from mattpocock/skills, not from the book.
