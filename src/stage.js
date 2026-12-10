// The stimulus, drawn with three.js for both the monitor and the headset.
//
// No shading and no tone mapping, so every pixel shows the requested sRGB value (as in the calibration presenter).
// Head-locked parts hang from the camera: the uniform field (a sphere around the eye) and the gaze check's point, one
// unit in front of the eye, so a disc of angular diameter θ has radius tan(θ/2). There is no fixation marker: the point
// is shown only during the gaze checks. In the
// headset a natural scene is a panorama in the world, turned so its view direction is ahead when the scene starts. On
// the monitor (`flat`) it is a rectilinear crop of the panorama, a flat picture one unit ahead of the fixed camera,
// sized by its field of view: the same pixels per degree as the source, and no sphere to resample.

import { GAZE_CHECK, TEXT } from "./config.js";
import { rad } from "./geometry.js";
import { rngFrom } from "./rng.js";

/** The renderer settings both modes share. */
export function configureRenderer(THREE, renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.sortObjects = true;
}

// The sphere is mirrored so that the image centre faces -x; a quarter turn brings it ahead (-z).
const PANO_CENTRE = -Math.PI / 2;

export function createStage(THREE, renderer, { scenes = {}, flat = false } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 200);
  scene.add(camera);
  const material = (extra = {}) => new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false, depthWrite: false, ...extra });
  const setColour = (mat, [r, g, b]) => mat.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  const layer = (mesh, order, parent) => { mesh.renderOrder = order; mesh.frustumCulled = false; parent.add(mesh); return mesh; };

  const fieldMat = material({ side: THREE.BackSide });
  const field = layer(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), fieldMat), 0, camera);

  const panoGeo = new THREE.SphereGeometry(40, 128, 64);
  panoGeo.scale(-1, 1, 1);                      // seen from inside, not mirrored
  const panoMat = material();
  const pano = layer(new THREE.Mesh(panoGeo, panoMat), 1, scene);
  pano.visible = false;

  const viewMat = material();
  const view = layer(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), viewMat), 1, camera);
  view.position.z = -1;
  view.visible = false;

  const r0 = Math.tan(rad(GAZE_CHECK.diameter / 2)), r1 = Math.tan(rad(GAZE_CHECK.diameter / 2 + GAZE_CHECK.ring));
  const outlineMat = material(), dotMat = material();
  setColour(outlineMat, GAZE_CHECK.stroke);
  setColour(dotMat, GAZE_CHECK.centre);
  const outline = layer(new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), outlineMat), 3, camera);
  const dot = layer(new THREE.Mesh(new THREE.CircleGeometry(r0, 64), dotMat), 4, camera);
  outline.position.z = dot.position.z = -1;
  // The gaze check's point, at a direction (az, el) on the plane one unit ahead (headset) or a place on the screen.
  const placePoint = (gaze) => {
    outline.visible = dot.visible = !!gaze;
    if (!gaze) return;
    let x, y;
    if (gaze && gaze.x !== undefined) {         // monitor: a fraction of the screen, as the calibration presenter places it
      const h = Math.tan(rad(camera.fov / 2));
      x = (2 * gaze.x - 1) * h * camera.aspect;
      y = (1 - 2 * gaze.y) * h;
    } else {                                    // headset: a direction from the head
      const az = rad(gaze.az ?? 0), el = rad(gaze.el ?? 0);
      x = Math.tan(az);
      y = Math.tan(el) / Math.cos(az);
    }
    for (const m of [outline, dot]) m.position.set(x, y, -1);
  };

  // A text on the field (the calibration's instructions and end message): lines drawn on a canvas, on a plane one unit
  // ahead fixed to the head (headset) or centred on the screen, TEXT.widthDeg wide at most.
  const textCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
  let textTexture = null;                       // a new one for each text: its canvas changes size
  const textMat = material({ transparent: true });
  const textPlane = layer(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), textMat), 5, camera);
  textPlane.position.z = -1;
  textPlane.visible = false;
  let textShown = null, textAspect = 1;
  const fitText = () => {
    let w = 2 * Math.tan(rad(TEXT.widthDeg / 2));
    if (flat) w = Math.min(w, 0.9 * 2 * Math.tan(rad(camera.fov / 2)) * camera.aspect);
    textPlane.scale.set(w, w * textAspect, 1);
  };
  const setText = (lines) => {
    const key = lines ? lines.join("\n") : null;
    if (key === textShown) return;
    textShown = key;
    textPlane.visible = !!lines && !!textCanvas;
    if (!textPlane.visible) return;
    const width = 2048;
    const line = Math.round(width * Math.tan(rad(TEXT.lineDeg)) / (2 * Math.tan(rad(TEXT.widthDeg / 2))));
    textCanvas.width = width;
    textCanvas.height = Math.ceil(line * (lines.length + 0.5));
    const g = textCanvas.getContext("2d");
    g.clearRect(0, 0, textCanvas.width, textCanvas.height);
    g.fillStyle = `rgb(${TEXT.colour.join(",")})`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fit = (text, size) => {               // a line too long for the width is drawn smaller
      g.font = `${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      const m = g.measureText(text).width;
      return m > 0.96 * width ? size * 0.96 * width / m : size;
    };
    const size = Math.min(...lines.filter(Boolean).map((l) => fit(l, Math.round(line * 0.62))));
    g.font = `${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    lines.forEach((l, k) => g.fillText(l, width / 2, line * (k + 0.75)));
    textAspect = textCanvas.height / textCanvas.width;
    textTexture?.dispose();
    textTexture = new THREE.Texture(textCanvas);
    textTexture.colorSpace = THREE.SRGBColorSpace;
    textTexture.generateMipmaps = false;
    textTexture.minFilter = THREE.LinearFilter;
    textTexture.needsUpdate = true;
    textMat.map = textTexture;
    textMat.needsUpdate = true;
    fitText();
  };

  const textures = new Map();
  const textureFor = (id) => {
    if (!textures.has(id)) {
      const t = new THREE.Texture(scenes[id]?.image ?? placeholderPanorama(id));
      if (flat) t.generateMipmaps = false, t.minFilter = THREE.LinearFilter;   // shown at about 1:1
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() ?? 1);
      t.needsUpdate = true;
      renderer.initTexture?.(t);               // uploaded now, not in the frame the scene appears in
      textures.set(id, t);
    }
    return textures.get(id);
  };

  let current = null;
  return {
    scene, camera,
    /** The panoramas to use, `{ id: { image, yaw } }` (`yaw`: degrees from the image centre to the view direction). */
    setScenes(loaded) {
      for (const t of textures.values()) t.dispose();
      textures.clear();
      for (const id of Object.keys(scenes)) delete scenes[id];
      Object.assign(scenes, loaded);
      for (const id of Object.keys(loaded)) textureFor(id);
      const shown = current;                     // a scene on show was a placeholder: draw it again
      current = null;
      if (shown?.scene) this.show(shown);
    },
    /** Show `step`. `headYaw` (radians) turns a panorama so its view direction is straight ahead; `text`, lines to
     *  write on it (null: none). */
    show(step, { headYaw = 0, text = null } = {}) {
      setText(text);
      if (step.scene) {
        if (current?.scene !== step.scene) {
          const sc = scenes[step.scene];
          if (flat) {
            viewMat.map = textureFor(step.scene);
            viewMat.needsUpdate = true;
            const [w, h] = sc?.fov ?? [90, 60];
            view.scale.set(2 * Math.tan(rad(w / 2)), 2 * Math.tan(rad(h / 2)), 1);
          } else {
            panoMat.map = textureFor(step.scene);
            panoMat.needsUpdate = true;
            pano.rotation.y = headYaw + PANO_CENTRE + rad(sc?.yaw ?? 0);
          }
        }
        pano.visible = !flat;
        view.visible = flat;
        field.visible = false;
      } else {
        view.visible = false;
        setColour(fieldMat, step.field);
        renderer.setClearColor(fieldMat.color);
        field.visible = true;
        pano.visible = false;
      }
      placePoint(step.gaze ?? null);
      current = step;
    },
    /** Screen mode: a camera whose vertical field is the canvas's real angular height. */
    fitScreen(vfov, aspect) {
      camera.fov = vfov;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      if (current?.gaze) placePoint(current.gaze);      // a screen place follows the canvas
      fitText();
    },
    dispose() {
      for (const t of textures.values()) t.dispose();
      textTexture?.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    },
  };
}

