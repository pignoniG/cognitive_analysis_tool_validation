import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { TEXTS, SPOKEN, ruleSpoken, ruleLines, textLines } from "../src/texts.js";
import { makePlan } from "../src/plan.js";
import { audioCues } from "../src/task.js";
import { TEXT } from "../src/config.js";

const manifest = (lang) => JSON.parse(readFileSync(new URL(`../assets/audio/${lang}/manifest.json`, import.meta.url))).clips;

test("the clips say what src/texts.js says (regenerate with tools/make_audio.py after changing a sentence)", () => {
  for (const lang of ["it", "en"]) {
    const m = manifest(lang);
    for (const [id, text] of Object.entries(SPOKEN[lang])) assert.equal(m[id]?.text, text, `${lang} ${id}`);
    for (const level of [1, 2, 3]) assert.equal(m[`back_${level}`].text, ruleSpoken(level, lang), `${lang} back_${level}`);
    for (let d = 1; d <= 9; d++) assert.equal(m[`back_0_${d}`].text, ruleSpoken(0, lang, d), `${lang} back_0_${d}`);
  }
});

test("every text of a session is filled in, in both languages and both modes", () => {
  for (const mode of ["vr", "screen"]) {
    const plan = makePlan("DBL001", { mode });
    const texted = plan.visual.steps.filter((s) => s.text);
    // the baseline's and the final rest's first seconds, the six instructions, the five rests, the announcement
    assert.deepEqual(texted.map((s) => s.text).filter((t, i, a) => a.indexOf(t) === i),
      ["calibration_end", "instruction", "block_end", "gaze_intro", "final_rest"]);
    assert.equal(texted.filter((s) => s.text === "instruction").length, 6);
    assert.deepEqual(texted.filter((s) => s.text === "block_end").map((s) => s.textArgs.block), [1, 2, 3, 4, 5]);
    assert.ok(texted.filter((s) => ["calibration_end", "final_rest"].includes(s.text)).every((s) => s.duration === TEXT.endSeconds));
    // no text over a block or the gaze check
    assert.ok(texted.every((s) => s.type === "constant"));
    for (const lang of ["it", "en", "xx"]) {
      const all = [...texted.map((s) => textLines(s.text, lang, { ...s.textArgs, mode, minutes: 5 })),
        textLines("calibration_intro", lang, { minutes: 5 }), textLines("session_end", lang, { mode })];
      for (const lines of all) assert.ok(lines.every((l) => !/[{}?]/.test(l)), `${lang} ${mode}: ${lines.join(" / ")}`);
    }
    // the instruction shows its block and the rule the voice reads, the 0-back's digit named
    const i0 = texted.find((s) => s.text === "instruction" && s.textArgs.level === 0);
    const b0 = plan.blocks.find((b) => b.block === i0.textArgs.block);
    const lines = textLines("instruction", "it", i0.textArgs);
    assert.equal(lines[0], `Blocco ${b0.block} di 6`);
    assert.equal(lines.slice(2).join(" "), ruleSpoken(0, "it", b0.targetDigit));
    assert.equal(manifest("it")[`back_0_${b0.targetDigit}`].text, lines.slice(2).join(" "));
  }
  assert.ok(textLines("session_end", "it", { mode: "screen" }).some((l) => l.includes("gli occhiali")));
  assert.ok(textLines("session_end", "en", { mode: "vr" }).some((l) => l.includes("the headset")));
  assert.deepEqual(Object.keys(TEXTS.it), Object.keys(TEXTS.en));
  assert.equal(ruleLines(9, "it"), null);
});

test("each phase opens with its own phrase; the calibration opens silent", () => {
  const ids = (plan) => audioCues(plan).filter((c) => c.kind === "phrase").map((c) => `${c.phase}:${c.id}`);
  const withCal = ids(makePlan("DBL001"));
  assert.ok(!withCal.some((c) => c.startsWith("Calibration:")));
  assert.equal(withCal[0], "Baseline:calibration_end");
  assert.ok(withCal.includes("Gaze check announcement:gaze_intro") && withCal.includes("Final rest:final_rest"));
  assert.equal(withCal.filter((c) => c === "Rest:block_end").length, 5);
  assert.equal(withCal.at(-1), "Final rest:end");
  assert.equal(ids(makePlan("DBL001", { calibration: false }))[0], "Baseline:rest");
});
