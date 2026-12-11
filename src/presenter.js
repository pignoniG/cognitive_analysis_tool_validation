// What runs a session, whatever shows it: the stage, the session clock, the n-back with its audio, and the files.
// The monitor's stimulus window (stimulus.js) and the headset (vr.js) each give it a renderer and a frame loop, and
// pass on the experimenter's commands; it reports back through `emit` with the messages the control page reads:
// display, audio, started, status, score and done.

import { textLines } from "./texts.js";
import { APP_VERSION, VISUAL, GAZE_CHECK } from "./config.js";
import { createStage } from "./stage.js";
import { stepLuminance, GAZE_RADIUS } from "./geometry.js";
import { SessionRun } from "./session.js";
import { Sink, serverAvailable } from "./sink.js";
import { eventLogName, sessionFolder } from "./formats.js";
import { CalibrationRun, sequenceName } from "./calibration.js";
import { ClockRecorder } from "./clock.js";
import { AudioCues } from "./audio.js";
import { loadScenes, sceneInfo } from "./scenes.js";
import { COLOUR_SETS } from "./colour.js";
import { TaskRun, RESPONSE_KEYS } from "./task.js";

export const IDLE = { field: [VISUAL.idle, VISUAL.idle, VISUAL.idle], target: null, scene: null };

/** Whether a plan shows natural scenes (Group Scenes); the Fields sequence does not, so no panorama is loaded. */
const usesScenes = (plan) => plan.visual.steps.some((s) => s.scene);

export class Presenter {
  /**
   * `mode`: "screen" or "vr". `emit(message)` reports to the control page. `display()` gives the display's
   * `{ vfov, aspect, ... }` (for the nominal luminance, and saved in session.json); `headYaw()` the head's yaw in
   * radians, so a panorama starts ahead of the participant.
   */
  constructor({ THREE, renderer, mode, emit, display, headYaw = () => 0 }) {
    Object.assign(this, { mode, emit, display, headYaw });
    this.stage = createStage(THREE, renderer, { flat: mode === "screen" });
    this.stage.show(IDLE);
    this.audio = new AudioCues();
    this.audioLanguage = null;
    this.audioError = null;
    this.config = null;
    this.plan = null;
    this.run = null;
    this.task = null;
    this.sink = null;
    this.files = null;
    this.notes = [];
    this.lastStatus = 0;
    this.serverP = serverAvailable();
    this.scenes = null;            // { manifest, ids } once the panoramas are loaded
    this.scenesError = null;
    this.scenesP = null;
  }

  /** A session is under way (running or paused). */
  get running() { return !!this.run && (this.run.state === "running" || this.run.state === "paused"); }

  setup(config, plan) {
    if (this.running) return;
    this.config = config;
    this.plan = plan;
    this.run = null;               // a finished session is replaced by the next one
    this.task = null;
    this.notes = [];
    this.pressSources = null;
    this.lastSource = null;
    this.loadAudio(config.language);
    this.idle();
    if (usesScenes(plan)) this.loadScenes();
    else this.emit({ type: "scenes", scenes: { loaded: false, unused: true, error: null, count: 0 } });
  }

  /** The panoramas, once (placeholders are drawn if they cannot be loaded, and the control page is told). */
  loadScenes() {
    this.scenesP ??= loadScenes(VISUAL.scenes.ids, { flat: this.mode === "screen" }).then(({ manifest, scenes }) => {
      this.stage.setScenes(scenes);
      this.scenes = { manifest, ids: VISUAL.scenes.ids };
    }, (e) => { this.scenesError = `could not load the natural scenes: ${e.message}`; }).then(() => {
      this.emit({ type: "scenes", scenes: { loaded: !!this.scenes, error: this.scenesError, count: this.scenes?.ids.length ?? 0 } });
    });
    return this.scenesP;
  }

  async loadAudio(language) {
    if (this.audioLanguage === language) return this.sendAudio();
    this.audioLanguage = language;
    this.audioError = null;
    this.sendAudio();
    try { await this.audio.load(language); } catch (e) { this.audioError = `could not load the ${language} audio: ${e.message}`; }
    this.sendAudio();
  }

  sendAudio() {
    const a = this.audio;
    this.emit({ type: "audio", audio: { language: this.audioLanguage, loaded: a.buffers.size > 0 && a.manifest?.language === this.audioLanguage,
      running: a.running, error: this.audioError, voice: a.manifest?.voice ?? null } });
  }

  /** Call from any click or key press: browsers start audio only after one. */
  unlockAudio() {
    if (!this.audio.running) this.audio.unlock().then(() => this.sendAudio(), () => {});
  }

  /** Show one step of the plan (not during a session). */
  preview(step) { if (!this.running) this.stage.show(step, { headYaw: this.headYaw(), text: this.textOf(step) }); }

  /** The lines of the text `step` shows, in the session's language (null: none). */
  textOf(step) {
    if (!step?.text) return null;
    const calibration = this.plan?.pre?.calibration;
    return textLines(step.text, this.config?.language, { ...step.textArgs, mode: this.mode,
      minutes: calibration ? Math.round(calibration.duration / 60) : null });
  }