/** A stand-in panorama until the real ones are chosen: sky, ground and blocks, with a brightness of its own
 *  (seeded by the id), so the scene condition can be run and logged end to end. */
export function placeholderPanorama(id, w = 2048, h = 1024) {
  const rng = rngFrom(`placeholder/${id}`);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const k = 0.15 + 0.85 * rng();               // overall brightness of this scene
  const tone = (v) => Math.round(255 * Math.min(1, v * k));
  const sky = g.createLinearGradient(0, 0, 0, h / 2);
  sky.addColorStop(0, `rgb(${tone(0.45)},${tone(0.6)},${tone(0.95)})`);
  sky.addColorStop(1, `rgb(${tone(0.85)},${tone(0.9)},${tone(1)})`);
  g.fillStyle = sky; g.fillRect(0, 0, w, h / 2);
  g.fillStyle = `rgb(${tone(0.35)},${tone(0.32)},${tone(0.25)})`; g.fillRect(0, h / 2, w, h / 2);
  for (let i = 0; i < 40; i++) {
    const bw = 40 + rng() * 200, bh = 30 + rng() * 260, v = 0.1 + 0.9 * rng();
    g.fillStyle = `rgb(${tone(v)},${tone(v * (0.8 + 0.2 * rng()))},${tone(v * (0.7 + 0.3 * rng()))})`;
    g.fillRect(rng() * w, h / 2 - bh, bw, bh);
  }
  return c;
}
