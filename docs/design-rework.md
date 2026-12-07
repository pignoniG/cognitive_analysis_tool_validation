# Validation task: reworked design (proposal)

Draft of 3 December 2026, after the two Quest pilots (DBL01, DBL02, 1 December 2026) and the discussion with Debora
Zanatto. It proposes changes to [design.md](design.md); nothing in the code has changed yet. The decisions taken on
3 December 2026 are listed at the end (D1 to D9).

## Why rework it

From the pilots:

1. **The task is too hard, and responses are lost.** Hit rates fell to 20–43 % in some blocks; DBL02's first two blocks
   had 1 hit in 40 targets. Part is the Quest switching between controllers and hand tracking (open issue 12), part is
   the 3-back itself and starting cold (both participants did worst in their first block, issue 15). A block the
   participant gave up on is not a load level, so invalid blocks are likely.
2. **The natural scenes raise ΔPD by 0.25–0.46 mm** against the constant field (cwtool open issue 68), more than any
   load effect seen (about 0.1 mm), and not in the scenes' luminance order. Either cwtool does not compensate pictures
   with structure (A), or the scenes add a load or arousal of their own (B). Mixed at random among the uniform fields,
   and not balanced per block (issue 16), they confound the load comparison.
3. **The current design reads as 3 loads × 8 grays × 7 colours × 4 scenes**, which is not an analysable factorial
   design. The visual stimuli should be *items* (described by continuous predictors), not factor levels.

## Proposal in one paragraph

Two experiments with the same session frame, one group each (between participants, one group per person): **Group
Fields** (uniform fields: grays and equal-luminance colours mixed, 30 s per step) and **Group Scenes** (natural scenes
and their phase-scrambled twins, 75 s each). Within participants, **load** (0-, 1-, 2-back) on **changing light**, each
level twice; plus **one 0-back block on constant gray**, the control, at a seeded random position in the block order.
The analysis is a mixed model on step means: ΔPD ~ load + time + (1 | participant) over the changing blocks, with
luminance and hue (Fields) or scene and scrambling (Scenes) as item predictors, and the gray 0-back against the changing
0-backs for the light comparison.

## Factors

| Factor | Type | Levels | Note |
|---|---|---|---|
| Group | between | Fields, Scenes | two experiments; each can be analysed and published on its own |
| Load | within | 0-, 1-, 2-back | on changing light, each level twice |
| Light | within, at 0-back only | constant gray 128, changing | one gray 0-back block against the two changing 0-back blocks |
| Visual item | within, in the changing blocks | Fields: 8 grays + 7 colours (dim and bright sets); Scenes: real and phase-scrambled scenes | continuous predictors (log luminance, hue; scene, scrambled or not), not factor levels |

Light is not crossed with load: the gray control is a 0-back only. So the claim is tested in two parts rather than as a
load × light interaction:

- **H1 (load under changing light):** ΔPD rises with load over the changing blocks, with the light varying underneath.
  If cwtool compensates, the load effect appears as it would on a constant field.
- **H2 (light at low load):** ΔPD on the changing 0-back blocks is *equivalent* to the gray 0-back block, within
  **± 0.2 mm**. At 0-back the load is lowest and the same in both, so any difference is the light (and the block's
  position, which the random placement averages over participants).
- **H3 (items):** within the changing blocks, ΔPD has no slope on luminance and no effect of hue (Fields), or of scene
  (Scenes). For Scenes, the scrambled twins answer A vs. B: a real scene above its scrambled twin is content (B); both
  above the gray field is cwtool's luminance of a non-uniform picture (A).

## Task

- **0-, 1-, 2-back** instead of 1-, 2-, 3-back. 3-back was where the pilots broke down. 0-back gives a low-load level
  with the *same* digits and about the same number of presses, which removes the audio and motor confound of using
  silent rests as the low level (design.md, known limitations; open question 1). The rests stay, as pauses.
- **Practice is required** and logged: each level once at the control computer, with feedback, repeated if the 2-back
  hit rate is under 50 %. Its scores, or its absence, go in `session.json` (issue 15).
- **Exclusion, fixed in advance:** a block with d′ under 0.5 is invalid and left out; a participant with more than one
  invalid block is replaced.
- **Input:** on the Quest, hand tracking off and the source of each press logged; the control page warns when the input
  source changes during a block (issue 12).

## Session

Seven blocks of 2.5 min: the gray 0-back, and 0-, 1-, 2-back twice on changing light (Figure 1).

![Session sequence for the two groups, one example participant each](images/session-sequence.png)

| Phase | Length |
|---|---|
| Calibration with gaze check (as now) | 5 min 14 s |
| Baseline, constant gray | 90 s |
| 7 × (instruction 10 s + block 2.5 min) | 18 min 40 s |
| 6 rests of 20 s, constant gray | 2 min |
| Final rest, constant gray | 1 min |
| **In the headset** | **about 28.4 min** (25.4 now) |

**Order.** The six changing blocks come in two halves of three; each half holds each load level once, so drift over the
session (about 0.2–0.3 mm per 10 min, issue 16) is spread evenly over the levels. The halves' orders come from a
balanced Latin square over participants. The gray 0-back goes at a random position among the seven, seeded by the
participant ID, with positions balanced across participants so it is as often early as late. The baseline, the rests
and the final rest are always on constant gray.

