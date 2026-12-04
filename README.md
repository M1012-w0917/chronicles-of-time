# Chronicles of Time: Book + Shadow, "Three Lamps"

A thread-bound book that doubles as a shadow-puppet stage. You hold a fact sentence to write it, and the candle behind the paper rebuilds the puppets in the paper fibres to match. The script is "Three Lamps" (《三盏灯》): a gatekeeper lights three lamps at dusk, the sentence is rewritten so there was never a gate, and a shade on the back of the leaf lights them again. Plain HTML, canvas and JavaScript. No build, no dependencies, no third-party images, fonts or audio.

## Run

From the repo root:

```
python3 -m http.server 8000
```

Open <http://localhost:8000/rewrite-book-shadow/index.html>. The root page <http://localhost:8000/> redirects there. When published through GitHub Pages the same relative redirect works at `https://m1012-w0917.github.io/chronicles-of-time/` (not verified from here, Pages is not enabled by this repo's files alone).

## How to play

- Hold the fact sentence with the pointer, or hold Space / Enter on it, for about 1.2 s to put the pen down. Releasing early cancels.
- Move the pointer or press arrow keys to move the candle.
- Hold **C** to compare with the old world. **Z** undoes the rewrite (ending B, leaves a permanent scar).
- **H** summons the shade on the back of the paper early (otherwise it appears after 20 s without input). **P** turns the page once the shade is out.
- Carry the candle to light the second lamp, then reach the shade for the third (ending A).
- `?fresh=1` clears the stored scar. The reduced motion button (or the OS setting) switches to crossfades, no lag, no drift.

More detail, query parameters for stills, and known limits: [rewrite-book-shadow/README.md](rewrite-book-shadow/README.md).

## Tests

With the server running on :8000:

```
node tests/flow-bs.mjs
```

It drives headless Chromium through Playwright and prints assertions, with the last run logged in `docs/test-log-bs.txt`. Screenshots and the recorded run are in `docs/screenshots/` and `docs/video/`.

## How Kiro was used

- **Spec-driven development:** `.kiro/specs/three-lamps/` holds `requirements.md`, `design.md` and `tasks.md` for the Three Lamps script. The implementation and `tests/flow-bs.mjs` follow those files.
- **Steering:** `.kiro/steering/book-shadow.md` holds the project conventions (full-width Chinese punctuation, no em dashes, run the server and tests in one shell call, reduced motion rules, 375 px layout).
- **Hooks:** `.kiro/hooks/check-bs-js.kiro.hook` runs `node --check` on `rewrite-book-shadow/*.js` when one is saved. See `.kiro/hooks/README.md`.

## License

MIT, see [LICENSE](LICENSE).

---

## 中文简介

这是一本线装书加皮影舞台的互动小品，剧本《三盏灯》。按住事实句（或空格）落笔，烛光透纸，纸纤维里的皮影随之改写。

运行：在仓库根目录执行 `python3 -m http.server 8000`，打开 http://localhost:8000/rewrite-book-shadow/index.html ，根路径会自动跳转。无需构建。

操作：按住事实句或空格落笔；C 对照旧世界；Z 撤回；H 提前看纸背；P 翻页；`?fresh=1` 清除残痕；可开启「减少动效」。测试：先起 :8000，再运行 `node tests/flow-bs.mjs`。

Kiro 的用法：spec（`.kiro/specs/three-lamps/`）、steering（`.kiro/steering/book-shadow.md`）、hooks（`.kiro/hooks/`）。许可证 MIT。
