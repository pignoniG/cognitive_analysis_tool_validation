// Every text of a session, written and spoken (December 2026, the Deep Blue team's calibration texts and the rest
// redrafted with them). The written texts are drawn on the field (src/stage.js); the spoken ones are the clips of
// assets/audio/<language>/ (tools/make_audio.py has the same sentences: tests/texts.test.js checks that the clips'
// texts are these).
//
// Written, in the session's order:
//   calibration_intro  on the idle gray before Start, when the session opens with the calibration
//   calibration_end    over the first TEXT.endSeconds of the baseline, after the calibration
//   instruction        over each 10 s instruction: the block's number and the rule the voice reads
//   block_end          over each 20 s rest between blocks: the block just finished and how many there are
//   gaze_intro         over the announcement before the second gaze check
//   final_rest         over the first TEXT.endSeconds of the final rest
//   session_end        on the gray once a session has ended (completed), until the next setup
// Placeholders: {minutes} (the calibration's length, whole minutes), {block}, {blocks}, {device} (the headset or the
// glasses). A text is a list of lines: the field has no wrapping, so a line too long for the width is drawn smaller.

export const DIGIT_WORDS = {
  it: ["uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove"],
  en: ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"],
};

/** The rule of each level, as lines; the voice reads them joined by spaces. `{digit}`: the 0-back's target. */
export const RULES = {
  it: {
    0: ["Zero indietro.", "Premi il pulsante quando senti il numero {digit}."],
    1: ["Uno indietro.", "Premi il pulsante quando il numero", "è uguale a quello appena prima."],
    2: ["Due indietro.", "Premi il pulsante quando il numero", "è uguale a quello di due numeri prima."],
    3: ["Tre indietro.", "Premi il pulsante quando il numero", "è uguale a quello di tre numeri prima."],
  },
  en: {
    0: ["Zero back.", "Press the button when you hear the number {digit}."],
    1: ["One back.", "Press the button when the number", "is the same as the one just before."],
    2: ["Two back.", "Press the button when the number", "is the same as the one two numbers before."],
    3: ["Three back.", "Press the button when the number", "is the same as the one three numbers before."],
  },
};

/** The spoken phrases other than the rules and the digits: clip id -> sentence. */
export const SPOKEN = {
  it: {
    rest: "Riposo.",                                    // the baseline of a session without the calibration
    calibration_end: "Calibrazione completata.",
    block_end: "Blocco terminato.",
    gaze_intro: "Segui il pallino con lo sguardo.",
    final_rest: "Ultima parte.",
    start: "Via!",
    end: "L'esperimento è terminato. Grazie!",
    practice_end: "Prova terminata.",
  },
  en: {
    rest: "Rest.",
    calibration_end: "Calibration complete.",
    block_end: "Block finished.",
    gaze_intro: "Follow the dot with your eyes.",
    final_rest: "Last part.",
    start: "Go!",
    end: "The experiment is over. Thank you!",
    practice_end: "Practice finished.",
  },
};

export const TEXTS = {
  it: {
    calibration_intro: [
      "Ora inizieremo la calibrazione.",
      "",
      "Comparirà un pallino sullo schermo: seguilo con lo sguardo.",
      "",
      "Successivamente, lo schermo cambierà luminosità e colore.",
      "Mantieni lo sguardo al centro dello schermo",
      "e cerca di tenere gli occhi aperti.",
      "",
      "La calibrazione durerà circa {minutes} minuti.",
      "Ti avviseremo quando sarà terminata.",
    ],
    calibration_end: [
      "Calibrazione completata.",
      "",
      "Ora rilassati. Il compito inizierà tra poco.",
    ],
    instruction: ["Blocco {block} di {blocks}", ""],          // then the rule
    block_end: [
      "Blocco terminato ({block} di {blocks}).",
      "",
      "Riposati: il prossimo blocco inizierà tra poco.",
    ],
    gaze_intro: [
      "Blocchi terminati.",
      "",
      "Tra poco comparirà un pallino: seguilo con lo sguardo.",
    ],
    final_rest: [
      "Ultima parte: rilassati e tieni lo sguardo",
      "al centro per un minuto.",
    ],
    session_end: [
      "L'esperimento è terminato. Grazie!",
      "",
      "Attendi: ti aiuteremo a togliere {device}.",
    ],
    device: { vr: "il visore", screen: "gli occhiali" },
  },
  en: {
    calibration_intro: [
      "We will now begin the calibration.",
      "",
      "A dot will appear on the screen: follow it with your eyes.",
      "",
      "The screen will then change in brightness and colour.",
      "Keep your gaze at the centre of the screen",
      "and try to keep your eyes open.",
      "",
      "The calibration will take approximately {minutes} minutes.",
      "We will let you know when it is complete.",
    ],
    calibration_end: [
      "Calibration complete.",
      "",
      "Now relax. The task will begin shortly.",
    ],
    instruction: ["Block {block} of {blocks}", ""],
    block_end: [
      "Block finished ({block} of {blocks}).",
      "",
      "Rest: the next block will begin shortly.",
    ],
    gaze_intro: [
      "All blocks finished.",
      "",
      "A dot will appear shortly: follow it with your eyes.",
    ],
    final_rest: [
      "Last part: relax and keep your gaze",
      "at the centre for one minute.",
    ],
    session_end: [
      "The experiment is over. Thank you!",
      "",
      "Please wait: we will help you take off {device}.",
    ],
    device: { vr: "the headset", screen: "the glasses" },
  },
};

const lang = (language) => (TEXTS[language] ? language : "it");

/** The rule of level `level` as lines, the 0-back's `digit` (1–9) named. */
export function ruleLines(level, language, digit = null) {
  const l = lang(language);
  const word = digit ? DIGIT_WORDS[l][digit - 1] : "?";
  return RULES[l][level]?.map((s) => s.replace("{digit}", word)) ?? null;
}

/** The sentence the voice reads for the rule of `level`. */
export const ruleSpoken = (level, language, digit = null) => ruleLines(level, language, digit)?.join(" ") ?? null;

/**
 * The lines of text `id` in `language` (Italian when there is no such language), placeholders filled in.
 * `args`: `{ minutes, block, blocks, level, digit, mode }`; the instruction needs `level` (and `digit` for 0-back).
 */
export function textLines(id, language, { minutes = null, block = null, blocks = null, level = null, digit = null, mode = "vr" } = {}) {
  const t = TEXTS[lang(language)];
  let lines = t[id];
  if (!Array.isArray(lines)) return null;
  if (id === "instruction") lines = [...lines, ...(ruleLines(level, language, digit) ?? [])];
  const fill = { minutes, block, blocks, device: t.device[mode] ?? t.device.vr };
  return lines.map((l) => l.replace(/\{(\w+)\}/g, (m, k) => (k in fill ? fill[k] ?? "?" : m)));
}
