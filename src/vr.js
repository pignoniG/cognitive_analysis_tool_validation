// The headset (Varjo XR-4 through WebXR). The control page itself runs the session and draws it in the headset:
// the same Presenter as the monitor's stimulus window, with a WebXR renderer. Responses are the controller's
// trigger. If the headset's session ends during a run (the headset taken off, the runtime restarting), the run is
// paused, so the experimenter can enter VR again and resume.
//
// The headset's display, for the nominal luminance in visual_log.csv, is cwtool's Varjo profile: a 120° × 105°
// field (tan-projected like the Varjo capture video the analysis reads).

import { configureRenderer } from "./stage.js";
import { rad } from "./geometry.js";
import { Presenter } from "./presenter.js";
import { setSession, viewCounter } from "./xrcompat.js";

export const VR_DISPLAY = { vfov: 105, aspect: Math.tan(rad(60)) / Math.tan(rad(52.5)), field_deg: [120, 105],
  source: "cwtool Varjo XR-4 profile" };

let threeLoad = null;
const loadThree = () => (threeLoad ??= import("../vendor/three-slim.module.js").catch((e) => { threeLoad = null; throw e; }));

export async function vrSupported() {
  try { return !!navigator.xr && (await navigator.xr.isSessionSupported("immersive-vr")); } catch { return false; }
}

