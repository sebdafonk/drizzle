# Builds the manual: a PDF file, and the same pages as pictures for the app.
#   python3 manual/shots.py /tmp/ms   (then put a picture of the plugin window in /tmp/ms/vst.png)
#   python3 manual/build.py /tmp/ms
import sys, json, re, pathlib, subprocess, base64
from playwright.sync_api import sync_playwright
from PIL import Image
here = pathlib.Path(__file__).resolve().parent; root = here.parent; shots = pathlib.Path(sys.argv[1]).resolve(); marks = json.load(open(shots / 'marks.json'))
VERSION = re.search(r'Version (\d{4}-\d\d-\d\d \w+)', (root / 'app.js').read_text(encoding='utf-8')).group(1)
def fig(name, width='100%', on=None):
    dots = ''.join(f'<i style="left:{x:.2f}%;top:{y:.2f}%">{k}</i>' for k, (x, y) in marks.get(name, {}).items()) if on else ''
    ext = 'png' if name == 'vst' else 'jpg'; return f'<figure style="width:{width}"><img src="{shots.as_uri()}/{name}.{ext}">{dots}</figure>'
def table(head, rows, w, cls=''): return f'<table class="{cls}"><colgroup>{"".join(f"<col style=width:{x}%>" for x in w)}</colgroup><tr>{"".join(f"<th>{h}</th>" for h in head)}</tr>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</table>'
def key(rows): return '<div class="key">' + ''.join(f'<p><i>{k}</i><span><b>{n}</b> {t}</span></p>' for k, n, t in rows) + '</div>'
def steps(*s): return '<ol>' + ''.join(f'<li>{x}</li>' for x in s) + '</ol>'
def tip(t): return f'<p class="tip">{t}</p>'
G, V, R, B = ('<u class=g></u>', '<u class=v></u>', '<u class=r></u>', '<u class=b></u>')