  /** Before Start: the idle gray, with the calibration's instructions when the session opens with it. */
  idle() {
    this.stage.show(IDLE, { text: this.plan?.pre?.calibration && !this.running ? this.textOf({ text: "calibration_intro" }) : null });
  }

  note(text) {
    this.notes.push({ unix_ms: Date.now(), session_s: this.run ? this.run.elapsed(performance.now()) : null, note: text });
  }

  async start() {
    if (this.run || this.starting || !this.plan) return;      // a second click while the first is measuring the clock
    this.starting = true;
    try { await this.#begin(); } finally { this.starting = false; }
  }

  async #begin() {
    if (usesScenes(this.plan)) await this.loadScenes();
    const now = Date.now();
    const folder = sessionFolder(this.config.participant, this.mode, now);
    this.files = { events: eventLogName(now), visual: "visual_log.csv" };
    this.calibration = null;               // the calibration as played, for its run file
    if (this.plan.pre.calibration) {
      this.files.calibration = `calibration_run_${folder}.csv`;
      this.calibration = new CalibrationRun(this.plan.pre.calibration, { participant: this.config.participant, mode: this.mode, runId: folder,
        tool: `validation-task ${APP_VERSION} (the calibration part of a session)` }, {
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, screen: `${screen.width}x${screen.height} @${window.devicePixelRatio}`,
        color_gamut_p3: matchMedia("(color-gamut: p3)").matches, hdr: matchMedia("(dynamic-range: high)").matches, user_agent: navigator.userAgent });
    }
    // the second gaze check, after the last block, in a run file of its own
    this.gazeEnd = null;
    const gazePhase = this.plan.phases.find((p) => p.kind === "gaze");
    if (gazePhase) {
      const own = this.plan.visual.steps.filter((st) => st.type === "gaze_check");
      this.files.gaze_end = `gaze_check_end_${folder}.csv`;
      this.gazeEnd = new CalibrationRun({ steps: [], gaze: own.filter((st) => st.gaze).map((st) => st.gaze), gazeSeconds: GAZE_CHECK.seconds,
        cueSeconds: own.some((st) => st.cue) ? GAZE_CHECK.cueSeconds : 0, leadIn: 0, leadGray: VISUAL.idle, firstStepStart: gazePhase.start },
      { participant: this.config.participant, mode: this.mode, runId: folder, type: "gaze_check",
        tool: `validation-task ${APP_VERSION} (the gaze check at the end of a session)` });
    }
    const sink = this.sink = new Sink(folder, await this.serverP);
    // the offset between the server's clock and this computer's, before the session starts (only when there is a server)
    this.clock = new ClockRecorder(sink);
    this.nextClockAt = 60;
    if (sink.server) {
      this.files.clock = "clock_offset.csv";
      await this.clock.measure("start", null, 8);
    }
    this.emit({ type: "clock", clock: this.clock.summary() });
    const task = this.task = new TaskRun(this.plan, { audio: this.audio, sink, onScore: (score) => this.emit({ type: "score", score }) });
    this.run = new SessionRun(this.plan, {
      show: (step) => {
        this.stage.show(step, { headYaw: this.headYaw(), text: this.textOf(step) });
        if (step.cue && !this.audio.cue({ hz: GAZE_CHECK.cueHz, length: GAZE_CHECK.cueLength })) {
          const run = step.type === "gaze_check" ? this.gazeEnd : this.calibration;
          if (run) run.cueMissed = true;
        }
      },
      luminance: (step) => stepLuminance(step, this.display()),
      sink, files: this.files,
      hooks: {
        onStart: () => sink.write("session.json", JSON.stringify(this.sessionInfo({ status: "running" }), null, 1)),
        onStepClosed: (step, startMs, endMs, why) => this.calibrationStep(step, startMs, endMs, why),
        onPause: (t) => task.pause(t),
        onEnd: (summary) => this.finish(summary),
      },
    });
    this.run.start();
    this.emit({ type: "started", folder, saving: sink.mode });
  }

  /** The run files (calibration, end gaze check) are rewritten as each of their steps closes, so a crash loses only the running one. */
  calibrationStep(step, startMs, endMs, why) {
    if (this.calibration?.step(step, startMs, endMs, why)) this.sink.write(this.files.calibration, this.calibration.csv());
    if (this.gazeEnd?.step(step, startMs, endMs, why)) this.sink.write(this.files.gaze_end, this.gazeEnd.csv());
  }

  pause() { this.run?.pause(); }
  resume() { this.run?.resume(); }
  abort(reason) { this.run?.abort(reason); }

