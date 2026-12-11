import { test } from "node:test";
import assert from "node:assert/strict";

import { rngFrom, stream } from "../src/rng.js";
import { COLOUR_SETS, nominalY, GRAY_LEVELS } from "../src/colour.js";
import { SESSION, VISUAL, NBACK, GAZE_CHECK } from "../src/config.js";
import { loadOrder, loadTimeline, totalDuration } from "../src/load.js";
import { visualTimeline } from "../src/visual.js";
import { makePlan } from "../src/plan.js";
import { nbackBlock, isTarget, isLure, score } from "../src/nback.js";

const SEEDS = Array.from({ length: 40 }, (_, i) => `DBL${String(i + 1).padStart(3, "0")}`);
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test("seeding matches the calibration presenter", () => {
  // the first values the calibration presenter's rngFrom("P01") gives (checked against its code, October 2026)
  const r = rngFrom("P01");
  assert.deepEqual([r(), r(), r()], [0.47567072231322527, 0.05652470630593598, 0.8403677365276963]);
  assert.notEqual(stream("P01", "load")(), stream("P01", "visual")());
});

test("equal-luminance sets: dim at full blue, bright at gray 182 (red, blue and magenta paler)", () => {
  const dim = COLOUR_SETS.dim.colours, bright = COLOUR_SETS.bright.colours;
  assert.deepEqual(dim, { gray: [76, 76, 76], red: [158, 0, 0], green: [0, 89, 0], blue: [0, 0, 255],
    yellow: [79, 79, 0], cyan: [0, 85, 85], magenta: [138, 0, 138] });
  assert.deepEqual(bright, { gray: [182, 182, 182], red: [255, 154, 154], green: [0, 211, 0], blue: [175, 175, 255],
    yellow: [188, 188, 0], cyan: [0, 203, 203], magenta: [255, 138, 255] });
  assert.deepEqual(COLOUR_SETS.dim.paler, []);
  assert.deepEqual(COLOUR_SETS.bright.paler, ["red", "blue", "magenta"]);
  assert.equal(COLOUR_SETS.bright.Y, nominalY([182, 182, 182]));
  // 8-bit rounding keeps every colour within 2 % of the set's luminance
  for (const set of Object.values(COLOUR_SETS))
    for (const rgb of Object.values(set.colours)) assert.ok(Math.abs(nominalY(rgb) / set.Y - 1) < 0.02, String(rgb));
});

const GAZE_S = GAZE_CHECK.cueSeconds + GAZE_CHECK.points.length * GAZE_CHECK.seconds;

test("load timeline: six blocks of 3.5 min, each level once per half, the gaze check before the final rest", () => {
  assert.equal(GAZE_S, 28);
  for (const seed of SEEDS) {
    const rounds = loadOrder(seed);
    assert.equal(rounds.length, 2);
    for (const r of rounds) assert.deepEqual([...r].sort(), [0, 1, 2]);
    assert.notEqual(rounds[1][0], rounds[0][2], seed);
    const phases = loadTimeline(seed);
    // 90 s baseline, 6 × (10 s instruction + 210 s), 5 rests of 20 s, the 8 s announcement, the gaze check, 60 s final rest
    assert.equal(totalDuration(phases), 90 + 6 * 220 + 5 * 20 + 8 + GAZE_S + 60);
    const blocks = phases.filter((p) => p.kind === "block");
    assert.equal(blocks.length, 6);
    assert.ok(blocks.every((b) => b.duration === 210));
    assert.deepEqual(blocks.map((b) => b.level), rounds.flat());
    phases.forEach((p, i) => { if (i) assert.ok(close(p.start, phases[i - 1].start + phases[i - 1].duration)); });
    phases.forEach((p, i) => { if (p.kind === "block") assert.equal(phases[i - 1].kind, "instruction"); });
    assert.deepEqual(phases.slice(-4).map((p) => p.kind), ["block", "gaze_intro", "gaze", "final"]);
  }
  assert.deepEqual(loadTimeline("DBL007"), loadTimeline("DBL007"));
});