def pages():
    P = []
    P.append(f'''<header><img src="{root.as_uri()}/dafonk.svg"><div><h1>Drizzle</h1><p>User manual. A pocket studio: eight synths, seven effects, six sequencers and an eight-track tape.</p></div></header>
{fig('play', on=1)}{key([
 (1, 'Synths.', 'Eight ways to make a sound.'), (2, 'Screen.', 'The drawing follows the sound and the dials.'),
 (3, 'Dials.', 'Drag up or to the right.'), (4, 'Pages.', 'Sound, Envelope, Voice, LFO, Seq.'),
 (5, 'Presets.', 'Ready-made sounds, and yours.'), (6, 'Effects.', 'Seven effects to stack.'),
 (7, 'Tape.', 'Overview. Tap to open it.'), (8, 'Keyboard.', 'Lower on the key is louder.'),
 (9, 'Scale, Chords.', 'Scales and chords.'), (10, 'Oct.', 'One octave up or down.'),
 (11, 'Views.', 'Play, Tape, and Album when there is one.'), (12, 'Skin.', 'Dark or light front.'),
 (13, 'Seq, Click.', 'Sequencer and metronome.'), (14, 'Tempo.', 'From 40 to 220. Hold to run.'),
 (15, 'Transport.', 'Back to start, play, record.'), (16, 'Manual, Donate.', 'This manual, and a way to support DAFONK.'), (17, 'Drizzle.', 'Menu: projects, Import, Export.')])}
<h2>First sound</h2>{steps('Turn the volume up a little and tap <b>Start</b>.', 'Pick a synth on the left and play.', 'Turn the four dials, then tap an effect on the right.', 'Tap the red dot: what you play goes to the tape.')}''')
    d = lambda a, b, c, e: [G + ' ' + a, V + ' ' + b, R + ' ' + c, B + ' ' + e]
    P.append(f'''<h1>The synths</h1><p>Each synth has four dials, always in the same order: green, lavender, red, blue. It keeps its settings when you move to another one.</p>
{table(['Synth', G, V, R, B], [
 [f'<b>String</b><br>Plucked string', '<b>Tension</b><br>From soft to metallic', '<b>Brightness</b><br>How bright it is', '<b>Breath</b><br>Air while the key is held', '<b>Decay</b><br>How long it rings'],
 [f'<b>Cluster</b><br>Stack of saws', '<b>Spread</b><br>Detune', '<b>Voices</b><br>1 to 6 oscillators', '<b>Filter</b><br>Opens the filter', '<b>Motion</b><br>Slow movement'],
 [f'<b>FM</b><br>Bells, pianos', '<b>Ratio</b><br>12 ratios between the two waves', '<b>Depth</b><br>How rich it is', '<b>Feedback</b><br>Grit', '<b>Bite</b><br>How long the bite lasts'],
 [f'<b>Waves</b><br>Wave and filter', '<b>Shape</b><br>Sine, triangle, saw, pulse', '<b>Width</b><br>Pulse width', '<b>Filter</b><br>Opens the filter', '<b>Drift</b><br>Wandering pitch'],
 [f'<b>Vapor</b><br>Analogue, Sound page', '<b>Cutoff</b><br>Opens the filter', '<b>Resonance</b><br>Filter accent', '<b>Filter envelope</b><br>No effect at a quarter', '<b>Chorus</b><br>Stereo width'],
 [f'<b>Vapor</b><br>Mix page', '<b>Saw to pulse</b><br>From saw to pulse', '<b>Pulse width</b><br>Width of the pulse', '<b>Sub</b><br>One octave below', '<b>Noise</b><br>Noise'],
 [f'<b>Digital</b><br>Games, metal', '<b>Sync</b><br>Shouting overtones', '<b>Ring</b><br>Amount of ring modulation', '<b>Crush</b><br>Broken-down sound', '<b>Detune</b><br>Pitch of the ring'],
 [f'<b>Drums</b><br>24 drum sounds', '<b>Pitch</b><br>±1 octave, centre at the top', '<b>Length</b><br>How long', '<b>Tone</b><br>Lower is duller', '<b>Drive</b><br>Saturation'],
 [f'<b>Sampler</b><br>One sound, all the keys', '<b>Pitch</b><br>±1 octave, centre at the top', '<b>Start</b><br>Where it starts', '<b>Length</b><br>How long', '<b>Tone</b><br>Lower is duller']], [19, 21, 20, 20, 20], 'dense')}
<h2>Envelope</h2>{table([G + ' Attack', V + ' Decay', R + ' Sustain', B + ' Release'], [['Time to rise', 'Time to fall', 'Level while held', 'Time after you let go']], [25, 25, 25, 25])}
<p>All synths share the envelope. Drums does not use it.</p>
<h2>Voice</h2>{table(['Poly', 'Mono', 'Legato', 'Unison'], [['Several notes at once', 'One note at a time, struck again on every key', 'One note at a time, tied when keys overlap', 'Like Mono, with 2 to 7 stacked voices']], [25, 25, 25, 25])}
<p><b>Portamento</b> slides from note to note, from 10 ms to 3 s. In Legato, only tied notes slide. <b>Detune</b> and <b>Voices</b> only matter in Unison. Each synth has its own settings; Drums stays in Poly.</p>
{tip('<b>Double-click</b> a dial to put it back to its original value.')}''')
    P.append(f'''<h1>Playing</h1><h2>Presets</h2><p>Tap a sound to load it. The tabs sort synths, kits and samples, and Search looks for a name. <b>Save current sound</b> keeps the synth, its dials, the envelope, the voices and the LFO.</p>
<h2>Scales and chords</h2>{table(['', 'What it does'], [['<b>Scale</b>', 'Pick a note and one of eleven scales. Keys outside the scale go dark and play the scale note just below. A dot marks the root.'], ['<b>Chords</b>', 'One key plays a whole chord. <b>Triad</b>, <b>7th</b> and <b>9th</b> follow the scale. The others (Major, Minor, Sus 4…) keep the same shape everywhere.'], ['<b>Drums</b>', 'Scales and chords are off: every key is a sound.']], [16, 84])}
<h2>The effects</h2>{table(['Tap', 'Result'], [['An effect that is off', 'It turns on and shows its four dials.'], ['One that is on, not shown', 'Its dials show. It stays on.'], ['The one shown', 'It turns off and the synth comes back.']], [34, 66])}
{table(['Effect', G, V, R, B], [
 [f'<b>Echo</b><br>Tape echo', '<b>Time</b><br>' + 'Loop length', '<b>Speed</b><br>' + 'Slower: longer, darker', '<b>Feedback</b><br>' + 'How many repeats', '<b>Send</b><br>' + 'Amount sent'],
 [f'<b>Spring</b><br>Spring reverb', '<b>Tone</b><br>' + 'Brightness', '<b>Turns</b><br>' + 'Springiness', '<b>Damp</b><br>' + 'Higher is shorter', '<b>Level</b><br>Amount'],
 [f'<b>Grid</b><br>Resonant mesh', '<b>Width</b><br>' + 'Width', '<b>Height</b><br>' + 'Height', '<b>Feedback</b><br>' + 'How long', '<b>Mix</b><br>Amount'],
 [f'<b>Drive</b><br>Filter and drive', '<b>Cutoff</b><br>' + 'Frequency', '<b>Resonance</b><br>' + 'Accent', '<b>Shape</b><br>' + 'Low-pass to high-pass', '<b>Drive</b><br>Saturation'],
 [f'<b>Phone</b><br>Broken line', '<b>Tone</b><br>' + 'Pitch of the bits', '<b>Cycles</b><br>' + 'Size of the bits', '<b>Repeats</b><br>' + 'Repeats', '<b>Mix</b><br>Amount'],
 [f'<b>Impact</b><br>Harder attacks', '<b>Focus</b><br>' + 'Frequency it listens to', '<b>Punch</b><br>' + 'Force of the attack', '<b>Rounds</b><br>' + '1 to 24 passes', '<b>Power</b><br>' + 'Amount and push'],
 [f'<b>Tilt</b><br>Echo that slips', '<b>Shift</b><br>' + 'Frequency shift', '<b>Delay</b><br>' + '1 to 600 ms', '<b>Feedback</b><br>' + 'Repeats', '<b>Side</b><br>' + 'Left goes down, right goes up']], [22, 19, 20, 20, 19], 'dense')}
<p>Effects that are on together always run in this order: Drive, Impact, Phone, Tilt, Grid, Echo, Spring.</p>''')
    P.append(f'''<h1>LFO</h1><p>A slow wave moves a setting by itself. Each synth has its own, on the <b>LFO</b> page of the Play screen. The tab keeps a green outline while it is on.</p>
{fig('lfo', '78%')}{table(['Dial', 'What it does'], [[G + ' <b>Speed</b>', 'Speed: from 4 bars to 1/32 with Sync, otherwise 0.05 to 20 Hz.'], [V + ' <b>Amount</b>', 'How much it moves.'], [R + ' <b>Shape</b>', 'Sine, Triangle, Ramp, Saw, Square, Steps ' + '(random jumps)' + ', Drift ' + '(smooth random).'], [B + ' <b>Destination</b>', 'Volume, pitch, a dial of the synth or of an effect that is on.']], [24, 76])}
{table(['Key', 'What it does'], [['<b>On / Off</b>', 'Turns the wave of this synth on or off.'], ['<b>Sync</b>', 'Locks the speed to the tempo.'], ['<b>Key</b>', 'The wave starts again at every note.']], [24, 76])}
<p>You can also tap the picture: the circle for Sync, the wave for the next shape, the right side for the next destination.</p>
{tip('<b>Try this.</b> Vapor, destination Cutoff, Speed at 1/4, Amount just past the middle: the filter opens and closes on every beat.')}
{tip('The LFO is part of the sound: it goes to the tape with your notes.')}''')
    P.append(f'''<h1>The sequencers</h1>{steps('Open the <b>Seq</b> page: the sequencer turns on.', 'Pick one of the six modes.', '<b>Hold a key</b>: the sequence plays. With <b>Hold</b> it goes on after you let go.', 'Tap <b>Seq</b> at the top to turn it off and play as usual.')}
<div class="modes">{''.join(f'<div>{fig("seq-" + n.lower())}<p><b>{n}.</b> {t}</p></div>' for n, t in [
 ('Steps', 'Step by step. Tap a step, then play: each note fills the next one. <b>Rest</b> leaves a gap, <b>Tie</b> holds, <b>Back</b> clears the last one.'),
 ('Grid', 'Tap or drag to light the boxes. With Drums the rows are Kick, Snare, Rim, Clap, Hat, Open, Tom and Bell.'),
 ('Draw', 'Draw a melody, over 32 or 16 points. At the very bottom, a point becomes a rest.'),
 ('Duo', 'Two keys, each with its own rhythm. Tap a box: rest, note, octave, fifth. <b>Two keys</b>: together, one after the other, or as a fill.'),
 ('Arp', 'Plays the held notes one by one. Order, 1 to 3 octaves, and an added note: octave, fifth or ninth.'),
 ('Rain', 'Each held note falls like a drop, in its own time, and may bounce. <b>Chance</b> skips some at random.')])}</div>
{table(['Setting', 'What it does'], [['<b>Rate, Swing, Gate</b>', 'Speed, shuffle and note length, in every mode.'], ['<b>Length, Direction</b>', '4 to 16 steps; forward, reverse, both ways or random.'], ['<b>Pattern</b>', 'Plays only some steps: 1 of 2, 3 of 4, 3 in 8…']], [27, 73])}
<p>In Steps, Grid and Draw, the <b>C3</b> key plays the sequence as written. The others transpose it. While the tape runs, everything stays in time.</p>''')
    P.append(f'''<h1>The tape</h1><p>Eight tracks of six minutes. The dashed lines mark the bars and follow the tempo.</p>{fig('tape', on=1)}{key([
 (1, 'Number.', 'Picks the track that records.'), (2, 'Mute, Solo.', 'Silences the track, or plays it alone.'),
 (3, 'Volume.', 'Tap for volume, pan and Erase track.'), (4, 'Pan.', 'Drag. Double-click for centre.'),
 (5, 'Cursor.', 'Drag its grip. It snaps to the bars.'), (6, 'Loop.', 'Drag across the tape to draw it.'),
 (7, 'Master.', 'EQ, effects and output of the whole sound.'), (8, 'Loop.', 'Plays the drawn section over and over.'),
 (9, 'Cut, Lift, Paste.', 'Cut, copy, paste.'), (10, 'Reverse.', 'Plays backwards.'),
 (11, 'Speed.', 'From ×0.25 to ×2. The pitch moves too.'), (12, 'Zoom.', '30 s, 2 min, 6 min.')])}
<h2>Record a loop</h2>{steps('Tap a track number.', 'Drag across the tape to draw the section, and turn <b>Loop</b> on.', 'Turn <b>Click</b> on if you want the metronome. It is never recorded.', 'Tap <b>⏮</b>, then the red dot, and play.', 'On every pass your notes <b>add up</b>. Tap the red dot to finish.')}
{tip('Not happy? <b>Undo</b> takes back the last five changes to the tape. A whole take counts as one.')}''')
    P.append(f'''<h1>Edit and mix</h1><h2>Move a passage</h2>{steps('Pick the track and draw the section.', '<b>Lift</b> copies the section, <b>Cut</b> copies and erases it. Loop does not need to be on.', 'Pick a track, place the cursor, then <b>Paste</b>. It replaces what is there.')}
<h2>Move around with a mouse</h2><p>Hold the <b>right button</b> on the tape: left and right scroll, up and down zoom, from 4 s to 6 min. While Click is on, the loop snaps to beats instead of bars.</p>
<h2>Master: EQ, effects and output</h2>{fig('tfx')}<p><b>Master</b> works on everything you hear, the tape and the synth you play live, in this order. <b>EQ</b>: Low, Mid and High raise or lower the bass, the middle and the treble, straight up changes nothing, and Amount sets how much of it you get. <b>The seven effects</b>, with settings apart from those of the synths. <b>Out</b>: Left and Right set the level of each side, Drive makes the sound louder and more compact, then dirtier, and Release sets how fast it lets go: slow, the sound pumps. The click and the Album do not go through it. Recording is taken before it: nothing is baked into the tracks.</p>''')
    P.append(f'''<h1>Projects, import and export</h1><h2>The Drizzle menu</h2><p>Tap <b>Drizzle</b> at the top left, or right-click it. <b>New Project</b> empties the tape and the Album and puts every setting back to the start: your presets and sounds stay. <b>Open Project</b> brings back a saved one. With a keyboard: Ctrl + N, O, I (Import) and E (Export). A browser may keep Ctrl + N for itself.</p><h2>Import</h2><p>Choose the .zip of an <b>OP-1</b> backup, or its files. Presets, kits and samples go straight to Presets. The rest is up to you: tick <b>Tape</b>, which replaces tracks 1 to 4, or <b>Album</b>, then tap the import key. Kits and samples keep their exact sound, synth presets come close.</p>
<h2>Album</h2><p>Sides A and B of an <b>OP-1</b> are finished stereo mixes. They do not go on the tape: the <b>Album</b> tab shows up next to Tape. Tap a side to choose it, or its waveform to move. Play plays that side and stops the tape. Leaving the screen stops the Album.</p>{fig('album', '60%')}
<h2>Export</h2>{table(['File', 'What is in it'], [['<b>Stereo mix</b>', 'One WAV, as you hear the tape, effects included, at normal speed.'], ['<b>Separate tracks</b>', 'One WAV per track, without volume, pan or tape effects, lined up for other software.'], ['<b>Project</b>', 'Everything: tape, Album, sounds, presets, settings. Open it again with Open Project.']], [24, 76])}
<p>Tap <b>Create</b>, then <b>Save</b>. <b>Loop section</b> exports the loop only.</p>''')
    kb = [['Keys A S D F G H J K L ;', 'White keys, from F'], ['Keys W E R Y U O P', 'Black keys'], ['Z, X', 'Octave down, up'], ['Space', 'Play, stop']]
    P.append(f'''<h1>On iPad, PC and VST</h1><h2>iPad</h2><p>Open <b>sebdafonk.github.io/drizzle</b> in Safari, tap Share, then <b>Add to Home Screen</b>. Drizzle then works offline. Your work stays on the iPad: export a <b>Project</b> now and then to keep a copy.</p>
<h2>PC program (Windows)</h2><p>Unzip it and run <b>Drizzle.exe</b>. It is the whole app, offline. To bring your music from the iPad: Export, <b>Project</b>, then Open Project on the PC. Its menu also lists your recent projects.</p>
<h2>Audio/MIDI Settings (PC)</h2><p>In the Drizzle menu, or with the <b>MIDI</b> key. <b>Driver</b>: Windows Audio, or ASIO for a shorter delay. Then pick the device, its outputs and the buffer: smaller answers faster, bigger avoids clicks. <b>Apply</b> restarts the sound, your tape stays. Drizzle runs at 44.1 kHz and sets the interface to it. Below, choose which MIDI keyboards play.</p>
{table(['Computer keyboard (QWERTY)', 'What it does'], kb, [44, 56])}
<h2>VST3 in REAPER and others</h2><div class="side">{fig('vst', '100%')}<div>{steps('Copy the <b>Drizzle.vst3</b> folder to C:\\Program Files\\Common Files\\VST3.', 'Scan for plugins again.', 'Add <b>Drizzle (DAFONK)</b> to a track, as an instrument.')}<p>The VST has the eight synths, the seven effects, the LFOs locked to your project and the factory presets. It has no tape, sequencers or import: your software does that.</p></div></div>
<h2>MIDI keyboard (PC and VST)</h2><p>It answers to notes, velocity, pitch bend (±2 semitones), mod wheel (vibrato) and sustain pedal. Drums starts at MIDI note 36. On iPad, Safari does not allow MIDI.</p>''')
    P.append(f'''<h1>If something goes wrong</h1>{table(['Problem', 'Try this'], [
 ['No sound', 'Turn the volume up and play a key: every tap wakes the sound. If the red message shows, tap it.'],
 ['Nothing plays when I hold a key', '<b>Seq</b> is on and the pattern is empty. Fill it, or turn Seq off.'],
 ['The sequence will not stop', 'Turn <b>Hold</b> off, or tap <b>Seq</b> at the top.'],
 ['Some keys are dark', 'They are outside the scale. Set <b>Scale</b> to Off.'],
 ['I cannot hear my take', 'Check <b>Mute</b> and <b>Solo</b>, then the track volume.'],
 ['The tape plays too slowly', 'Put <b>Speed</b> back to ×1.0.'],
 ['Create is greyed out', 'The tape is empty. <b>Project</b> always works.'],
 ['Windows blocks Drizzle.exe', 'The program is not signed: “More info”, then “Run anyway”.'],
 ['The VST does not show up', 'Copy the whole folder, then scan again. In REAPER: Preferences, Plug-ins, VST.']], [34, 66])}
<p>In the Drizzle menu, <b>Drizzle check</b> shows the version and the state of the sound, and plays a test note.</p>
<h2>Two fronts</h2><p><b>Skin</b> switches between dark and light aluminium. Your choice is kept.</p>{fig('dark', '62%')}
<div class="give"><img src="{root.as_uri()}/donate.svg"><p><b>Support DAFONK</b><br>The <b>Donate</b> key opens <a href="https://ko-fi.com/dafonk">ko-fi.com/dafonk</a> in your browser.</p></div>
<p class="legal">Effects based on op1-fx by Bombest, GPL-3.0. Drizzle is not affiliated with Teenage Engineering. OP-1 is a trademark of Teenage Engineering, REAPER of Cockos.</p>''')
    return P
