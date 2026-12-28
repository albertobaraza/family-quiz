#!/usr/bin/env python3
"""The commit style of CONTRIBUTING.md: a "<type>: <description>" subject, and never a Co-Authored-By trailer.

  scripts/check-commit-message.py FILE             the commit-msg hook
  scripts/check-commit-message.py --range A..B     CI, for every commit a pull request adds"""
import re
import subprocess
import sys

TYPES = 'feat|fix|chore|docs|refactor|style|test'


def problems(message):
    lines = [x.rstrip() for x in message.splitlines() if not x.startswith('#')]
    subject = next((x for x in lines if x), '')
    if re.match(r'(Merge|Revert) ', subject):
        return
    if not re.match(rf'({TYPES}): \S', subject):
        yield f'the subject must be "<type>: <description>", with <type> one of {TYPES.replace("|", ", ")}'
    if len(subject) > 100:
        yield f'the subject has {len(subject)} characters, and the limit is 100'
    if any(re.match('co-authored-by:', x, re.I) for x in lines):
        yield 'remove the Co-Authored-By trailer'


def main(args):
    if args[:1] == ['--range']:
        out = subprocess.run(['git', 'log', '--format=%h%x1f%B%x1e', args[1]], capture_output=True, text=True, check=True).stdout
        commits = [x.strip().split('\x1f', 1) for x in out.split('\x1e') if x.strip()]
    else:
        with open(args[0], encoding='utf8') as f:
            commits = [['commit', f.read()]]
    found = [f'{sha}: {p}' for sha, message in commits for p in problems(message)]
    if found:
        print('\n'.join(found) + '\n\nSee CONTRIBUTING.md, "Commit style".', file=sys.stderr)
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
