landing: правило слияния package-lock.json перебито *.json

In landing/.gitattributes the rule `*.json merge=spruce-code` (line 24) comes after `package-lock.json merge=spruce-lock` (line 1). Git uses the last matching line, so `git check-attr merge package-lock.json` prints `spruce-code`. Fix: move all lockfile lines (package-lock.json, pnpm-lock.yaml, uv.lock, poetry.lock, Gemfile.lock, Cargo.lock, go.sum) to the end of .gitattributes, after the wildcard extension rules. Change nothing else. Criteria: `git check-attr merge package-lock.json` prints `merge: spruce-lock`, and `git check-attr merge src/x.json` still prints `spruce-code`.

A Finding of the review after main of r195#01.

Severity: medium
Place: .gitattributes:24

In .gitattributes, `*.json merge=spruce-code` on line 24 comes after `package-lock.json merge=spruce-lock` on line 1. Because git applies the last matching pattern, `git check-attr merge package-lock.json` resolves to `spruce-code` instead of `spruce-lock`. Since `package-lock.json` is the repository's actual lockfile (validated by `npm ci` in CI), concurrent merges touching it will run structural JSON merge instead of regenerating the lockfile via `spruce-lock`. Place the lockfile rules after the wildcard extension rules (or at least `package-lock.json merge=spruce-lock` after `*.json merge=spruce-code`).