face = ''.join(f"@font-face{{font-family:F;font-weight:{w};src:url({root.as_uri()}/pc/src/familjen-grotesk-latin-{w}-normal.woff2)}}" for w in (400, 500, 600, 700))
CSS = face + '''@page{size:A4;margin:0}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact}body{margin:0;font:400 10.6pt/1.42 F,'Segoe UI',sans-serif;color:#17181B}
section{width:210mm;height:297mm;padding:15mm 17mm 16mm;position:relative;overflow:hidden;page-break-after:always}section:last-child{page-break-after:auto}
.foot{position:absolute;left:17mm;right:17mm;bottom:8mm;display:flex;justify-content:space-between;font-size:8.6pt;color:#5B5E66}
h1{font-size:23pt;line-height:1.1;margin:0 0 3mm;font-weight:700}h1.next{margin-top:7mm}h2{font-size:13pt;margin:5mm 0 1.6mm;font-weight:700}p{margin:0 0 2.4mm}b{font-weight:600}a{color:#4B2BB5}
header{display:flex;gap:6mm;align-items:center;background:#201C33;color:#fff;border-radius:4mm;padding:5mm 6mm;margin-bottom:4mm}header img{width:19mm}header h1{font-size:28pt;margin:0 0 1mm}header p{margin:0;font-size:11.5pt;color:#DAD6EE}
figure{position:relative;margin:0 0 3mm}figure img{display:block;width:100%;border-radius:2.5mm}i{font-style:normal;font-weight:700;color:#fff;background:#5B2BE0;border-radius:50%;display:inline-grid;place-items:center;width:5.2mm;height:5.2mm;font-size:8.6pt;line-height:1}figure i{position:absolute;transform:translate(-50%,-50%);box-shadow:0 0 0 .5mm #fff}
.key{display:grid;grid-template-columns:1fr 1fr;gap:1mm 6mm}.key p{display:flex;gap:2mm;margin:0;align-items:flex-start;font-size:10pt;line-height:1.32}.key i{flex:none}
ol{margin:0 0 2.4mm;padding-left:5.5mm}li{margin-bottom:.9mm}li::marker{font-weight:700;color:#5B2BE0}
table{width:100%;border-collapse:collapse;margin:0 0 3mm;table-layout:fixed}th{text-align:left;font-weight:600;border-bottom:.35mm solid #17181B;padding:1mm 1.5mm 1.2mm 0}td{vertical-align:top;border-bottom:.2mm solid #C9CBD1;padding:1.25mm 2mm 1.25mm 0}.dense td{font-size:9.3pt;line-height:1.27;padding:1.1mm 2mm 1.1mm 0}
u{display:inline-block;width:3mm;height:3mm;border-radius:50%;vertical-align:-.3mm}.g{background:#14B870}.v{background:#A79BF0}.r{background:#F0364C}.b{background:#3F6DF5}
.tip{background:#EFEBFC;border-radius:2mm;padding:2.4mm 3.5mm;margin:0 0 2.6mm}.modes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:2.5mm 4mm;margin:3mm 0 4mm}.modes figure{margin-bottom:1.2mm}.modes p{font-size:9.3pt;line-height:1.3;margin:0}.side{display:grid;grid-template-columns:1.05fr 1fr;gap:5mm;align-items:start}
.give{display:flex;gap:4mm;align-items:center;margin:4mm 0}.give img{width:14mm}.give p{margin:0}.legal{font-size:8.8pt;color:#5B5E66}'''
with sync_playwright() as p:
    b = p.chromium.launch()
    code, name, title = 'en', 'Drizzle-Manual.pdf', 'Drizzle: user manual'
    P = pages(); h = f'<!DOCTYPE html><html lang="{code}"><head><meta charset="utf-8"><title>{title}</title><meta name="author" content="DAFONK"><style>{CSS}</style></head><body>' + ''.join(f'<section>{x}<div class="foot"><span>Drizzle, version {VERSION}</span><span>{i + 1}</span></div></section>' for i, x in enumerate(P)) + '</body></html>'
    f = shots / f'{code}.html'; f.write_text(h, encoding='utf-8'); g = b.new_page(); g.goto(f.as_uri()); g.evaluate('document.fonts.ready')
    room = g.evaluate("[...document.querySelectorAll('section')].map(s => { const f = s.querySelector('.foot').getBoundingClientRect().top; return Math.round(f - Math.max(...[...s.children].filter(e => e.className !== 'foot').map(e => e.getBoundingClientRect().bottom))); })"); print(code, 'free px above the footer', room); assert min(room) >= 0 or '--draft' in sys.argv, 'a page is too full'
    raw = shots / 'raw.pdf'; g.pdf(path=str(raw), prefer_css_page_size=True, print_background=True, outline=True, tagged=True); subprocess.run(['gs', '-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.6', '-dPDFSETTINGS=/printer', '-dColorImageResolution=220', '-dDownsampleColorImages=true', f'-sOutputFile={here / name}', str(raw)], check=True) if '--gs' in sys.argv else (here / name).write_bytes(raw.read_bytes())
    subprocess.run(['pdftoppm', '-scale-to-x', '1240', '-scale-to-y', '1754', '-png', str(here / name), str(shots / f'{code}')], check=True)
    for q in sorted(shots.glob(f'{code}-*.png')): Image.open(q).convert('RGB').save(here / f'{code}-{int(q.stem.split("-")[1])}.webp', quality=82, method=6)
    print(name, round((here / name).stat().st_size / 1e6, 2), 'MB', len(P), 'pages')
    b.close()
