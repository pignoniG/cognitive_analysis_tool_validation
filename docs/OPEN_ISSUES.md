# Open issues

Inconsistencies and suspected problems found while building the validation presenter, between it and cwtool, or
between it and the [design](design.md). The design's own open questions (with their defaults) are listed in the
design.

Each issue says where it is, why it matters, what the presenter currently does and what is proposed.
**Status** is one of: *open* (needs a decision), *kept* (current behaviour until decided), *fixed*, *needs data*
(needs a recording to settle).

---

### 1. cwtool reads one event track per recording
- **Where:** cwtool `devices/common.py` `read_event_log` (finds one `*event_log*` file); here `visual_log.csv`.
- **Problem:** the visual timeline overlaps the load phases, so it cannot go into the same event_log, and cwtool
  cannot yet shade or average ΔPD per visual condition.
- **Now:** the load phases go to the event_log. `visual_log.csv` starts with the same six columns, so a copy renamed
  to `*event_log*.csv` in a separate folder can be read on its own.
- **Proposed:** a second event track in cwtool (e.g. `*visual_log*.csv`, drawn as a band under the load events). To
  be logged in cwtool's open issues when the analysis needs it.
- **Status:** open.

### 2. Two sets of photopic weights for the nominal luminance
- **Where:** the calibration presenter's `Y` column (cwtool `docs/calibration-tool/index.html`, `lum`: 0.2125, 0.7154,
  0.072, Eckert et al. 2022 eq. 1) and `src/colour.js` here (BT.709: 0.2126, 0.7152, 0.0722, as in cwtool's
  luminance model).
- **Problem:** a calibration run played by this tool and one played by the calibration presenter would log slightly
  different nominal Y for the same colour (at most 0.3 %, for pure blue).
- **Now:** BT.709, matching cwtool's analysis. The calibration sequence is not ported yet; when it is, its run file
  should use the presenter's weights so the two tools write identical files, unless the presenter changes first.
- **Proposed:** one set in both tools; BT.709 is what cwtool fits against.
- **Status:** kept.

### 3. How accurate the logged audio onsets are
- **Where:** `src/audio.js` (`getOutputTimestamp`), `nback_log.csv` `onset_unix_ms`.
- **Problem:** the logged onset is when the browser expects the sound to leave the output, which includes the
  browser's estimate of the output latency. Wired headphones on the built-in output are usually within a few
  milliseconds; Bluetooth headphones add 100–300 ms that browsers often under-report. The pupil's response is slow
  (hundreds of ms), but reaction times and event-locked averages would carry the error.
- **Now:** wired headphones are assumed; `session.json` keeps the latencies the browser reported.
- **Proposed:** measure once per set-up: record the headphone output and a frame marker together (a microphone
  and a photodiode into one audio interface) and compare them with the logged onsets.
- **Status:** needs data.

### 4. Regenerating the audio
- **Where:** `tools/make_audio.py`, `assets/audio/`.
- **Problem:** the clips are the stimulus; regenerating them with another version of the model, the phonemiser
  (espeak-ng) or the script would change it between participants. (Piper, tried first, was not even repeatable from
  one run to the next.)
- **Now:** Kokoro gives the same clips run after run on the same set-up. The clips are committed with a manifest
  (voice, model, date, durations, levels) and are what every session uses.
- **Proposed:** regenerate only on purpose, before data collection starts, and record it.
- **Status:** kept.

### 5. VR mode on the Varjo: one run, the responses and the frame rate are open
- **Where:** `src/vr.js`, `src/presenter.js`.
- **Run (10 November 2026, P01, set A, Chrome on the Varjo computer, the page from the lab server):** the session completed
  (25 min 36 s, no pauses), its 20 phases within 15 ms of the plan, 185 visual steps and 360 n-back items logged, saved through
  the server. In cwtool the captured video shows the logged colours (Gray 73 as 72, Red 255 as 231) and the pupil follows the
  calibration.
