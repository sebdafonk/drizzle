# Novation SL MK3

The PC program can drive a Novation SL MK3 (SL MkIII) in both directions: its pads, buttons, knobs and faders control Drizzle, and its LEDs and five screens show what Drizzle is doing. Nothing changes on the SL (no firmware, no template to load). The web app and the VST3 are not concerned.

**This has only been tested without the device** (a simulated SL in the program). The protocol comes from two public drivers ([GP-SL-MK3](https://github.com/WidnerM/GP-SL-MK3) and the SL MkIII script of Ableton Live), not from Novation's guide.

![SL MK3 help](images/sl-help.png)

## Turning it on

1. Plug the SL in and close any program that uses it.
2. In Drizzle: right-click > **MAPPING** > **SL MK3** (or **MIDI** key, then **SL MK3**), and press **Start**.
3. On the SL, press **InControl**.

The choice is remembered. Right-click > **MAPPING** > **SL MK3 HELP** shows every control. The keys of the SL play Drizzle as any MIDI keyboard.

## Layout

| SL MK3 | Drizzle |
|---|---|
| 16 pads | The 16 steps in Steps, 16 keys otherwise; in Grid, the 16 cells of one line (arrows left of the pads: other lines) |
| 8 buttons above the pads | Arm the tape tracks. SHIFT: solo. ALT: mute |
| 16 buttons, first row | The 8 engines |
| 16 buttons, second row | The 7 effects; the eighth: next page (Sound, Envelope, LFO...) |
| Knobs 1 to 4 | The four dials of the window (Tape page: the master section) |
| Knobs 5 to 8 | Tempo, volume of the armed track, position on the tape, sequencer mode |
| 8 faders | Volume of the 8 tape tracks |
| GRID | Seq on or off. SHIFT: Write |
| OPTIONS | Scale. SHIFT: Chords |
| Round buttons right of the pads | ALT (hold), pads: keys or sequencer |
| Arrows left of the screens | Octave |
| Arrows beside the 16 buttons | Play view, Tape view (SHIFT: Album) |
| DUPLICATE, CLEAR | Hold, Undo |
| TRACK < > | Previous, next track |
| PLAY, STOP, REC, LOOP | Play or stop, stop, record, loop (SHIFT: Click) |
| Rewind, forward | Back to the start, 1 s further |

**Faders.** They are not motorised: a fader does nothing until it reaches the volume shown. Until then its LED is pale white.

## To check on the device

LEDs and colours (the 8 track buttons, PLAY and LOOP use the SL's colour palette), text on the screens, direction and speed of the knobs, faders, ports found on Windows.
