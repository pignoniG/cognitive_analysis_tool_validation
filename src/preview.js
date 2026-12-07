// Session preview: what a participant code generates (load phases, the visual sequence in the blocks, n-back blocks),
// drawn into the control page. `makePlan` builds the plan the stimulus window runs; `renderPreview` draws it.

import { SESSION } from "./config.js";
import { totalDuration } from "./load.js";

export { makePlan } from "./plan.js";

const $ = (s) => document.querySelector(s);
const SVG = "http://www.w3.org/2000/svg";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const TYPE_NAMES = {
  constant: "Gray 128", reference: "Gray reference", gray: "Gray step", colour: "Equal-luminance colour", gaze_check: "Gaze check",
  scenes: "Natural scenes", calibration: "Calibration", practice: "Practice",
};
// the condition row: a block's kind, and the parts outside the blocks
const KIND_COLOURS = { grayscale: "#9aa1b2", dim: "#5b4a9e", bright: "#b9a6f0", calibration: "#c9a227", gaze_check: "#2f7fb8" };
const KIND_NAMES = { grayscale: "Grayscale block", dim: "Colour block, dim set", bright: "Colour block, bright set", calibration: "Calibration", gaze_check: "Gaze check" };
const STATE_VAR = { rest: "--rest", "0-back": "--l0", "1-back": "--l1", "2-back": "--l2" };
const rgb = (c) => `rgb(${c.join(",")})`;
const mmss = (t) => { const s = Math.round(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
}
const tip = (node, text) => { el("title", {}, node).textContent = text; return node; };

/** A one-line summary of a plan. */
export function describePlan(plan) {
  const { phases, visual, pre } = plan;
  const session = totalDuration(phases) - pre.duration;
  const kinds = visual.blocks.map((b) => (b.kind === "grayscale" ? "gray" : b.set)).join(", ");
  return `${mmss(totalDuration(phases))} min` + (pre.calibration ? ` (calibration ${mmss(pre.duration)}, then the session ${mmss(session)})` : "") +
    `: ${visual.blocks.length} blocks, levels ${visual.blocks.map((b) => b.level).join(", ")}; visual ${kinds}.`;
}

/** Draw `plan`; `onStep(step)` is called when a step of the timeline is clicked. */
export function renderPreview(plan, { onStep } = {}) {
  drawTimeline(plan.phases, plan.visual, onStep);
  drawSchedule(plan.visual.blocks, plan.blocks);
  drawBlocks(plan.blocks);
}

function drawTimeline(phases, visual, onStep) {
  const T = totalDuration(phases), L = 92, W = 1100, x = (t) => L + ((W - L - 4) * t) / T;
  const svg = el("svg", { viewBox: `0 0 ${W} 150`, role: "img", "aria-label": "Session timeline" });
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  const text = (s, attrs) => { const t = el("text", { "font-size": 11, fill: v("--muted"), ...attrs }, svg); t.textContent = s; return t; };

  for (let m = 0; m * 60 <= T; m++) {
    el("line", { x1: x(m * 60), x2: x(m * 60), y1: 12, y2: 146, stroke: v("--line"), "stroke-width": m % 5 ? 0.5 : 1 }, svg);
    if (m % 5 === 0) text(`${m} min`, { x: x(m * 60) + 2, y: 10 });
  }
  text("Load", { x: 0, y: 34 });
  text("Condition", { x: 0, y: 64 });
  text("Stimulus", { x: 0, y: 108 });

  for (const p of phases) {
    const state = p.kind === "block" ? p.label : "rest";
    const r = el("rect", { x: x(p.start), y: 18, width: x(p.start + p.duration) - x(p.start), height: 26, fill: `var(${STATE_VAR[state]})` }, svg);
    tip(r, `${p.label}${p.kind === "instruction" ? ` (${p.level}-back next)` : ""}: ${mmss(p.start)}–${mmss(p.start + p.duration)}`);
    if (p.kind === "block") {
      const t = el("text", { x: (x(p.start) + x(p.start + p.duration)) / 2, y: 35, "text-anchor": "middle", "font-size": 12,
        "font-weight": 600, fill: p.level === 0 ? "#1c2030" : "#fff" }, svg);
      t.textContent = p.label;
    }
    if (p.kind === "calibration") {
      const t = el("text", { x: (x(p.start) + x(p.start + p.duration)) / 2, y: 35, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: v("--muted") }, svg);
      t.textContent = "Calibration";
    }
  }

  const bar = (a, b, kind, label) => tip(el("rect", { x: x(a), y: 52, width: Math.max(0.5, x(b) - x(a) - 0.5), height: 18, fill: KIND_COLOURS[kind] }, svg), label);
  const cal = (visual.pre ?? []).filter((st) => st.type === "calibration");
  if (cal.length) bar(cal[0].start, cal.at(-1).start + cal.at(-1).duration, "calibration", `Calibration: ${mmss(cal[0].start)}`);
  for (const b of visual.blocks) {
    const kind = b.kind === "grayscale" ? "grayscale" : b.set;
    bar(b.start, b.start + SESSION.block, kind, `Block ${b.block} (${b.level}-back): ${KIND_NAMES[kind]}, reference at step ${b.reference_position}`);
  }
  const gz = visual.steps.filter((st) => st.type === "gaze_check");
  if (gz.length) bar(gz[0].start, gz.at(-1).start + gz.at(-1).duration, "gaze_check", `Gaze check: ${mmss(gz[0].start)}`);

  for (const st of visual.steps) {
    const x0 = x(st.start), w = Math.max(0.5, x(st.start + st.duration) - x0);
    const g = el("g", onStep ? { style: "cursor: pointer" } : {}, svg);
    if (onStep) g.addEventListener("click", () => onStep(st));
    el("rect", { x: x0, y: 78, width: w, height: 60, fill: st.field ? rgb(st.field) : "#5b7f9e" }, g);
    if (st.type === "reference") {
      // the analysed second half
      el("rect", { x: x0 + w / 2, y: 80, width: w / 2 - 1, height: 56, fill: "none", stroke: "#fff", "stroke-width": 1.5, "stroke-dasharray": "3 2" }, g);
      el("rect", { x: x0, y: 78, width: w, height: 60, fill: "none", stroke: "#000", "stroke-width": 1 }, g);
    }
    tip(g, [`${st.block && st.type !== "constant" ? `Block ${st.block}, step ${st.step}` : st.colour} (${TYPE_NAMES[st.type]}), ${st.duration.toFixed(0)} s`,
      st.field ? `field ${st.field.join(", ")}${st.colour ? ` (${st.colour})` : ""}` : `scene ${st.scene}`, st.settle ? `first ${st.settle} s left out` : null].filter(Boolean).join("\n"));
  }
  $("#timeline").replaceChildren(svg);

  $("#legend").innerHTML =
    Object.entries(STATE_VAR).map(([s, c]) => `<span><i style="background:var(${c})"></i>${s === "rest" ? "Rest, instruction" : s}</span>`).join("") +
    Object.entries(KIND_NAMES).map(([k, n]) => `<span><i style="background:${KIND_COLOURS[k]}"></i>${n}</span>`).join("") +
    "<span>Stimulus row: the field's colour; the reference steps are outlined, their analysed second half dashed. Click a step to show it in the stimulus window.</span>";
}

function drawSchedule(visualBlocks, blocks) {
  const head = "<tr><th>Block</th><th>Half</th><th>Level</th><th>Visual</th><th>Steps (30 s each; the reference 60 s)</th></tr>";
  const rows = visualBlocks.map((b) => {
    const half = blocks.find((x) => x.block === b.block)?.round ?? "";
    const steps = b.steps.map((s, i) => (i + 1 === b.reference_position ? `<b>${esc(s)}</b>` : esc(s))).join(" · ");
    return `<tr><td>${b.block}</td><td>${half}</td><td>${b.level}-back</td><td>${b.kind === "grayscale" ? "grayscale" : `colour, ${b.set}`}</td><td>${steps}</td></tr>`;
  }).join("");
  $("#balance").innerHTML = `<thead>${head}</thead><tbody>${rows}</tbody>`;
}

function drawBlocks(blocks) {
  const head = "<tr><th>Block</th><th>Level</th><th>Start</th><th>Target</th><th>Digits</th></tr>";
  const rows = blocks.map((b) => {
    const digits = b.items.map((it) => (it.target ? `<b>${it.digit}</b>` : it.lure ? `<u>${it.digit}</u>` : it.digit)).join(" ");
    return `<tr><td>${b.block}</td><td>${esc(b.label)}</td><td>${mmss(b.start)}</td><td>${b.targetDigit ?? `${b.level} back`}</td>` +
      `<td class="digits">${digits}</td></tr>`;
  }).join("");
  $("#nback").innerHTML = `<thead>${head}</thead><tbody>${rows}</tbody>`;
}

export { mmss, TYPE_NAMES };
