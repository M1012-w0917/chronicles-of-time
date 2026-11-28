# Hooks example

`run-v3-tests.kiro.hook` runs `node tests/run-v3.mjs` (the model tests, about a second) whenever a file in `rewrite-v3/*.js` is saved. The browser tests (`tests/flow-v3.mjs`) need a local server on :8000 and headless Chromium, so they are left to be run by hand.
