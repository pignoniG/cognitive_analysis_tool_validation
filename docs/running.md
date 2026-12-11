# Running a session

## On a monitor

For the glasses campaigns (Pupil Core, Pupil Neon). The experimenter uses the control page on their own display;
the stimuli are shown in a second window, full screen on the participant's monitor, which also plays the n-back's
audio and takes the participant's responses.

### Before the participant arrives

1. **Monitor:** set a fixed brightness. Turn off HDR, automatic brightness, night shift and **local dimming**. Darken the room; the monitor should be the only
   light source.
2. **Audio:** wired headphones on the computer's own output (Bluetooth adds a delay the browser cannot measure
   well). Set a comfortable volume once and keep it for every participant.
3. **Start the server** on the computer that drives both displays:

    ```sh
    python server.py
    ```

    Then open <http://localhost:8000> in Chrome or Edge. The **Saving** line should read *to disk through
    server.py*. Without the server the page still works, but the files only exist in the browser until they are
    downloaded at the end.

4. **Set up:** type the participant code (site prefix and number: `DBL001`, `UNI001`, …), the monitor's visible
   **screen height** (cm, the lit area, not the bezel) and the **viewing distance** (cm, eye to screen). Choose the
   language; the stimulus window loads that language's clips.
5. **Check the plan.** The timeline shows the load blocks and the visual steps on one time axis (the gray references
   outlined, their analysed half dashed). The schedule table lists, per block, the level, grayscale or colour set, and
   the steps in order. The n-back table lists every block's digits. **Download plan (JSON)** saves all of it.

The design has **no practice**: the spoken instruction before each block is all the participant gets. The *n-back
practice* card (0-, 1- and 2-back with feedback tones, saved in its own folder) is kept for rehearsing the task.

### The stimulus window

6. **Open stimulus window.** In Chrome and Edge the page asks for permission to manage windows; allow it, and the
   window opens on the other display. Otherwise drag it there. Allow pop-ups if the browser blocks it.
7. **Click it, or press F,** to make it full screen. The *Stimulus window* line then shows its field of view in
   degrees, which should match the monitor. A warning appears if it is smaller than the screen height entered.
   The click also lets the window play sound (browsers allow audio only after a click or a key press in the page):
   the *Audio* line should read *ready*.
8. **Check the display (optional).** Click any step in the timeline to show it in the stimulus window, for example a
   colour step or a gaze check place.

### The session

