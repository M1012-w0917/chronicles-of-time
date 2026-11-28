# Steering for this repo

* Work in `rewrite-v3/` on branch `feat/rewrite-v3-ink`. Static files, no bundler, no installs.
* Run: `python3 -m http.server 8000` from the repo root. Tests: `node tests/run-v3.mjs`, then with the server up `node tests/flow-v3.mjs`. Screenshots: `node tests/shoot-v3.mjs` (prefix v3f-).
* Copy: fullwidth Chinese punctuation, inscriptions exactly as in `.kiro/spec.md`, no invented plot, no em dashes in prose.
* The sandbox has no CJK fonts. Chinese is blank in screenshots and video, so assert DOM text and state, and never claim visual verification of Chinese glyphs. Video is not recorded for round 2 for that reason.
* Stage files by explicit path. `docs/video/*.webm` blobs are missing from the git object store, never stage their deletion.
* Keep `.kiro/` tracked. Never add it to `.gitignore`.
