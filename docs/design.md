# Validation task: design

The design of **Group Fields**, as reworked in December 2026 after the Quest pilots (DBL01 to DBL04) and the
discussion with Debora Zanatto and Luca (the protocol document `validation-design-rework_tracked.docx` holds the
hypotheses, the analysis and the sample size; [design-rework.md](design-rework.md) is the first proposal). This page
describes what the presenter shows, in what order, and what it writes. **Group Scenes** (natural scenes, free viewing,
exploratory, later) is not built yet: the stage still draws panoramas, but no plan uses them.

## Purpose

Data for the validation section of the cwtool 2.0 paper: a known, graded cognitive load (auditory n-back, 0- to
2-back), delivered while the light reaching the eye changes in known ways, so the analysis can show that ΔPD follows the
load and not the light. Recorded at Deep Blue with a Meta Quest 3 and Pupil Labs Neon, and at UNIBO with the Varjo XR-4
(analysed separately at first). Heart rate (HRV) can be recorded in the same sessions.

What changes from the October 2026 design:

| October 2026 | December 2026 | Why |
|---|---|---|
| 1- to 3-back, 2.5 min blocks | 0- to 2-back, 3.5 min blocks, each level twice | the pilots' 3-back blocks were given up on (hit rates down to 20 %); 0-back gives a low-load task level matched in sounds and presses |
| The visual timeline ran independently of the blocks, in 24–36 s segments | The visual sequence is locked to the blocks: in each, a 60 s gray reference and five 30 s field steps | every block carries its own reference, so a field step is compared with a reference under the same load, minutes apart at most |
| Visual sets A (solid colours) and B (circle size), natural scenes in both | Grayscale and colour blocks only; circle sizes dropped; scenes in a separate study | the scenes raised ΔPD more than the load (cwtool open issue 68) and the targets tested a part of the model better done on the scenes |
| Fixation point always shown | No fixation marker, free gaze; a second gaze check after the last block | the field is uniform, so where the eye looks does not change the light; the end check measures the gaze offset again |
| Practice before the recording | No practice: the spoken instruction before each block | the practice added minutes before the headset and did not stop the first block being the worst |

## Session

A participant code is a site prefix and a number (`DBL001`, `UNI001`, …). It seeds everything the session draws.

### Setup (not counted)

1. Device setup and the eye tracker's calibration. In the Quest, **hand tracking off** (a pinch would count as a press:
   open issue 12); the control page warns when the headset reports a tracked hand.
2. Display check (on a monitor: screen size and viewing distance).

### Before the session, in the same recording

**Calibration** (5 min 14 s, its gaze check included; optional, on by default): cwtool's *time-course calibration*
(`cwtool.calibration.TIME_COURSE`), ported exactly: 30 full-field steps of 281 s after a 5 s gray lead-in and the gaze
check, scrambled by the participant code as in the calibration presenter (`cwtool.calibration.scrambled(TIME_COURSE,
code)`). It is saved as `calibration_run_*.csv` in the presenter's run format. No fixation point is shown (as in the
standalone presenter; until December 2026 this tool showed one).

**The texts** (December 2026; the calibration's are the Deep Blue team's, the rest drafted with them and approved on 11
December; `src/texts.js`, in the session's language): light gray (235) on the gray, at most 40° wide, lines 1.6° high,
fixed to the head in the headset. None is shown over a block or a gaze check.

| When | Written | Spoken |
|---|---|---|
| Before Start (with the calibration) | the calibration's instructions: follow the dot; then the field changes brightness and colour, keep the gaze at the centre and the eyes open; it takes about *N* minutes (the calibration's length, whole minutes) and its end is announced | nothing (the calibration opens silent) |
| First 10 s of the baseline (after the calibration) | Calibration complete. Now relax. The task will begin shortly. | Calibration complete. |
| Each instruction (10 s) | Block *k* of 6, then the rule the voice reads | the rule, then "Go!" |
| Each rest (20 s) | Block finished (*k* of 6). Rest: the next block will begin shortly. | Block finished. |
| Gaze check announcement (8 s) | All blocks finished. A dot will appear shortly: follow it with your eyes. | Follow the dot with your eyes. |
| First 10 s of the final rest | Last part: relax and keep your gaze at the centre for one minute. | Last part. |
| After a completed session, until the next setup | The experiment is over. Thank you! Please wait: we will help you take off the headset (the glasses, on a monitor). | The experiment is over. Thank you! (2.5 s before the end) |

