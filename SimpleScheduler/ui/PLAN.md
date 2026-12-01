# UI redesign: plan and status

Goal: make Simple Scheduler simple to use, nicer to look at, and available in **English and Khmer**.
Branch: `ui-redesign-en-km`. Work lives in `SimpleScheduler/ui/`; `SimpleScheduler/demo/index.html` is generated from it.

## How to work on it

```
python3 SimpleScheduler/ui/build_demo.py     # rebuild the demo page from the sources
python3 SimpleScheduler/ui/check_i18n.py     # every text has a Khmer translation, same {placeholders} and <tags>
open SimpleScheduler/demo/index.html         # works from disk, no server; add ?lang=km for Khmer
```

Files: `index.html` (page), `style.css`, `app.js` (logic and screens), `i18n.js` (language engine + Khmer table `KM`).
English text is the key: write `tr('Save')`, `tr('Saved “{name}”', { name })`, `trn(n, '{n} event', '{n} events')`.
Never name a variable `tr` or `trn` (the old code uses `t` for locals, which is why the function is not called `t`).
Static text in `index.html` uses `data-i18n` (and `data-i18n-aria-label`, `-title`, `-placeholder`).

## Done

- [x] Split the bundled demo into editable sources + `build_demo.py`.
- [x] Language layer: EN/KM switch in the header and in Settings, saved in the browser, `?lang=km`, browser language detection, Khmer font stack and line height. 335 texts translated, checked by `check_i18n.py`.
- [x] New design: calmer palette (green = on), rounder cards, bigger touch targets, light and dark.
- [x] Simpler navigation: labelled menu (Schedulers, Calendar, Logs, Settings), bottom bar on phones. "New" always in the header.
- [x] Scheduler list: the whole title opens the editor; a "Next: On at 18:00, today" line; details arrow; friendly empty state; status strip.
- [x] Editor: three numbered steps (Name, Entities, When); condition, retries and "As text" moved to a collapsible "Advanced options" (opens by itself when something is set there).
- [x] Smoke test in Chrome (desktop 1280 and phone 390, both languages): all screens open, no console errors, no missing translations.

## Next (in this order)

1. **Review the Khmer with a native speaker.** Terms to confirm: scheduler = កាលវិភាគ, entity = ឧបករណ៍, event = ព្រឹត្តិការណ៍, condition = លក្ខខណ្ឌ, random = ចៃដន្យ. Short weekday names (ច អ ពុ ព្រ សុ សៅ អា) are in `DAYS.km` of `i18n.js`.
2. **Check Khmer rendering with real fonts.** The test machine had only Unifont, so Khmer layout was checked for overflow, not for looks. Test on Android/iOS/Windows. Consider bundling Noto Sans Khmer (OFL licence) as woff2 in the add-on so it looks the same everywhere; add `@font-face` in `style.css`.
3. **Polish the screens not yet reviewed by eye:** calendar (mobile), settings, logs, the event input card, dark mode, the 640–720 px range.
4. **Simplify the event input card** (the biggest remaining complexity): show Action + Time first; move Random, Force, Extra settings under a "More" toggle.
5. **Messages from the server** (errors in `data.error`) are English unless the exact text is in `KM`; list the real ones from the upstream backend and add them.
6. **Accessibility pass:** focus order in the editor, `aria-live` for toasts, contrast of `--muted` on `--surface-2`, tap targets ≥ 44 px everywhere.
7. **Use it in the real add-on.** This repo has no server code: `config.yaml` uses the upstream image (`ghcr.io/arthurdent75/simplescheduler`), so the new UI does not reach the running add-on yet. Options: (a) copy `ui/` over the upstream template and static files (the API calls are unchanged; keep the `<script id="initial-state">` contract); (b) fork upstream and build an own image from this repo; (c) ask upstream to take the change. Decide this first, it decides how releases work.
8. Optional: translate the log lines and the README; add a third language by copying `KM` into a new table and adding it to `LANGS` and `DAYS`.

## Decisions taken

- English text as translation key: a missing translation falls back to English, nothing breaks.
- Latin digits and 24-hour `HH:MM` in both languages (match Home Assistant, the time fields and the text format).
- The syntax of the "As text" format (`on 07:30 12345 B30`) is not translated; only its explanations are.
- Language is a browser setting, not a server option (no backend change needed).
