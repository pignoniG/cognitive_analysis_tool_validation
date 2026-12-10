// The texts shown on the field (everything else is spoken): the calibration's instructions, on the idle gray before the
// operator starts a session that opens with the calibration, and its end message, over the first seconds of the baseline
// (in the 30 s the analysis leaves out for the pupil to recover). `{minutes}` is the calibration's length, rounded.

export const TEXTS = {
  it: {
    calibration_intro: [
      "Ora facciamo la calibrazione.",
      "",
      "Quando parte, comparirà un pallino: seguilo con lo sguardo.",
      "Poi lo schermo cambierà luminosità e colore:",
      "tieni lo sguardo al centro e cerca di non chiudere gli occhi.",
      "",
      "Dura circa {minutes} minuti; ti avviseremo quando è finita.",
    ],
    calibration_end: [
      "Calibrazione terminata.",
      "",
      "Ora riposa e guarda davanti a te: il compito inizierà tra poco.",
    ],
  },
  en: {
    calibration_intro: [
      "We will now do the calibration.",
      "",
      "When it starts, a dot will appear: follow it with your eyes.",
      "Then the screen will change brightness and colour:",
      "keep your eyes on the centre and try not to close them.",
      "",
      "It takes about {minutes} minutes; we will tell you when it is over.",
    ],
    calibration_end: [
      "Calibration finished.",
      "",
      "Now rest and look ahead: the task will start shortly.",
    ],
  },
};

/** The lines of text `id` in `language` (Italian when there is no such language), `{minutes}` filled in. */
export function textLines(id, language, { minutes = null } = {}) {
  const lines = (TEXTS[language] ?? TEXTS.it)[id];
  if (!lines) return null;
  return lines.map((l) => l.replace("{minutes}", minutes ?? "?"));
}