### Changing blocks, Group Fields

Full-field steps of 30 s, five per block. Within a block only one thing changes from step to step, so each changing
block is one of three kinds: **gray steps** (five of the eight gray levels), **dim colours** or **bright colours** (the
set's gray first, then four of its hues at the same nominal luminance). Each kind comes once in each half, and the
kinds are crossed with the load levels across participants. Six changing blocks (15 min) give 30 steps, so the 15
levels about twice per participant, and across
participants every level is seen equally often at each load level (the generator balances over the Latin square). With
30 s steps the pupil reaches steady state (dilation time constants up to about 10 s), and the first 10 s of each step
can be left out of the step mean.

Colour and luminance are kept **in one group** and separated in the analysis (log luminance and hue as predictors); a
separate colour group would double the sample for a question that is secondary to the paper's claim.

### Changing blocks, Group Scenes

Scenes of 75 s, so exactly two per 2.5 min block (1 min would leave half a scene at each block's end, and the rests are
gray): one real scene and one scrambled twin of a *different* scene, in a random order. Over the six changing blocks
that is 12 per participant, 6 real and 6 scrambled, drawn from **8 scenes** (from 4 now, issue 7) spanning the same
luminance range; no scene is shown twice as itself or twice scrambled. Across participants each scene and each twin is
shown equally often at each load level.

**Phase scrambling.** An image is a sum of stripe patterns at every size and orientation (its Fourier transform); each
pattern has an *amplitude* (how much contrast at that scale) and a *phase* (where its peaks fall). The amplitudes carry
the image's contrast energy; the phases carry its structure: edges, objects, the horizon. Keeping the amplitudes and
randomising the phases gives a cloud-like texture with the same mean and the same contrast at every scale and nothing
recognisable; histogram matching then makes its luminance distribution exactly the original's. It does spread the layout
(a sky at the top is scattered over the field), so the luminance at the gaze differs from the original's: the analysis
uses each image's own gaze-circle luminance, not the scene's. On the 360° panoramas the scrambling is done per cube face,
so the poles are not distorted, and the faces are reassembled before the panorama is written.

In VR the scenes are world-fixed and the gaze moves over them, so the gaze-circle luminance is to be computed per frame
from the gaze, not once per scene (cwtool issue 68).

## Sample size

No effect sizes are known for this setup, so the table shows what G*Power's repeated-measures formulas give for small,
medium and large effects (α 0.05, power 0.80, correlation 0.5 between repeated measures, sphericity assumed).

| Test | f or dz | N per group |
|---|---|---|
| Load, 3 levels, within (H1) | f 0.40 / 0.25 / 0.10 | 12 / 28 / 163 |
| Gray vs. changing 0-back, paired | dz 0.8 / 0.5 / 0.3 | 15 / 34 / 90 |
| Equivalence of light (TOST, bounds ± dz, true difference 0) (H2) | dz 0.8 / 0.5 / 0.3 | 16 / 36 / 97 |

Reading: pupil responses to n-back are usually large within a participant, so H1 needs about 12–20 per group. H2 is
set in millimetres, ± 0.2 mm; what that is in dz depends on the SD of the per-participant difference (gray 0-back minus
changing 0-back). If that SD is 0.25 mm, the bound is dz 0.8 and about 16 per group suffice; if it is 0.4 mm, dz 0.5 and
about 36. The pilots' step-level errors (0.08–0.11 mm within a participant) suggest the smaller end, but the
between-participant spread is not known from two people. **Next step:** take the variances from DBL01 and DBL02 (and
the next pilots) and simulate the mixed model for N = 12, 20, 30 per group. Debora's G*Power run can confirm the rows
above.

## Decisions (3 December 2026)

| | Decision | Taken |
|---|---|---|
| D1 | Load levels | 0-, 1-, 2-back |
| D2 | Practice criterion and exclusion rule | practice repeated if 2-back hit rate < 50 %; block invalid at d′ < 0.5; participant replaced with more than one |
| D3 | The control | one 0-back block on constant gray, at a seeded random position |
| D4 | Step length; rests | Fields 30 s; Scenes 75 s (two per block; the 1 min asked for does not divide a 2.5 min block); rests on constant gray |
| D5 | Scrambled scenes in Group Scenes | yes, phase-scrambled with histogram matching, about half the scene slots |
| D6 | Equivalence bound for H2 | ± 0.2 mm of ΔPD |
| D7 | Same participant in both groups | no: one group per person |
| D8 | Devices | Quest 3 + Neon first; the Varjo and the monitor with glasses as replications |
| D9 | Number of blocks | 7: the gray 0-back, and 0-, 1-, 2-back twice on changing light |

## What changes in the code

- `src/config.js`: levels `[0, 1, 2]`; groups Fields and Scenes instead of sets A and B; step and scene lengths.
- `src/load.js` (load timeline): seven blocks, the two halves by Latin square, the gray 0-back at a seeded, balanced
  position.
- `src/visual.js`: light per block (constant gray or changing); balancing per block and over the Latin square instead of
  per level (issue 16); scrambled scenes as an item type.
- `tools/make_scenes.py`: eight scenes, and their phase-scrambled, histogram-matched twins (per cube face for the
  panoramas).
- Practice: the criterion and repeat, scores in `session.json`; in VR the input source of each press, and the warning.
- `design.md` rewritten from this page.