The instructions before Start stay until the operator starts the session, so the reading time is the participant's and the
recording is unchanged. The baseline's and the final rest's texts are steps of their own in `visual_log.csv` (colours
`Baseline (calibration end message)` and `Final rest (text)`), on the same gray: the baseline's lie inside the 30 s the
analysis leaves out for the pupil to recover. A session without the calibration opens its baseline with "Rest." and no
text.

**Gaze check** (28 s, right after the lead-in): a tone (880 Hz, 0.2 s), 1 s of gray, then a point 1.6° across (white
centre, black ring) through 9 places, 3 s each, the centre first: in the headset ±15° × ±12° from straight ahead, fixed
to the head; on a monitor ±0.35 of the screen from its centre. The run file logs each place, so cwtool can check the
gaze against the point and propose an offset (cwtool open issue 61).

### Load timeline (26.8 min)

| Phase | Length | |
|---|---|---|
| Baseline | 90 s | gray 128: about 30 s for the pupil to recover from the calibration, then the reference the compensated ΔPD is aligned on (cwtool's `baseline_events` = `Baseline`) |
| Instruction | 10 s | the next block's number and rule (for 0-back its target digit), written and spoken |
| Block 1 to 3 | 3.5 min each | 0-, 1- and 2-back, in a seeded order (the first half) |
| Rest | 20 s | between blocks, the block just finished written |
| Block 4 to 6 | 3.5 min each | the three levels again, in another seeded order (the second half) |
| Gaze check announcement | 8 s | written and spoken, on gray 128 |
| Gaze check | 28 s | the second gaze check, as at the start, on gray 128 |
| Final rest | 1 min | |

In total 1.5 + 6 × (10 s + 3.5 min) + 5 × 20 s + 8 s + 28 s + 1 min = 26.8 min, and 32.0 min with the calibration.

**Order.** Each half is a permutation of the three levels, seeded by the code (the calibration presenter's
xmur3/mulberry32 seeding). The second half does not start with the level that ended the first.

### Visual sequence

Outside the blocks (baseline, instructions, rests, gaze check, final rest) the field is gray 128. Each block is six
steps, in a seeded order:

- **the reference**, gray 128 for 60 s, at a random position (first to sixth). Only its second half is analysed, so the
  pupil has adapted to it whatever came before;
- **five field steps** of 30 s each; the first 10 s of each are left out of the analysis.

Each load level has one **grayscale block** (five of the eight calibration grays 0, 36, 73, 109, 146, 182, 219, 255, in
random order) and one **colour block** (the colour set's gray and four of the six hues, in random order). Which of a
level's two blocks is the grayscale one is drawn per level. The three colour blocks use the **dim** set, the **bright**
set and one of the two again, in random order.

All of it is drawn at random per participant from the code: nothing is counterbalanced across participants, so the
conditions are balanced only on average (a participant can have all three colour blocks in the first half). The
schedule drawn is shown on the control page, saved in `session.json` (`schedule`) and in `plan_<code>.json`.

There is no fixation marker: the participant looks where they like (the field is uniform). In VR the field moves with
the head, so the participant sees exactly the planned field whatever the head does. The renderer uses no shading or tone
mapping, as in the calibration presenter, so each pixel shows the requested sRGB value.

### Equal-luminance colour sets

Colours are sRGB (0–255); "nominal Y" is the relative luminance on an ideal sRGB display (photopic weights 0.2126,
0.7152, 0.0722 on linearised RGB). Each hue is the most saturated colour of that hue at the set's luminance: its
channels at one level and the others at 0, or, when the hue alone cannot reach the luminance, its channels at full and
the others raised together just enough (mixed with white, so paler).

| Set | Y | Gray | Red | Green | Blue | Yellow | Cyan | Magenta |
|---|---|---|---|---|---|---|---|---|
| Dim | 0.0722 (full blue) | 76 | 158, 0, 0 | 0, 89, 0 | 0, 0, 255 | 79, 79, 0 | 0, 85, 85 | 138, 0, 138 |
| Bright | 0.468 (gray 182) | 182 | 255, 154, 154 *(paler)* | 0, 211, 0 | 175, 175, 255 *(paler)* | 188, 188, 0 | 0, 203, 203 | 255, 138, 255 *(paler)* |

Every colour is within 1 % of its set's luminance after 8-bit rounding. The luminances are nominal, not measured on the
headset; with a display profile they would be recomputed on measured values. The photopic weights predict no pupil
change between the colours of a set; cwtool's fitted per-channel weights (blue in particular, through melanopsin) may
not, and that is what the colour blocks test.

## Cognitive task: auditory n-back

- **Items:** spoken digits 1–9, one every 2.5 s, so 84 items per block.
- **Targets:** 28 per block (one third), at every level.
  - **0-back:** the target is a digit named in the instruction, a new one drawn for each block.
  - **1- and 2-back:** a target is a digit equal to the one *n* items back.
  - In 1- and 2-back, 8 lures per block (about one item in ten): equal to the digit *n* − 1 or *n* + 1 back but not
    *n* (for 1-back, the digit 2 back), so familiarity alone does not work. None in 0-back.
  - No targets in the first *n* items, and no more than two targets in a row.
- **Response:** press on targets only. On screen this is Space, Enter, a presentation clicker (Page Up/Down, the
  arrow keys, B and . are accepted) or any mouse button; in VR it is the controller trigger. Each response is logged
  with its source (`trigger right`, `key Space`, `mouse`, …), and the control page warns when the source changes
  during a session (a second controller, or the keyboard). A press belongs to the
  item being heard: from that item's onset for one item interval (2.5 s). The first press counts, and extra presses
  are logged. A pause inside the window cuts it short; the item is marked *interrupted* and left out of the scores.
- **Scores per block:** hits, misses, false alarms, correct rejections, d′ and median reaction time. They are shown
  on the control window after each block; the participant gets no feedback during the session. A block with d′ below
  0.5 is flagged in the analysis, not excluded (a sensitivity analysis leaves them out).
- **No practice.** The page keeps a practice part (0-, 1- and 2-back, 20 items each, with feedback tones, saved in a
  folder of its own) for rehearsing the task; the design does not use it.
- **Language:** Italian or English, chosen per participant.

### Audio

The audio is generated offline, with open text-to-speech models, by two scripts in the repo:

- **English:** every clip from Kokoro-82M (Apache 2.0), voice **af_heart** (American, female), with
  `tools/make_audio.py`.
- **Italian:** the phrases from Kokoro, voice **im_nicola** (male). Kokoro's Italian voices read single digits
  badly, so the digits come from Chatterbox Multilingual (Resemble AI, MIT), given Kokoro nicola's phrases as the
  voice to imitate, with `tools/make_digits_chatterbox.py`. Chatterbox is random, so each digit has a fixed seed per
  take, and the takes were chosen by listening. When it goes on babbling after a word, everything after the first
  pause longer than 0.3 s is cut. Chatterbox marks its output with an inaudible watermark (Perth), which stays in
  the clips.

Other voices tried, and why they were dropped:

- Piper: it clipped the start and end of single words ("due", "tre", "sei", "five"), mispronounced "sette", "otto"
  and "nine", and garbled "The end. Thank you."
- Kokoro if_sara (Italian), bf_emma and bm_george (British English): judged by listening; af_heart and nicola were
  preferred.

It covers the digits 1–9 and the instruction phrases. Every clip is trimmed so that speech starts at its first
sample, so the onset logged is the onset of speech. All clips are equally loud (−23 dBFS RMS over the speech, peaks
below −1 dBFS), saved as 16-bit WAV, because compressed formats add encoder delay and would shift the onsets. You
judge the quality before the clips are used.

The sentences are those of `src/texts.js` (the tool reads them with Node), so the voice says what the field shows;
a test checks the clips' texts against it.

| Phrase | English | Italiano |
|---|---|---|
| Baseline after the calibration | Calibration complete. | Calibrazione completata. |
| Baseline without the calibration | Rest. | Riposo. |
| 0-back | Zero back. Press the button when you hear the number *five*. | Zero indietro. Premi il pulsante quando senti il numero *cinque*. |
| 1-back | One back. Press the button when the number is the same as the one just before. | Uno indietro. Premi il pulsante quando il numero è uguale a quello appena prima. |
| 2-back | Two back. Press the button when the number is the same as the one two numbers before. | Due indietro. Premi il pulsante quando il numero è uguale a quello di due numeri prima. |
| 3-back (not used) | Three back. Press the button when the number is the same as the one three numbers before. | Tre indietro. Premi il pulsante quando il numero è uguale a quello di tre numeri prima. |
| Start cue | Go! | Via! |
| Rests | Block finished. | Blocco terminato. |
| Gaze check announcement | Follow the dot with your eyes. | Segui il pallino con lo sguardo. |
| Final rest | Last part. | Ultima parte. |
| End | The experiment is over. Thank you! | L'esperimento è terminato. Grazie! |
| End of the practice | Practice finished. | Prova terminata. |

The nine 0-back instructions are synthesised whole, one per target digit, so the digit is spoken with the
sentence's own intonation.

**When the cues play** (on the session clock, which stops while paused):

- each phase's own phrase 0.3 s into the baseline, every rest, the gaze check's announcement and the final rest;
- the next block's instruction 0.3 s into its instruction phase;
- the start cue 1.25 s before the block;
- the digits from the block's start, one every 2.5 s;
- the end phrase 2.5 s before the end of the session.

No clip runs into the next one; this is tested with both languages' clips. Audio is played with the Web Audio API,
scheduled one second ahead. `getOutputTimestamp()` relates the audio clock to the frame clock at the output, so each
clip is scheduled to be *heard* at its time, and its logged onset is when the browser expects it to leave the
output, including its own estimate of the output latency. That estimate, and the latencies the browser reports,
are saved in `session.json`; how accurate it is depends on the audio device (open issue 3).

## Displays and windows

### Glasses: monitor

- **Room:** dark, with the monitor as the only light source.
- **Monitor settings:** fixed brightness. Turn off HDR, automatic brightness, night shift and **local dimming**.
  With local dimming on, a target's luminance would depend on its size.
- **Viewing:** the screen's size and the viewing distance are entered at setup and give pixels per degree; a chin
  rest is recommended (open question 2).
- **Two windows:** the experimenter's **control window** opens a **stimulus window**.
  - In Chrome and Edge, the stimulus window is placed full screen on the chosen display (Window Management API).
    In other browsers the experimenter drags it there and presses **F**.
  - The stimulus window owns the timing and the logging. The control window shows the current phase, time left,
    the current block and visual step, the n-back scores, the response source, dropped frames, and Pause and Abort buttons.

### VR: Meta Quest 3 (Deep Blue) and Varjo XR-4 (UNIBO)

- **Browser:** the page runs in a WebXR browser: on the Varjo computer Chrome or Edge with the Varjo OpenXR runtime; the
  Quest 3 over Link from Chrome on the computer (see [running.md](running.md)). From `localhost` or HTTPS.
- **Control:** the desktop page is the control window, and the headset shows the stimuli.
- **Responses:** the controller trigger; a keyboard works too. Hand tracking off.
- **Pupil data:** the Neon in the Quest (Deep Blue), the Varjo's own eye tracking (UNIBO). The two devices are analysed
  separately at first, and pooled only if a comparison after data collection allows it.

### Photometry

The tool works without a photometer; with one, it can use measured luminance.

- **Display characterisation page:** shows full-field patches (17 gray levels, and red, green and blue at 5 levels
  each), one at a time. The experimenter types the measured cd/m² for each. The page saves a `display_profile.json`
  for that display (one per monitor and one per headset, measured through the lens).
- **With a profile:**
  - every logged step also carries its luminance in cd/m²;
  - the equal-luminance colour sets are recomputed on the measured luminances;
  - the profile's white and black give cwtool's `Lmax` and `Lmin`.
- **Without a profile:** only the nominal Y is logged, with an optional peak white typed in by hand.

## Output

Each session writes one folder, `<code>_<screen|vr>_<YYYY-MM-DD_HH-MM-SS>/`. Every time is also in Unix time (ms), which
is how the recordings of the eye tracker and the physiology logger are matched.

| File | Content |
|---|---|
| `<date>_event_log.csv` | cwtool's `event_log` format (`Event, Start Time, End Time, Duration (s), Start (unix s), End (unix s)`), one row per **load** phase: `Calibration`, `Baseline`, `Instruction`, `0-back` … `2-back`, `Rest`, `Gaze check`, `Final rest`. Copy it into the recording folder and cwtool shades and averages ΔPD per load level. |
| `visual_log.csv` | One row per visual **step**: the same six columns first (Event = condition), then block, n, step, condition (`constant`, `reference`, `gray`, `colour`, `gaze_check`, `calibration`), variant (`grayscale`, `dim`, `bright`), field RGB, colour name, `settle_s` (the seconds at the step's start the analysis leaves out: 30 of the reference, 10 of a field step), nominal Y of the gaze circle and of the whole field, cd/m² (with a profile), the planned start and length, and the gaze check's places. |
| `nback_log.csv` | One row per item heard: block, n, item, digit, target, lure, the 0-back target digit, onset (Unix ms), response (Unix ms), RT (ms), outcome, extra presses, interrupted, response source. |
| `session.json` | Participant, mode, language, app version, the **schedule** drawn (per block: level, half, grayscale or colour set, the reference's position, the steps, the 0-back digit), the analysis windows and the colour sets' luminance, screen geometry, frame statistics, the response sources, in VR the controllers and the layer the picture was drawn into, audio output latency, notes (a source change, leaving VR), browser. |
| `calibration_run_*.csv` | When the calibration was played: the calibration presenter's run format, unchanged. |
| `gaze_check_end_*.csv` | The second gaze check, in the same run format, gaze rows only (`sequence_name: gaze check at the end of the session`). |

**Onset times.** A visual onset is the timestamp of the first frame that shows the change (`requestAnimationFrame`,
or the XR frame time in VR), converted with `performance.timeOrigin`, as in the calibration presenter; the display
adds about one frame. Frames longer than 1.5 times the median frame time are counted as dropped and listed.

## Hosting and saving

- **Static:** the page works from GitHub Pages or any static server, with no install. Rows are kept in the
  browser's storage (IndexedDB) as they happen, and at the end the session is downloaded as one zip. After a crash,
  the stored rows can be downloaded from the start page.
- **Local server:** `server.py` (Python standard library only) serves the page and accepts the rows as they happen,
  appending them to the session folder on disk. The page detects the server and says which mode it is in.
- **Code:** plain ES modules, three.js r186 vendored (the calibration presenter's build, extended with the few classes
  needed for discs and textures), no build step. The pure parts (seeding, n-back generation, timeline balancing, file
  formats) are tested with Node's built-in test runner.

## Known limitations

- **Audio and motor confounds.** The rests are silent and need no presses, while every block has 84 digits and 28
  presses. Across the three levels these are matched (the same items and target rate), so load comparisons *between*
  levels are clean.
- **Nominal luminance.** Without a photometer, "equal luminance" and every cd/m² value are nominal sRGB. The bright
  set's red, blue and magenta are paler than the others (mixed with white to reach gray 182's luminance).
- **No counterbalancing.** The schedule is random per participant; the conditions are balanced only on average.
- **Ultra-short HRV.** HRV per 3.5 min block is ultra-short (RMSSD and heart rate); per load level (7 min over two
  blocks) it is standard short-term.
- **Vergence and accommodation** are not varied.

## Open questions

1. **Group Scenes**: its blocks (the reference and two scenes of 75 s), the eight scenes and the brightness rating after
   the session are not built.

## Build order

1. ~~Repo scaffold, seeded generators, file formats, screen mode, n-back with Web Audio, VR mode, saving, calibration,
   practice, scene conversion.~~ Done (October and November 2026).
2. ~~The December 2026 rework: 0- to 2-back, block-locked visual sequence with references, bright set at gray 182, no
   fixation marker, end gaze check, response sources.~~ Done.
3. ~~Re-record the rest phrase without the dot.~~ Done: "Rest." / "Riposo." (7 December 2026).
4. Display characterisation and the display profile.
5. Group Scenes.