9. **Start session.** The recording starts on the next frame. With *Calibration* ticked it begins with the
   5-minute **calibration**, which opens, after 5 s of gray, with a short tone, a second of gray, then 27 s in which the
   point, larger and with a white centre, jumps to 9 places, 3 s each (tell the participant to follow it with the eyes
   and look at its centre; the tone needs the computer's sound on); then the participant watches the field change
   colour, with nothing to do (there is no fixation point); then the session proper, which starts with its 90 s baseline. Untick the box to leave the calibration out. Tell the
   participant before starting that the first part is a colour sequence to watch, with nothing to do. Nothing but the
   stimulus is drawn in the stimulus window from then on.
10. **Responses** go to the stimulus window, so it must keep the focus: Space, Enter, a presentation clicker (Page
    Up/Down, the arrow keys, B, .) or any mouse button. On a one-computer set-up, do not click the control page
    during a block: the participant's presses would go there instead.
11. The **Load**, **Visual**, **Audio**, **Responses** and **Frames** lines follow the session: the current phase and
    the time left, the current block and step, late cues and stray presses, where the presses come from (a warning if
    that changes during the session), the frame rate and any dropped frames (a frame longer
    than 1.5 times the usual one). After each block its **scores** appear: hits, false alarms, d′, median reaction
    time.
12. **Pause** freezes the session. The stimulus stays as it is, the audio stops and the session clock stops. The
    running phase and step end at the pause, a *Pause* row is logged, and both continue from the resume. The digit
    being heard is marked *interrupted* and left out of the scores; the rest of the block follows after the resume.
    **Abort** ends the session and keeps what was shown and heard.
13. If the stimulus window leaves full screen (Esc), the session goes on: press F in it to go back. The exit is
    noted in `session.json`.

After the last block, an 8 s announcement (written and spoken) asks the participant to follow the dot, then comes the
second **gaze check** (the tone, then the point through the same 9 places), then the final rest. Once the session has
ended, the field thanks the participant and asks them to wait to be helped out of the headset or the glasses, until the
next setup.

At the end the *Saving* line confirms the folder on disk. The files are also listed for download, prefixed with
the folder name.

## In the headset

For the VR campaigns (Quest 3 with Neon at Deep Blue, Varjo XR-4 at UNIBO). On the Quest, **turn hand tracking off**
in its settings: a pinch would count as a press, and the *Stimulus window* line warns when the headset reports a hand. Here the control page runs the session itself and draws it in the headset; there
is no second window.

1. **On the Varjo computer**, start Varjo Base, then `python server.py`, and open <http://localhost:8000> in Chrome
   or Edge. WebXR needs `localhost` or HTTPS, and the browser must run on the graphics card the headset is connected
   to.
2. **Choose Headset (VR).** The *Stimulus window* line says whether a WebXR headset was found. The screen size and
   distance are not used.
3. **Set up** as on a monitor (participant, language) and check the plan.
4. **Enter VR.** The headset shows the gray field. The click also lets the page play sound;
   the participant's headphones must be on this computer's audio output.
   *Compatible rendering* (on by default) draws into the classic WebXR layer, which every runtime shows; off, the
   picture goes through a WebXR Layers projection layer, which a Quest 3 over Link in Chrome leaves dark while the
   session runs on. The *Stimulus window* line names the layer in use, and warns when the headset's session reports a
   view that is not visible or has no head pose for most frames. The page cannot see what the headset shows: with a
   new headset or browser, ask the participant what they see before starting.
5. **Start session** once the headset is on the participant and they are looking ahead. The field and the gaze check's
   point move with the head.
6. **Responses:** the controller's trigger. A clicker or key presses on this page work too. Before starting, press the
   trigger and read the *Stimulus window* line: it lists the controllers the browser sees and counts the presses it
   receives, by hand and by button; "NO CONTROLLER" or a count that does not move means the trigger will not register (on the
   first run only the left trigger did, open issue 5).
7. If the headset's session ends during the run (the headset taken off, the Varjo runtime restarting), the session
   **pauses**. Enter VR again, then Resume. The exit is noted in `session.json`.

The files are the same as on a monitor, in `sessions/<participant>_vr_<date>_<time>/`. Varjo's own recording (the
gaze CSV and the capture video) is started in Varjo Base as usual. The nominal luminance in `visual_log.csv` is
computed for cwtool's Varjo field of view (120° × 105°).

## Dry run in this page

**Dry run in this page** shows the stimulus in a frame on the control page instead of a second window. Use it to
rehearse or check the controls on one screen. Its sizes are not real (the frame is not the full screen), and its
files are saved like any session's, so delete those folders afterwards.

## Files

Each session writes `sessions/<participant>_screen_<date>_<time>/`:

| File | Content |
|---|---|
| `<date>_event_log.csv` | the load phases in cwtool's event_log format: copy it into the recording folder |
| `calibration_run_*.csv` | the calibration as played, in the calibration presenter's run format (cwtool's *Load sequence…* reads it, and `run_start_unix` finds the recording time from it) |
| `gaze_check_end_*.csv` | the second gaze check, in the same run format, gaze rows only |
| `visual_log.csv` | one row per visual step shown (the calibration steps included), with its block and level, condition (reference, gray, colour, …), colour, the seconds the analysis leaves out at its start, and the nominal luminance of the gaze circle and of the whole display |
| `nback_log.csv` | one row per digit heard: block, level, digit, target or lure, onset, response, reaction time, outcome, interrupted, response source |
| `session.json` | participant, the schedule drawn (per block: level, grayscale or colour set, reference position, steps), display geometry, frame statistics, pauses, the voice and the audio latencies, the n-back scores and response sources, notes |

All times are on the computer's clock, as Unix time and as local time with the UTC offset. Keep that clock in sync
(NTP) with the computers recording the eye tracker and the physiology.

The nominal luminance in `visual_log.csv` (`Y_gaze`, `Y_field`) is the relative luminance of the sRGB values,
averaged over area as a camera would: over cwtool's gaze circle (16.35° radius) and over the display. On a monitor
the part of the gaze circle beyond the screen counts as dark. Scenes have none yet (they need their panoramas
measured), and the `L_` columns (cd/m²) need a display profile.
