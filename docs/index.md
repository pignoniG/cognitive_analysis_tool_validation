# Validation Task

A web presenter for validating the [Cognitive Workload Tool](https://github.com/pignoniG/cognitive_analysis_tool)
(cwtool 2.0) for the reworked 2.0 paper. Participants do an auditory n-back (0- to 2-back) while the light reaching
the eye changes in known ways. The pupil, the heart rate and possibly skin conductance are recorded, and the analysis
should show that ΔPD follows the load and not the light.

- **Glasses** (Pupil Core, Pupil Neon): the stimuli are on a large monitor in a dark room. The experimenter's control
  window opens a full-screen stimulus window on the participant's display.
- **VR** (Meta Quest 3 with Pupil Neon, Varjo XR-4): the same stimuli inside the headset, through WebXR (three.js), started from the desktop
  page.

Each participant code seeds the session: the order of the load blocks, the visual sequence in each block and the
n-back sequences. The same code always gives the same session.

## Status

| Part | State |
|---|---|
| [Design](design.md) | reworked in December 2026 (Group Fields); Group Scenes not built |
| Seeded generators (load order, visual timeline, n-back) and file formats | done, with tests |
| Local server (`server.py`): saves sessions, password, clock offset | done, with tests |
| Docker image and compose files for a server, with persistent data ([deploying](deploying.md)) | written; not yet built on a server |
| Session preview (`index.html`) | done |
| Screen presenter: control page, stimulus window, all visual conditions, timing, pause, logging ([running a session](running.md)) | done; scenes are placeholders |
| n-back audio: Kokoro clips in Italian and English, scheduling on the audio clock, responses, scores | done; voices to be judged |
| VR mode: the same session in the headset through WebXR, controller responses, pause when the headset leaves VR | written; not yet tried on a headset |
| Scenes: four Poly Haven panoramas (8k for the headset, a 16k crop for the monitor) | done |
| Calibration (cwtool's time-course sequence, first in the recording), the n-back practice (not used by the design) | done |
| December 2026 rework: 0- to 2-back, block-locked references, bright set at gray 182, no fixation marker, end gaze check, response sources | done, with tests |
| zip download and crash recovery, photometry | to do, in this order |

## Running the preview

```sh
python server.py
```

Open <http://localhost:8000>, type a participant ID and the monitor's height and viewing distance. The page shows:

- the load phases and the visual steps on one time axis;
- the schedule: per block the level, grayscale or colour set and the steps;
- the digits of every n-back block, with targets and lures marked.

**Download plan (JSON)** saves all of it.

## Tests

```sh
npm test
python -m unittest discover tests
```

The JavaScript tests check the generators against the design: for 40 participant codes they check the exact target
and lure counts, a reference and five steps in every block, one grayscale and one colour block per level, both colour
sets, and the event_log columns cwtool reads. A generated event_log has also been read with cwtool's `read_event_log`.