- **Responses:** in that run 1 hit in 120 targets and no other press was received. Since then the control page shows the
  controllers the browser lists and the presses it receives (and reads the trigger's gamepad button as well): both controllers
  are listed, and only the left trigger registers. What the right trigger sends (another button, the squeeze event, nothing) has
  not been read from the page yet.
- **Frames:** the median frame took 11.2 ms (89 Hz), but 20 % took more than 1.5 times that (longest 68 ms; 73 Hz on average), so a
  change of the picture can be a frame or more late. The session's frame rate was not reported by the browser. The 8192 × 4096
  panoramas may be part of it.
- **Timing against the headset:** the Varjo video shows each change 0.338 s before the logged onset (constant over the run);
  cwtool measures it per recording and moves the log's clock (cwtool open issue 54).
- **Not checked:** the head-locked field, target and fixation point by eye; the panorama turned to the head at each scene;
  pausing when the headset leaves VR.
- **Proposed:** read the control page's *buttons* line with the right trigger pressed; a run with responses; look at the dropped
  frames with smaller panoramas.
- **Status:** open (needs data).

### 6. Luminance of the natural scenes is not computed
- **Where:** `src/geometry.js` (`stepLuminance`), `visual_log.csv`, `assets/scenes/manifest.json`.
- **Problem:** for a field or a target the nominal luminance of the gaze circle and of the whole display is
  computed; for a panorama the columns are empty. The luminance reaching the eye depends on the direction looked
  at (on the monitor, the one fixed view; in VR, the head's) and, in the headset, on how much of the sphere is in the
  120° × 105° field. The manifest has each scene's whole-sphere mean, the mean of the monitor's 90° × 60° crop
  (`view.mean_linear_y`) and of a 120° × 105° headset view at its chosen direction.
- **Now:** `session.json` lists the scenes with exposure, mean and clipped fraction; the analysis can use those as a
  scene-level covariate.
- **Proposed:** compute the gaze-circle and display means per scene from the monitor's stored crop (the view is
  fixed, so this is exact), and for VR from the head yaw logged at each scene onset.
- **Status:** open.

### 7. Only four natural scenes
- **Where:** `src/config.js` (`VISUAL.scenes.ids`), `tools/make_scenes.py`.
- **Problem:** one scene per luminance class (night, indoor, overcast, sunny), so scene content and luminance are
  confounded, and each scene repeats many times per session. The meadow's sky is clipped to white (34 % of its
  pixels), which makes its luminance a floor, not a measurement.
- **Now:** chosen by the experimenter for a clear spread of mean luminance (0.01 to 0.35).
- **Proposed:** add more scenes per class if the pilot shows scene identity matters.
- **Status:** kept.

### 8. The calibration is played with a fixation point
- **Where:** `src/prelude.js`, `src/stage.js`.
- **Problem:** the standalone calibration presenter shows only the full-field colour. Here a small gray point with a
  black outline (0.3°, under 0.1 deg²) is drawn as in every other condition, so the luminance of the field is not
  exactly the nominal one: about 0.0003 of the area.
- **Now:** kept, so that gaze is steady during the calibration as in the validation; the run file says so.
- **Proposed:** a switch to hide it during the calibration if the pupil fit shows a difference.
- **Status:** kept.

### 9. The Docker deployment
- **Where:** `Dockerfile`, `docker-compose.yml`, `docker-compose.proxy.yml`, `deploy/nginx-validation.conf`, `deploy/docker-compose.uc4-nginx.yml`.
- **Now:** the image runs on the lab server at `https://validation.137-204-97-86.sslip.io/`, through a front nginx in `/srv/edge`
  with an automatically renewed certificate (`docs/deploying.md`). The first VR run (10 November 2026) was served from it, in
  WebXR over HTTPS, and saved through it (`saving: server`, with `clock_offset.csv`).
- **Open:** a new version reaches the server only by hand (`git pull`, then `docker compose up -d --build`); the old `/validation/`
  route through the UC4 nginx can be retired.
- **Proposed:** an automatic redeploy from GitHub in the style of the server's other services, skipped while a session is
  being saved.
- **Status:** open (the redeploy).

