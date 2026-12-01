#!/usr/bin/env python3
"""Check that every text of the interface has a Khmer translation.

It collects the English keys used by tr() / trn() in app.js and by data-i18n attributes in
index.html, and compares them with the KM table of i18n.js. It also checks that each Khmer text
keeps the same {placeholders} and <tags> as its English key.

Exit code 1 when something is missing or inconsistent, so it can run in CI.
Needs only Python 3 and Node (to read the table).
"""
import json
import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent


def strip_comments(src):
    src = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), src, flags=re.S)
    return re.sub(r'(?m)(?<![:\'"\w])//[^\n]*', lambda m: ' ' * len(m.group(0)), src)


def keys_of_app(src):
    """Every string inside a tr(...) / trn(...) call, however deep (ternaries, nested calls)."""
    src = strip_comments(src)
    keys = set()
    for m in re.finditer(r'\b(?:trn|tr)\(', src):
        i, depth = m.end(), 1
        while i < len(src) and depth:
            c = src[i]
            if c == "'":
                j = i + 1
                while src[j] != "'" or (src[j - 1] == '\\' and src[j - 2] != '\\'):
                    j += 1
                keys.add(re.sub(r'\\(.)', r'\1', src[i + 1:j]))
                i = j
            elif c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
            i += 1
    return {k for k in keys if re.search(r'[A-Za-z]', k)}


def keys_of_html(html):
    keys = {m.group(1).strip() for m in re.finditer(r'<[^>]*\bdata-i18n(?![-\w])[^>]*>([^<]+)<', html)}
    keys |= set(re.findall(r'data-i18n-[\w-]+="([^"]+)"', html))
    return keys


def main():
    i18n = (HERE / 'i18n.js').read_text(encoding='utf-8')
    km = json.loads(subprocess.run(['node', '-e', i18n + '\nconsole.log(JSON.stringify(KM))'],
                                   capture_output=True, text=True, check=True).stdout)
    # texts that reach tr() through a table or a variable, not as a literal in the call
    indirect = {'Turn on', 'Turn off', 'Turn on, then off', 'Turn on, then off at random', 'Daily', 'Weekly', 'Recurring',
                'Automatic', 'Light', 'Dark', 'Open', 'Close', 'Start', 'Return home', 'Run', 'Stop', 'Enable', 'Disable',
                'Press', 'Activate', 'On', 'Off', 'Heat', 'Cool', 'Heat/Cool', 'Auto', 'Dry', 'Fan only', 'low', 'high'}
    keys = keys_of_app((HERE / 'app.js').read_text(encoding='utf-8')) | keys_of_html((HERE / 'index.html').read_text(encoding='utf-8')) | indirect
    problems = []
    for k in sorted(keys - set(km)):
        problems.append('missing Khmer text: ' + k[:100])
    for k, v in km.items():
        if sorted(re.findall(r'\{\w+\}', k)) != sorted(re.findall(r'\{\w+\}', v)):
            problems.append('placeholders differ: ' + k[:80])
        if sorted(re.findall(r'</?\w+>', k)) != sorted(re.findall(r'</?\w+>', v)):
            problems.append('tags differ: ' + k[:80])
    unused = sorted(set(km) - keys)
    print('%d keys used, %d Khmer texts, %d unused' % (len(keys), len(km), len(unused)))
    for u in unused:
        print('  unused: ' + u[:80])
    for p in problems:
        print('ERROR ' + p)
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