test("visual sequence: every block a 60 s reference among five 30 s steps; one grayscale and one colour block per level", () => {
  const refAt = new Set(), setCount = { dim: 0, bright: 0 };
  for (const seed of SEEDS) {
    const phases = loadTimeline(seed);
    const v = visualTimeline(seed, phases);
    // contiguous over the whole session
    assert.ok(close(v.steps[0].start, 0));
    v.steps.forEach((s, i) => { if (i) assert.ok(close(s.start, v.steps[i - 1].start + v.steps[i - 1].duration), `${seed} step ${i}`); });
    assert.ok(close(v.steps.at(-1).start + v.steps.at(-1).duration, totalDuration(phases)));
    // outside the blocks: gray 128 (the gaze check's points on it)
    for (const s of v.steps.filter((s) => s.segment === 0)) assert.deepEqual(s.field, [128, 128, 128]);
    assert.equal(v.steps.filter((s) => s.gaze).length, 9);
    assert.equal(v.steps.filter((s) => s.cue).length, 1);

    assert.equal(v.blocks.length, 6);
    for (const level of [0, 1, 2]) {
      assert.deepEqual(v.blocks.filter((b) => b.level === level).map((b) => b.kind).sort(), ["colour", "grayscale"], `${seed} ${level}-back`);
    }
    const sets = v.blocks.filter((b) => b.kind === "colour").map((b) => b.set);
    assert.ok(sets.includes("dim") && sets.includes("bright"), `${seed}: ${sets}`);
    for (const s of sets) setCount[s]++;

    for (const b of v.blocks) {
      const own = v.steps.filter((s) => s.segment === b.block);
      const phase = phases.find((p) => p.kind === "block" && p.block === b.block);
      assert.ok(close(own[0].start, phase.start));
      assert.equal(own.length, 6);
      const refs = own.filter((s) => s.type === "reference");
      assert.equal(refs.length, 1);
      assert.equal(refs[0].duration, 60);
      assert.equal(refs[0].settle, 30);
      assert.deepEqual(refs[0].field, [128, 128, 128]);
      assert.equal(own.indexOf(refs[0]) + 1, b.reference_position);
      refAt.add(b.reference_position);
      const fields = own.filter((s) => s.type !== "reference");
      assert.ok(fields.every((s) => s.duration === 30 && s.settle === 10 && s.level === b.level));
      if (b.kind === "grayscale") {
        assert.ok(fields.every((s) => s.type === "gray" && GRAY_LEVELS.includes(s.field[0])));
        assert.equal(new Set(fields.map((s) => s.field[0])).size, 5);
      } else {
        assert.ok(fields.every((s) => s.type === "colour" && s.variant === b.set));
        assert.deepEqual(fields.map((s) => s.field), fields.map((s) => COLOUR_SETS[b.set].colours[s.colour]));
        assert.equal(fields.filter((s) => s.colour === "gray").length, 1);
        assert.equal(new Set(fields.map((s) => s.colour)).size, 5);
      }
    }
  }
  // over the participants the reference takes every position, and both sets come up a third time
  assert.deepEqual([...refAt].sort(), [1, 2, 3, 4, 5, 6]);
  assert.ok(setCount.dim > SEEDS.length && setCount.bright > SEEDS.length, JSON.stringify(setCount));
  assert.deepEqual(visualTimeline("DBL003", loadTimeline("DBL003")), visualTimeline("DBL003", loadTimeline("DBL003")));
  assert.notDeepEqual(visualTimeline("DBL003", loadTimeline("DBL003")).blocks, visualTimeline("DBL004", loadTimeline("DBL004")).blocks);
});

test("the plan lasts 32 min with the calibration, and the n-back has 84 items per block", () => {
  const p = makePlan("DBL001");
  assert.ok(close(totalDuration(p.phases) / 60, 32, 1e-3));
  assert.ok(p.blocks.every((b) => b.items.length === 84));
  assert.ok(close(p.visual.steps.at(-1).start + p.visual.steps.at(-1).duration, totalDuration(p.phases)));
  assert.ok(p.visual.blocks.every((b, i) => close(b.start, p.blocks[i].start)));
});

test("n-back blocks have exact targets and lures, by the definition", () => {
  const items = SESSION.block / NBACK.soa;
  for (const seed of SEEDS) {
    for (const n of SESSION.levels) {
      const b = nbackBlock(seed, n + 1, n, items);
      const digits = b.items.map((x) => x.digit);
      assert.equal(digits.length, 84);
      assert.equal(b.items.filter((x) => x.target).length, 28);
      assert.equal(b.items.filter((x) => x.lure).length, n >= 1 ? NBACK.lures : 0);
      b.items.forEach((x, i) => {
        assert.equal(isTarget(digits, i, n, b.targetDigit), x.target, `${seed} ${n}-back item ${i}`);
        assert.equal(isLure(digits, i, n), x.lure, `${seed} ${n}-back lure ${i}`);
        assert.ok(NBACK.digits.includes(x.digit));
      });
      for (let i = 0, run = 0; i < digits.length; i++) {
        run = b.items[i].target ? run + 1 : 0;
        assert.ok(run <= NBACK.maxTargetRun);
      }
      if (n > 0) assert.ok(b.items.slice(0, n).every((x) => !x.target));
    }
    // 0-back: a new target digit in each block, drawn per block
  }
  const digits = new Set(SEEDS.map((seed) => nbackBlock(seed, 3, 0, 84).targetDigit));
  assert.ok(digits.size > 5);
});

test("scores: counts, d′ and median RT", () => {
  const items = [
    { target: true, rt: 500 }, { target: true, rt: 700 }, { target: true, rt: null },
    { target: false, rt: null }, { target: false, rt: 400 }, { target: false, rt: null },
  ];
  const s = score(items);
  assert.deepEqual([s.hit, s.miss, s.false_alarm, s.correct_rejection], [2, 1, 1, 2]);
  assert.equal(s.medianRt, 600);
  // hit rate 2.5/4 and false alarms 1.5/4 with the log-linear correction: d′ = 2 · z(0.625)
  assert.ok(close(s.dprime, 2 * 0.31863936396437515, 1e-6));
  assert.ok(Number.isFinite(score([{ target: true, rt: 1 }, { target: false, rt: null }]).dprime));
});