/** The headset side. `emit` gets the Presenter's messages, plus `{ type: "vr", presenting, ... }`. */
export async function createVR({ emit }) {
  const THREE = await loadThree();
  // The GL context must be XR-compatible from the start: making it so afterwards makes the browser recreate it
  // (context lost and restored), which invalidates the session's layer (a black headset). As in the calibration tool.
  const canvas = document.createElement("canvas");
  // Multisampled, so the fixation point and the gaze check's point have smooth edges (a full field has none).
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, xrCompatible: true });
  if (!gl) throw new Error("WebGL 2 is not available.");
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
  configureRenderer(THREE, renderer);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  renderer.xr.setFoveation(0);

  let session = null, display = { ...VR_DISPLAY, presenting: false };
  const presenter = new Presenter({
    THREE, renderer, mode: "vr", emit, display: () => display,
    headYaw: () => {
      // yaw of the head (rotation about the vertical axis, Y-X-Z order) from the camera's quaternion
      const q = presenter.stage.camera.quaternion;
      return Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
    },
  });
  const camera = presenter.stage.camera;

  // The participant's trigger. WebXR reports it as `selectstart` on the session; the controller's own gamepad is read
  // every frame as well, in case a runtime exposes the controller without sending the event. Both are counted
  // (session.json, display.input) and the control page shows them, so a controller that is not seen is found before the
  // session starts. A press seen by both within 150 ms counts once.
  const input = { select_events: 0, polled_edges: 0, by_hand: {}, buttons: {}, sources: [] };
  const held = new WeakMap();                                         // input source -> which buttons were down
  let lastPress = -Infinity;
  // which layer three.js draws into (xrcompat.js), and what the session says about the view, frame by frame
  let renderPath = null, view = viewCounter();
  // `tracked_hand`: a hand seen by hand tracking rather than a controller (hand tracking should be off: a pinch is a press)
  const sources = () => [...(session?.inputSources ?? [])].map((x) => ({ hand: x.handedness, ray: x.targetRayMode, tracked_hand: !!x.hand,
    profile: x.profiles?.[0] ?? null, gamepad: !!x.gamepad, buttons: x.gamepad?.buttons.length ?? 0 }));
  const bump = (map, key) => { map[key] = (map[key] ?? 0) + 1; };
  /** Put what the session lists and counts now into the display's record (session.json) and tell the control page. */
  const report = () => {
    display = { ...display, input: { ...input, sources: sources() }, view: { ...view.counts, unseen: view.unseen } };
    emit(state());
  };
  const respond = (t, counter, hand) => {
    input[counter]++;
    bump(input.by_hand, `${hand || "?"} ${counter === "select_events" ? "select" : "gamepad"}`);
    if (t - lastPress >= 150) { lastPress = t; presenter.press(t, `trigger ${hand || "?"}`); }
    report();
  };
  const pollTrigger = (t) => {
    for (const x of session?.inputSources ?? []) {
      const was = held.get(x) ?? [];
      const now = (x.gamepad?.buttons ?? []).map((b) => !!b.pressed);
      now.forEach((down, i) => {
        if (!down || was[i]) return;
        bump(input.buttons, `${x.handedness || "?"}:${i}`);         // every button, so an unexpected mapping shows
        if (i === 0) respond(t, "polled_edges", x.handedness);      // the trigger, in the xr-standard mapping
      });
      held.set(x, now);
    }
  };

  // The loop runs on the headset's frames while presenting and on the page's otherwise, so a pause or an abort
  // still takes effect with the headset off. Head-locked parts hang from the camera, so the camera takes this
  // frame's head pose before rendering (three.js would otherwise update it after the scene, a frame late).
  renderer.setAnimationLoop((t) => {
    if (renderer.xr.isPresenting) {
      renderer.xr.updateCamera(camera); pollTrigger(t);
      view.frame(session, renderer.xr.getFrame(), renderer.xr.getReferenceSpace());
    }
    presenter.frame(t);
    if (renderer.xr.isPresenting) renderer.render(presenter.stage.scene, camera);
  });

  const state = () => ({ type: "vr", presenting: !!session, frameRate: session?.frameRate ?? null,
    renderPath, view: { ...view.counts, unseen: view.unseen },
    blend: session?.environmentBlendMode ?? null, visibility: session?.visibilityState ?? null,
    input: { ...input, sources: sources() } });

  return {
    presenter,
    get presenting() { return !!session; },
    /** Call from the click that enters VR: the session request needs its user activation. */
    async enter({ compatible = true } = {}) {
      if (session) return;
      const request = navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local"] });
      presenter.unlockAudio();
      const s = await request;
      try {
        if (!gl.getContextAttributes()?.xrCompatible && gl.makeXRCompatible) await gl.makeXRCompatible();
        renderPath = await setSession(renderer.xr, s, compatible);
      } catch (e) {
        s.end().catch(() => {});
        throw new Error(`${e.message} The browser must run on the graphics card the headset is connected to.`);
      }
      session = s;
      view = viewCounter();
      display = { ...VR_DISPLAY, presenting: true, frame_rate_hz: s.frameRate ?? null, render_path: renderPath,
        supported_frame_rates: s.supportedFrameRates ? [...s.supportedFrameRates] : null, input: { ...input, sources: sources() } };
      s.addEventListener("selectstart", (e) => respond(e.timeStamp, "select_events", e.inputSource?.handedness));
      s.addEventListener("squeezestart", (e) => { bump(input.by_hand, `${e.inputSource?.handedness || "?"} squeeze`); emit(state()); });
      // The list is also read every half second: a runtime may list the controllers before the listener below
      // exists, or hide them while the view is "visible-blurred"; the control page must show what the session says now.
      let seen = "";
      const watch = setInterval(() => {
        const key = JSON.stringify([s.visibilityState, sources(), view.unseen]);
        if (key === seen) return;
        seen = key;
        report();
      }, 500);
      presenter.note(`VR picture drawn into: ${renderPath}`);
      s.addEventListener("visibilitychange", () => presenter.note(`VR view: ${s.visibilityState}`));
      s.addEventListener("inputsourceschange", () => {
        const list = sources();
        presenter.note(`VR input sources: ${list.length ? list.map((x) => `${x.hand || "?"} ${x.profile ?? "no profile"}${x.gamepad ? "" : " (no gamepad)"}`).join("; ") : "none"}`);
        report();
      });
      s.addEventListener("end", () => {
        clearInterval(watch);
        session = null;
        display = { ...display, presenting: false };
        if (presenter.running) { presenter.note("left VR during the session: paused"); presenter.pause(); }
        emit(state());
      });
      emit(state());
    },
    exit() { session?.end().catch(() => {}); },
  };
}