### 10. The clock offset covers the server and the page, not the other devices
- **Where:** `src/clock.js`, `clock_offset.csv`.
- **Problem:** the offset is between the server's clock and the lab computer's. The eye tracker, the headset and the
  physiology devices each have their own clock and are matched to the computer's by other means (cwtool's sync);
  their offsets are not measured here. The server is also only a reference: a server clock that itself drifts or is
  wrong says nothing about the participant's data.
- **Now:** the offset is recorded, not applied; the convention is `server = logged + offset`.
- **First run (10 November 2026):** the server was 1.8 ms ahead of the page at the start and 15.5 ms at the end
  (0.54 ms per minute, round trips of about 5 ms). `page_vs_wall_ms` rose to 14 ms over the same time, so the drift is the
  browser's own clock against the computer's wall clock, not the server's; the server and the wall clock agree within 3 ms.
  It does not explain the 0.338 s between the log and the Varjo video (issue 5).
- **Proposed:** none needed unless the server's clock becomes the reference for several machines.
- **Status:** kept.


### 11. A Quest 3 over Link does not show the WebXR Layers path
- **Where:** `src/xrcompat.js`, `src/vr.js`, the *Compatible rendering* box of the control page.
- **Problem (13 November 2026):** reported for cwtool's calibration presenter, which starts VR as this page does: with a
  Quest 3 over Link (cable) in Chrome on Windows the headset stayed dark ("this page is not responding") while the run went
  on and saved a complete file. three.js draws into a WebXR Layers projection layer when the browser offers one; removing
  `XRWebGLBinding.prototype.createProjectionLayer` made the picture appear (cwtool open issue 59).
- **Now:** the function is hidden while three.js starts the session, so the classic `XRWebGLLayer` is used, unless
  *Compatible rendering* is switched off. `session.json` (`display.render_path`, `display.view`) and the control page name
  the layer and count the frames in which the view was not visible or had no head pose.
- **Open:** not run on the Varjo XR-4 with the classic layer (the 10 November run used the projection layer); not run on a
  Quest at all; the warning may not fire in the failing setup, where the frames kept arriving.
- **Proposed:** a short run on the Varjo before the next recordings, comparing the dropped frames with the first run.
- **Status:** open (needs the Varjo test).

### 12. Quest 3: the input switches between hand tracking and the controllers, and presses are lost
- **Where:** `src/vr.js` (select events and gamepad polling), the Quest's own settings.
- **Problem (1 December 2026, DBL01 and DBL02, Quest 3 over Link, set A):** `session.json` notes 287 and 434 changes of
  the input sources, between the Touch Plus controllers (`meta-quest-touch-plus`), hand tracking (`generic-hand-select`)
  and none. In DBL01's first 3-back block the sources changed 178 times and there was no input for 64 s of 150. Hit rate by
  the source at each target's onset: DBL01 86 % (67/78) on the controllers, 27 % (9/33) on hands; DBL02 43 % (19/44) and
  30 % (23/76). DBL02's first two blocks had 1 hit in 40 targets (0/20 in the 3-back); their later blocks ranged from 100 %
  (a 1-back) to 20 % (a 2-back), so the input explains part of it, not all. The 91 and 48 presses all came as
  button 0 of one hand.
- **Now:** every select or button-0 edge of any source is a response; the source changes are only noted.
- **Proposed:** turn hand tracking off on the Quest (Settings, Movement tracking) for the sessions; have the control page
  warn when the sources change during a block, and log the source of each press in `nback_log.csv`.
- **With hand tracking off (3 December 2026, DBL04):** all 116 presses came from the right controller's trigger
  (`right select`, button 0), with no hand source. The controllers were still listed as absent ("none") for 17 % of the
  block time (136 changes), but presses arrived there too: the 29 targets that fell in those stretches were all hits.
  Hits 112 of 120, d′ 2.0 (the first 3-back) to 4.2. Hand tracking off fixes the lost presses; the "none" stretches look
  like idle controllers, not lost input.
