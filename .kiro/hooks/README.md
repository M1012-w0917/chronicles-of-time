# Kiro hooks

`check-bs-js.kiro.hook`: when any `rewrite-book-shadow/*.js` file is saved in Kiro, it runs `node --check` on every script in that folder and prints `book-shadow: syntax ok`, or the first syntax error. It only checks syntax and changes nothing. The full behaviour tests are `node tests/flow-bs.mjs` (needs the server on :8000).

Run the same command by hand from the repo root:

    for f in rewrite-book-shadow/*.js; do node --check "$f" || exit 1; done; echo 'book-shadow: syntax ok'
