# Simple Scheduler interface (English / Khmer)

The web interface of the Simple Scheduler add-on, as editable source files.

| File | What it is |
| --- | --- |
| `index.html` | The page: header, menu, list, editor, calendar, panels |
| `style.css` | The design (light and dark, phone and desktop, Khmer typography) |
| `app.js` | The screens and logic; talks to the add-on through `api/...` |
| `i18n.js` | Language engine and the Khmer table |
| `build_demo.py` | Builds `../demo/index.html`, a standalone page with a fake in-memory server |
| `check_i18n.py` | Checks that every text is translated |

Try it: open `../demo/index.html` in a browser (add `?lang=km` for Khmer). Nothing is saved.

See `PLAN.md` for the status and what comes next.
