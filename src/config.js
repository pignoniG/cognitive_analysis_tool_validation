// The session's parameters, as in docs/design.md. Times are in seconds, sizes in degrees of visual angle.

export const APP_VERSION = "0.1.0";

export const SESSION = {
  baseline: 90,         // rest before the first instruction: about 30 s for the pupil to recover from the calibration's last step, then 60 s of reference
  instruction: 10,      // spoken instruction before each block
  block: 210,           // one n-back block: the 60 s gray reference and five 30 s field steps
  rest: 20,             // between a block and the next instruction
  gazeIntro: 8,         // the announcement before the second gaze check (its text and phrase; the gaze check's tone follows)
  finalRest: 60,
  levels: [0, 1, 2],    // n of the n-back
  rounds: 2,            // two halves, each one permutation of the levels: every level twice, once per half
};

// The calibration is the calibration presenter's default sequence (docs/calibration-tool of cwtool), played at the start
// of the same recording, so one recording holds the calibration and the validation. From November 2026 it is the
// time-course calibration (cwtool.calibration.TIME_COURSE): no black, dimming after moderate and after bright light, colours
// after a gray of the same luminance (cwtool open issue 57). It is the only calibration sequence; the full calibration of
// the first run (P01) is in that run's file.
export const CALIBRATION = {
  leadIn: 5,            // s of neutral gray before the first step, as the presenter's default
  leadGray: 128,
  presetSeed: "calibration",   // the seed of the preset order (cwtool.calibration.PRESET_SEED)
  // [label, [r, g, b], seconds, linked] in the design's order (cwtool.calibration.TIME_COURSE_ITEMS); a linked
  // step moves with the one before it when the order is scrambled, so each probe keeps its context
  items: [
    ["Gray 12", [12, 12, 12], 14, false], ["Gray 24", [24, 24, 24], 12, false], ["Gray 40", [40, 40, 40], 10, false],
    ["Gray 64", [64, 64, 64], 9, false], ["Gray 96", [96, 96, 96], 8, false], ["Gray 140", [140, 140, 140], 7, false],
    ["Gray 196", [196, 196, 196], 6, false], ["Gray 255", [255, 255, 255], 8, false],
    ["Gray 128 (before dim)", [128, 128, 128], 7, false], ["Gray 24 (after moderate)", [24, 24, 24], 15, true],
    ["Gray 96 (before dim)", [96, 96, 96], 6, false], ["Gray 12 (after moderate)", [12, 12, 12], 16, true],
    ["Gray 255 (before dim)", [255, 255, 255], 6, false], ["Gray 24 (after bright)", [24, 24, 24], 18, true],
    ["Blue 255 (before dim)", [0, 0, 255], 7, false], ["Gray 12 (after blue)", [12, 12, 12], 20, true],
    ["Gray 60 (as Red 128)", [60, 60, 60], 8, false], ["Red 128", [128, 0, 0], 8, true],
    ["Gray 110 (as Green 128)", [110, 110, 110], 7, false], ["Green 128", [0, 128, 0], 9, true],
    ["Gray 33 (as Blue 128)", [33, 33, 33], 9, false], ["Blue 128", [0, 0, 128], 8, true],
    ["Gray 127 (as Red 255)", [127, 127, 127], 8, false], ["Red 255", [255, 0, 0], 7, true],
    ["Gray 220 (as Green 255)", [220, 220, 220], 7, false], ["Green 255", [0, 255, 0], 8, true],
    ["Gray 76 (as Blue 255)", [76, 76, 76], 8, false], ["Blue 255", [0, 0, 255], 9, true],
    ["Gray 64 (repeat)", [64, 64, 64], 9, false], ["Gray 196 (repeat)", [196, 196, 196], 7, false],
  ],
};

// The n-back practice, a separate part of the page done before the recording (outside the headset): each level
// once with a feedback sound on every press.
// The design has no practice (the instruction before each block is enough); the page keeps it for rehearsing the task.
export const PRACTICE = {
  levels: [0, 1, 2],
  items: 20,            // per level (50 s)
  instruction: 10,
  end: 5,               // s after the last block
  lures: 2,             // per 1- and 2-back block
};

export const NBACK = {
  soa: 2.5,             // one digit every 2.5 s, so 84 items per block
  digits: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  targetShare: 1 / 3,   // 28 targets in 84 items, at every level
  lures: 8,             // per 1- and 2-back block (about one item in ten): the digit n-1 or n+1 back, not n (for 1-back, 2 back); none in 0-back
  maxTargetRun: 2,      // no more than two targets in a row
};

// The visual sequence (Group Fields): each block is a 60 s gray reference step, at a seeded position among five 30 s
// field steps. A load level gets one grayscale block (five of the eight gray levels) and one colour block (the set's
// gray and four hues at its luminance); the colour sets are dim (gray 76) and bright (gray 182), each once, the third
// colour block either. Everything outside the blocks (baseline, instructions, rests, gaze check, final rest) is gray 128.
export const VISUAL = {
  idle: 128,
  reference: { level: 128, duration: 60, settle: 30 },   // only the second half of the reference is analysed
  step: { duration: 30, settle: 10, count: 5 },          // the first 10 s of a field step are left out
  grays: [0, 36, 73, 109, 146, 182, 219, 255],           // the calibration's gray levels (Eckert et al. 2022)
  colour: { sets: ["dim", "bright"], hues: ["red", "green", "blue", "yellow", "cyan", "magenta"], perBlock: 4 },
  // the panoramas of Group Scenes (assets/scenes/manifest.json), not used by the Fields sequence
  scenes: { ids: ["night", "indoor", "overcast", "bright"] },
};

// The gaze check at the start of the calibration, right after the lead-in (as the calibration presenter's): the fixation point, larger and with a
// white centre, through 9 places on the lead-in gray, the centre first; a place is a direction from the eye, at most
// azDeg × elDeg at the grid's edges (less on a monitor too small for it). The run file logs each place, so cwtool can
// check that the gaze lands on it in the video and propose an offset.
export const GAZE_CHECK = {
  on: true,
  points: [[0, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]],   // u right, v down
  // in the headset the grid's edges are azDeg and elDeg from straight ahead, fixed to the head; on a monitor they are
  // screenShare of the screen from its centre, as in the calibration presenter (its GAZE_SCREEN)
  seconds: 3, azDeg: 15, elDeg: 12, screenShare: 0.35, diameter: 1.6, ring: 0.43, centre: [255, 255, 255], stroke: [0, 0, 0],
  atEnd: true,          // the second check, after the last block (before the final rest)
  // Before the first place: a short tone to call the participant's attention, then cueSeconds of gray with no point, so the
  // pupil's response to the sound is over before the places (and long before the light steps, which the fits use).
  cueSeconds: 1, cueHz: 880, cueLength: 0.2,
};

// The texts on the field (src/texts.js): the calibration's instructions before Start; the calibration's end message and
// the final rest's text over the first endSeconds of the baseline and of the final rest; the instruction and the rest
// texts over their whole phases; the end text after the session. Head-locked in the headset, centred on the monitor;
// widthDeg wide at most (less on a monitor too narrow for it), light on the gray.
export const TEXT = {
  endSeconds: 10,
  widthDeg: 40,
  lineDeg: 1.6,         // the height of a line, deg
  colour: [235, 235, 235],
};
