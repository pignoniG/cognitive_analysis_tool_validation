// The load timeline: baseline, then the n-back blocks (each after a spoken instruction, with rests between), then the
// announcement of the second gaze check, the gaze check and a final rest. The order of the levels is two seeded permutations (the two halves), the second
// not starting with the level that ended the first.

import { SESSION, GAZE_CHECK } from "./config.js";
import { stream, shuffle } from "./rng.js";

export const blockLabel = (n) => `${n}-back`;

/** The block order for `seed`: one array of levels per round. */
export function loadOrder(seed, cfg = SESSION) {
  const rng = stream(seed, "load");
  const rounds = [];
  for (let r = 0; r < cfg.rounds; r++) {
    let order = shuffle(cfg.levels, rng);
    const prev = rounds.at(-1)?.at(-1);
    for (let tries = 0; prev !== undefined && order[0] === prev && tries < 100; tries++) order = shuffle(cfg.levels, rng);
    rounds.push(order);
  }
  return rounds;
}

/**
 * The planned phases for `seed`, contiguous from 0: `{ label, kind, start, duration, level?, block?, round? }`.
 * `kind` is baseline, instruction, block, rest, gaze_intro, gaze or final; `level` is the n of the block an instruction or block
 * belongs to; `block` numbers the blocks from 1.
 */
export function loadTimeline(seed, cfg = SESSION, gc = GAZE_CHECK) {
  const phases = [];
  let t = 0;
  const add = (label, kind, duration, extra = {}) => { phases.push({ label, kind, start: t, duration, ...extra }); t += duration; };
  add("Baseline", "baseline", cfg.baseline);
  let block = 0;
  loadOrder(seed, cfg).forEach((round, r) => round.forEach((level) => {
    if (block > 0) add("Rest", "rest", cfg.rest);
    block++;
    add("Instruction", "instruction", cfg.instruction, { level, block, round: r + 1 });
    add(blockLabel(level), "block", cfg.block, { level, block, round: r + 1 });
  }));
  if (gc.atEnd) {
    add("Gaze check announcement", "gaze_intro", cfg.gazeIntro);
    add("Gaze check", "gaze", gazeCheckLength(gc));
  }
  add("Final rest", "final", cfg.finalRest);
  return phases;
}

/** The gaze check's length: the tone and its gray, then the places. */
export const gazeCheckLength = (gc = GAZE_CHECK) => gc.cueSeconds + gc.points.length * gc.seconds;

export const totalDuration = (phases) => phases.reduce((s, p) => s + p.duration, 0);
