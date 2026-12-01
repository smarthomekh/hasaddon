#!/usr/bin/env python3
"""Build the standalone demo page: SimpleScheduler/demo/index.html.

The page is one file with everything inlined, so it works from disk or from a static host
(for example GitHub Pages) with no server. It joins:

  ui/index.html + ui/style.css + ui/i18n.js + ui/app.js     the real interface
  demo/demo_mock.js + demo/demo_data.json                   an in-memory copy of the add-on's API

Usage (from anywhere):  python3 SimpleScheduler/ui/build_demo.py
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
DEMO = HERE.parent / 'demo'


def read(path):
    text = path.read_text(encoding='utf-8')
    if '</script' in text.lower():
        sys.exit('%s contains "</script": it cannot be inlined' % path.name)
    return text.rstrip('\n')


def replace_once(text, old, new):
    if text.count(old) != 1:
        sys.exit('expected exactly one %r in ui/index.html, found %d' % (old, text.count(old)))
    return text.replace(old, new)


def main():
    page = (HERE / 'index.html').read_text(encoding='utf-8')
    data = json.loads((DEMO / 'demo_data.json').read_text(encoding='utf-8'))

    page = replace_once(page, '<link rel="stylesheet" href="style.css">', '<style>\n%s\n</style>' % read(HERE / 'style.css'))
    page = replace_once(page, '__INITIAL_STATE__', json.dumps(data['state'], ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
    page = replace_once(page, '<!-- DEMO-MOCK -->',
                        '<script>window.DEMO_DATA = %s;</script>\n<script>\n%s\n</script>' % (
                            json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'),
                            read(DEMO / 'demo_mock.js')))
    page = replace_once(page, '<script src="i18n.js"></script>', '<script>\n%s\n</script>' % read(HERE / 'i18n.js'))
    page = replace_once(page, '<script src="app.js"></script>', '<script>\n%s\n</script>' % read(HERE / 'app.js'))

    out = DEMO / 'index.html'
    out.write_text(page, encoding='utf-8')
    print('wrote %s (%d KB)' % (out, len(page.encode('utf-8')) // 1024))


if __name__ == '__main__':
    main()
