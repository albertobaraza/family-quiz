#!/usr/bin/env python3
"""Stops the family's data from reaching git: this repo is public and data/ is not.

  scripts/check-family-data.py FILE...             the staged version of each file (the pre-commit hook)
  scripts/check-family-data.py --message FILE      a commit message (the commit-msg hook)

It takes what to look for from data/ itself (names, questions, answers, file names), so nothing of the family is written here. Where
there is no data/, as in CI, only the paths are checked. It says where the problem is and never what it found, so that no log has it."""
import csv
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
PRIVATE = re.compile(r'^(data|uncommitted)/|(^|/)(family[^/]*\.csv|people[^/]*\.json|general-notes\.json|games\.db[^/]*)$')
MEDIA = re.compile(r'\.(jpe?g|png|webp|gif|avif|heic|mp4|m4v|webm|mov|mp3|m4a|ogg|wav|aac|opus)$', re.I)
CAPITALISED = r'[A-ZÁÉÍÓÚÑ]\w+'


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, check=False).stdout


def words(text):
    plain = unicodedata.normalize('NFD', text.lower())
    return ' '.join(re.findall(r'\w+', ''.join(c for c in plain if not unicodedata.combining(c))))


def family():
    """The names, the texts of three words or more, and the names of the media files."""
    names, texts, files = set(), set(), set()
    if (DATA / 'people.json').exists():
        names = {p['nombre'] for p in json.loads((DATA / 'people.json').read_text('utf8'))}
    if (DATA / 'family.csv').exists():
        with open(DATA / 'family.csv', encoding='utf-8-sig', newline='') as f:
            for row in csv.DictReader(f):
                for column in ('pregunta', 'correcta', 'comentario', 'pie', 'nota'):
                    text = words(row.get(column) or '')
                    if len(text.split()) >= 3:
                        texts.add(text)
    if (DATA / 'media').exists():
        files = {p.name for p in (DATA / 'media').rglob('*') if p.is_file()}
    return names, texts, files


def problems(path, text, known, author):
    names, texts, files = known
    # The general bank names famous people, who carry a surname: there, a name counts only on its own
    famous = path == 'content/general.csv'
    for number, line in enumerate(text.splitlines(), 1):
        rest = line.replace(author, '') if author else line  # the author signs the licence
        for name in names:
            for m in re.finditer(rf'(?<!\w){re.escape(name)}(?!\w)', rest):
                around = re.search(rf'{CAPITALISED} $', rest[:m.start()]) or re.match(rf' {CAPITALISED}', rest[m.end():])
                if not (famous and around):
                    yield number, 'a name of the family'
        flat = f' {words(line)} '
        if any(f' {t} ' in flat for t in texts):
            yield number, "a text of the family's questions"
        if any(f in line for f in files):
            yield number, "the name of one of the family's files"


def main(args):
    known, author = family(), git('config', 'user.name').decode().strip()
    found = []
    if args[:1] == ['--message']:
        lines = Path(args[1]).read_text('utf8').splitlines()
        text = '\n'.join('' if x.startswith('#') else x for x in lines)
        found = [f'commit message, line {n}: {what}' for n, what in problems('', text, known, author)]
    else:
        for path in args:
            if PRIVATE.search(path):
                found.append(f'{path}: private, it never goes into git')
            elif MEDIA.search(path):
                if not path.startswith(('public/art/', 'docs/images/')):
                    found.append(f'{path}: pictures, video and sound go only in public/art/ and docs/images/, and never the family\'s')
            else:
                text = git('show', f':{path}').decode('utf8', 'ignore')
                found += [f'{path}:{n}: {what}' for n, what in dict.fromkeys(problems(path, text, known, author))]
    if found:
        print('\n'.join(found) + "\n\nThe family's data stays in data/ (CLAUDE.md).", file=sys.stderr)
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