  /** A participant's response at `timeStamp` (performance clock), from `source` (e.g. "trigger right", "key Space",
   *  "mouse"). The source is logged with each response; a change of source during a session is noted and reported, as a
   *  hand-tracking pinch or a second controller would show up that way. */
  press(timeStamp, source = "unknown") {
    if (this.run?.state !== "running") return;
    this.task.press(timeStamp, source);
    const counts = this.pressSources ??= {};
    counts[source] = (counts[source] ?? 0) + 1;
    if (this.lastSource && this.lastSource !== source) {
      this.note(`response source changed from ${this.lastSource} to ${source}`);
      this.emit({ type: "press-source", source, previous: this.lastSource, counts: { ...counts } });
    } else if (!this.lastSource) this.emit({ type: "press-source", source, previous: null, counts: { ...counts } });
    this.lastSource = source;
  }

  /** Every frame, before rendering: `t` is the frame's time. */
  frame(t) {
    const { run, task } = this;
    run?.frame(t);
    if (this.clock && this.sink.server && run?.state === "running" && run.elapsed(t) >= this.nextClockAt) {   // every minute, in the background
      this.nextClockAt += 60;
      this.clock.measure("during", run.elapsed(t), 5).then((m) => m?.ok && this.emit({ type: "clock", clock: this.clock.summary() }));
    }
    if (task) task.frame(t, run.elapsed(t), run.state);
    if (t - this.lastStatus > 250) {
      this.lastStatus = t;
      if (this.running) {
        this.emit({ type: "status", status: run.status(t),
          saving: { mode: this.sink.mode, sent: this.sink.sent, error: this.sink.broken ? String(this.sink.broken.message || this.sink.broken) : null },
          audio: { running: this.audio.running, late: task.late, stray: task.stray } });
      }
    }
  }

  async finish(summary) {
    const { sink } = this;
    this.task.end(summary.end_unix_ms - performance.timeOrigin, summary.status === "completed");
    // the end text stays on the gray until the next setup (an aborted session ends on the plain gray)
    this.stage.show(IDLE, { text: summary.status === "completed" ? this.textOf({ text: "session_end" }) : null });
    if (sink.server) await this.clock.measure("end", summary.session_s, 8);
    this.emit({ type: "clock", clock: this.clock.summary() });
    if (this.calibration && !this.calibration.empty) sink.write(this.files.calibration, this.calibration.csv(true));
    if (this.gazeEnd && !this.gazeEnd.empty) sink.write(this.files.gaze_end, this.gazeEnd.csv(true));
    sink.write("session.json", JSON.stringify(this.sessionInfo({ status: summary.status, summary }), null, 1));
    const complete = await sink.flush();
    this.emit({ type: "done", summary, folder: sink.folder, saving: sink.mode, diskComplete: sink.server ? complete : null,
      diskError: sink.broken ? String(sink.broken.message || sink.broken) : null, files: sink.snapshot() });
  }

  sessionInfo(extra = {}) {
    const { config, plan, task, sink } = this;
    return {
      app: "validation-task", app_version: APP_VERSION, mode: this.mode,
      participant: config.participant, seed: config.participant, language: config.language,
      load_order: plan.phases.filter((p) => p.kind === "block").map((p) => p.level),
      // the schedule this participant ID drew: each block's level, visual kind, colour set and where its reference is
      schedule: plan.visual.blocks.map((b) => ({ block: b.block, level: b.level, half: plan.blocks.find((x) => x.block === b.block)?.round ?? null,
        visual: b.kind, colour_set: b.set, reference_position: b.reference_position, steps: b.steps, start_s: b.start,
        target_digit: plan.blocks.find((x) => x.block === b.block)?.targetDigit ?? null })),
      analysis: { reference_analysed: `last ${VISUAL.reference.duration - VISUAL.reference.settle} s of the ${VISUAL.reference.duration} s reference`,
        field_step_settle_s: VISUAL.step.settle, colour_sets: Object.fromEntries(VISUAL.colour.sets.map((k) => [k, { Y: COLOUR_SETS[k].Y, paler: COLOUR_SETS[k].paler }])) },
      prelude: { calibration: plan.options.calibration, duration_s: plan.pre.duration,
        calibration_sequence: plan.pre.calibration ? `${sequenceName().name}, scrambled by participant ID (cwtool.calibration.scrambled(${sequenceName().cwtool}, participant))` : null },
      display: { ...this.display(), gaze_circle_radius_deg: GAZE_RADIUS },
      luminance: "nominal sRGB (no display profile); natural scenes: not computed",
      scenes: this.scenes ? sceneInfo(this.scenes.manifest, this.scenes.ids) : usesScenes(plan) ? { error: this.scenesError ?? "not loaded" } : "not used",
      audio: { ...this.audio.info(), language: config.language, onsets: "expected time the sound leaves the output (Web Audio output timestamp)" },
      nback: task ? { scores: task.scores, stray_presses: task.stray, late_cues: task.late, response_sources: this.pressSources ?? {},
        responses: this.mode === "vr" ? "controller trigger (select events, and the gamepad's first button read each frame; see display.input for what the browser reported); keys on the control page" : [...RESPONSE_KEYS, "any mouse button"] } : null,
      files: this.files,
      clock: this.clock?.summary() ?? null,
      saving: sink.mode, server_folder: sink.server ? sink.folder : null,
      browser: navigator.userAgent,
      notes: this.notes,
      ...extra,
    };
  }
}