- **Done (7 December 2026):** each response's source is in `nback_log.csv` (`response_source`: `trigger right`, `key
  Space`, `mouse`, …) and counted in `session.json` (`nback.response_sources`); the control page's *Responses* line warns
  when the source changes during a session, and the *Stimulus window* line warns when the headset reports a tracked hand
  (hand tracking on), before the session too.
- **Status:** fixed in the presenter; hand tracking off stays a step of the procedure (docs/running.md).

### 13. The eye tracker's phone was about 30 s behind the lab's clock
- **Where:** the lab procedure (the Neon Companion phone's time); `clock_offset.csv` (issue 10) covers only the page and
  the server.
- **Problem (1 December 2026, DBL01 and DBL02):** the Neon's gaze follows the gaze check's nine dots 26.8 and 27.0 s
  before the run file's times; the page was about 3 s behind the server (`clock_offset.csv`, 3.2 and 3.0 s), so the
  phone was about 30 s behind the lab in both sessions. cwtool searched only ±20 s for the gaze check, so its first
  alignment and gaze check were wrong (cwtool open issues 61, 67); with a wider search the dots are found and the
  gaze is 3.3° (DBL01) and 9.5° (DBL02, almost all vertical) off before the session's offset is applied. The
  participants followed the dots.
- **Now:** nothing checks the phone's time; the presenter cannot see it.
- **Proposed:** set the phone (and the lab computer) to network time before each session and compare them by eye; the
  gaze check stays the measure of the difference. Neon's own offset correction in the Companion app before the session
  would also shrink the gaze offset.
- **Status:** open.

### 14. In VR the session's display is always the Varjo XR-4's
- **Where:** `src/vr.js` (`VR_DISPLAY`: vfov 105°, field 120° × 105°, source "cwtool Varjo XR-4 profile").
- **Problem (1 December 2026):** the Quest 3 sessions were saved with the Varjo's field, so the nominal gaze-circle and
  field luminance in `visual_log.csv` (`Y_gaze`, `Y_field`) and the `gaze_circle_radius_deg` in `session.json` assume
  the Varjo's optics. The Quest 3 shows about 110° × 96° per eye (cwtool `devices/quest.py`).
- **Proposed:** a display profile per headset, chosen on the control page (or from the WebXR projection matrices, which
  give the real field), saved in `session.json`. Recompute the two pilots' nominal values from their logs if needed.
- **Status:** open.

### 15. Session procedure: the wearer, the practice
- **Where:** the lab procedure; `session.json`.
- **Problem (1 December 2026, DBL01 and DBL02):** (1) both Neon recordings name the same wearer, a person's name rather
  than the participant ID. (2) The control page has an n-back practice, but `session.json` does not say whether it was
  run; both participants did worst in their first block. (The Neon seemed to stop 20–25 s before the end; with the
  phone's clock about 27 s behind the page's (issue 13) it stopped 6.5 s and 1.8 s after the end.)
- **Proposed:** a Neon wearer per participant ID; record the practice's scores (or its absence) in `session.json`.
- **December 2026:** the reworked design has no practice, so (2) no longer applies; (1) stays.
- **Status:** open (the wearer).

### 16. The visual types are balanced per load level, not per block
- **Where:** `src/visual.js` (`balanceOf`, `rebalance`), `src/config.js` (`VISUAL.balanceTolerance`).
- **Problem (3 December 2026, DBL01 and DBL02):** each type's time is balanced within ±25 % over each load level (the two
  blocks of an n together), so a single block can have none of a type: in DBL02 blocks 4 (1-back) and 6 (3-back) had no
  scenes, the other four 21–38 % (DBL01: 20–38 %). The scenes raise ΔPD by 0.25–0.46 mm (cwtool open issue 68), more than
  the load effects seen, so a block-by-block comparison, or a level mean once one block is left out (DBL02's doubtful
  blocks, issue 12), mixes the load with the scenes: DBL02's last 3-back, with no scenes, came out below its 2-backs.
  ΔPD also drifts by about 0.2–0.3 mm per 10 min over the session, so the blocks' order matters too.
- **Now:** balanced per level only; `session.json` gives the largest deviation (0.24 for both pilots).
- **Proposed:** balance per block as well (each type in every block, within a tolerance), and keep it per level; with
  6 blocks of 150 s and steps of 5–35 s this should be reachable. The analysis models the time trend and compares each
  block with its neighbouring rests.
- **December 2026:** replaced by the reworked design: the visual sequence is locked to the blocks, each block has its own
  60 s gray reference among five field steps, and the scenes are a separate study (`src/visual.js`).
- **Status:** fixed (by the rework).

### 17. The rest phrase asks for a dot that is no longer there
- **Where:** `assets/audio/*/rest.wav` ("Rest. Keep your eyes on the dot." / "Riposo. Tieni lo sguardo sul punto.").
- **Problem (7 December 2026):** the reworked design shows no fixation marker (free gaze); the rest phrase, played at the
  baseline, every rest and the final rest, still asks the participant to look at the dot.
- **Done (7 December 2026):** re-recorded as "Rest." (0.49 s, af_heart) and "Riposo." (0.70 s, im_nicola) with
  `tools/make_audio.py`'s text, model and levelling (−23 dBFS RMS); only the `rest` clips and their manifest entries were
  regenerated, every other clip is unchanged. The tests check that no clip runs into the next cue.
- **Status:** fixed.

### 18. cwtool and the second gaze check's run file
- **Where:** `gaze_check_end_*.csv` (written by `src/presenter.js` with `CalibrationRun`, type `gaze_check`); cwtool's
  gaze check (cwtool open issue 61).
- **Problem (7 December 2026):** the end check is written in the calibration presenter's run format with gaze rows only
  and no light steps. Whether cwtool's *Load sequence…* and its gaze check read such a file, and use it to measure the
  gaze offset a second time (its drift over the session), is not checked.
- **Now:** the file is written; the same places are also in `visual_log.csv` (`gaze_az_deg`, `gaze_el_deg`, `gaze_x`, `gaze_y`).
- **Checked (7 December 2026, a simulated session's two files in one folder, cwtool at master_v2.0):** cwtool reads the
  end file's nine places (`calibration.gaze_targets`, with times and head directions), but it also takes the end file
  for *the* calibration run file: `calibration.find_run_file` accepts any CSV with `onset_unix_ms` and r, g, b columns
  and keeps the last by name, and `gaze_check_end_*` sorts after `calibration_run_*`. Then `load_sequence` fails on it
  (IndexError: no light rows), `run_start_unix` gives None, so the main window does not place the calibration from the
  folder, `alignment.log_colours` finds no light steps, and the gaze check and the clock alignment by saccades
  (`gazecheck._run_file`, `alignment._gaze_targets`) use the end check instead of the opening one. Read alone, the
  calibration run file is fine (30 steps, 9 places).
- **Proposed:** in cwtool, `find_run_file` takes only a file with light rows (not phase `gaze`), and the end check is
  read on purpose as a second gaze check (its own finder, its offset compared with the opening one's).
- **Fixed in cwtool (7 December 2026, cwtool open issue 70):** `find_run_file` skips a file of gaze rows only, so both
  files can be in the recording's folder; on the simulated session cwtool finds the calibration's run file (30 steps,
  9 places). cwtool does not yet read the end check as a second gaze check.
- **Read in cwtool (7 December 2026, cwtool open issue 71):** cwtool checks the end check as a second gaze check, reports
  the drift between the two offsets, and when it is at most 2° moves the session's offset linearly between them.
- **Status:** done in cwtool (the 2° limit to be checked on the pilots).

### 19. The texts ask for the gaze at the centre, though the design leaves the gaze free
- **Where:** `src/texts.js` (`calibration_intro`, `final_rest`); the design's free gaze (issue 17, no fixation marker).
- **Problem (11 December 2026):** the texts approved on 11 December (the calibration's from the Deep Blue team) ask the
  participant to keep the gaze at the centre of the screen during the calibration's light steps and the final rest,
  while the session shows no fixation marker and the blocks and rests leave the gaze free (issue 17 removed the dot from
  the rest phrase for this reason). Nothing marks the centre, so where the gaze rests is the participant's guess, and
  the instruction holds for two parts of the recording and not the others.
- **Now:** the texts are as approved; the gaze is recorded throughout, so where it actually rested can be checked on the
  pilots.
- **Status:** open (to decide: keep the centre in the texts, or leave the gaze free there too).
