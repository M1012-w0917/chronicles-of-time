# 灰堡户册 · steering

Applies to `rewrite-v2/` (PR #6, branch `feat/rewrite-v2-diorama`).

## Premise

老史官沈砚亲手写下「灰堡建城，三十二人随行」。玩家把这一句改成「无人至灰堡」，三十二人折进纸里，只有沈砚折不进去：他是这句话的原笔者。他站在空城上，一个一个点名，点到玩家。

## Book rule and cost

- Book rule: 凡改一事，不改最初写下它的人。Never state it on screen. "Who did not fold" tells it.
- Cost: 书取走你在书外的位置。After the hold the player is recorded in the roll (count goes to two).

## Tone rules

- Chinese text uses full-width punctuation (，。：；“”).
- Use only the inscriptions in the spec. Do not add plot or lore.
- Do not name the pen or give it a backstory. Only the red ring under it is allowed.
- Every Chinese string has an English caption in the DOM. The sandbox has no CJK font, so verify Chinese through the DOM.
- The inscription 既已写下，便将如此。 / So it is written, so it shall be. appears only at the instant a hold completes.

## Five acts

1. 户册: old city, Shen Yan seated at his study facing the page with a pen, footer 册载：三十三人.
2. 落笔: hold to write, buildings press into the page, one paper person folds per count, footer counts down to 一人.
3. 空城: stones, paper grass, crease figures stay, Shen Yan faces away. No text, hold about 3 s.
4. 点名: Shen Yan turns (about 1.8 s), red ring opens, margin note 他记得三十二个名字，一个不少。, then after about 8 s the roll call: 32 pulses, one crease figure lit each time.
5. 记入: Shen Yan points at the pen, a red ring opens under the pen, footer 册载：二人, last margin line 其一，执笔者。

## Endings and reveal

- A (do nothing): footer stays 二人, everything holds still.
- B (Z): city rises, footer 册载：三十四人, a red-hat paper figure stands at the plaza centre facing away, Shen Yan faces the camera, margin note 多了一人。 / One too many. The residue persists across reload and cannot be undone by a second Z.
- Reveal (hold C): the old city, Shen Yan writing at his desk beside the 灰 glyph. Release returns to the new world.

## Performance rule

About 400 3D layers. Drive the roll call with CSS variables on the world (one `--pulse`, one lit `.imp` at a time). No per-figure animations or transitions. The 1-minute demo video must be recorded in a real-GPU browser.

## Repo rules

- Do not touch the root-level original book or `main`.
- `LICENSE` and `.kiro/` are tracked. Never list them in a `.gitignore`.
