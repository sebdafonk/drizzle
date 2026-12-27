# Takes the pictures of the manual from the app itself, with a short tape recorded on the spot. python3 manual/shots.py OUT
import sys, json, mimetypes, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[1]; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
HOME = 'http://localhost:8000/' # nothing listens there: the files are handed over straight from the folder
def serve(r):
    f = root / (r.request.url[len(HOME):].split('?')[0] or 'index.html')
    if not r.request.url.startswith(HOME): r.continue_()
    elif f.is_file(): r.fulfill(path=str(f), content_type='text/javascript' if f.suffix == '.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    else: r.fulfill(status=404)
boxes = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 1180, 'height': 820}, device_scale_factor=2, service_workers='block'); g = c.new_page()
    g.add_init_script("if(!localStorage.skin)localStorage.skin='light'"); g.on('pageerror', lambda e: print('ERR', e))
    c.route('**/*', serve); g.goto(HOME + 'index.html'); g.click('#go'); g.wait_for_timeout(900)
    eng = lambda n: g.click(f'#engines button:text-is("{n}")')
    def shot(name, marks={}):
        g.wait_for_timeout(2900 if g.locator('#toast.on').count() else 250)
        boxes[name] = {}
        for k, s in marks.items():
            l = g.locator(s[0] if isinstance(s, tuple) else s).first; r = l.bounding_box(); fx, fy = s[1:] if isinstance(s, tuple) else (0, 0)
            boxes[name][k] = [(r['x'] + r['width'] * fx) / 11.8, (r['y'] + r['height'] * fy) / 8.2]
        g.screenshot(path=str(out / f'{name}.jpg'), type='jpeg', quality=88)
    key = lambda i: g.locator('#keys .w').nth(i).bounding_box()
    def down(i): k = key(i); g.mouse.move(k['x'] + 20, k['y'] + 70); g.mouse.down()
    def rec(t, ms, play):
        g.click('[data-go=tape]'); g.click(f'.hd:nth-child({t}) .n'); g.click('[data-go=play]'); g.click('#home'); play(True); g.click('#rec'); g.wait_for_timeout(ms); g.click('#rec'); g.click('#play'); play(False); g.wait_for_timeout(200)
    def seq(mode):
        def f(on):
            if on: g.click('[data-p=seq]'); g.click(f'#sqm button:text-is("{mode}")'); h = g.locator('#sqc button:text-is("Hold")'); h.get_attribute('aria-pressed') == 'true' or h.click(); down(4); g.wait_for_timeout(60); g.mouse.up()
            else: g.click('#seq')
        return f
    eng('Drums'); rec(1, 10600, seq('Grid'))
    eng('Vapor'); rec(2, 10600, seq('Steps'))
    eng('Waves'); rec(3, 7800, seq('Draw'))
    eng('String'); rec(4, 10600, seq('Duo'))
    # play screen
    eng('String'); g.click('[data-p=sound]'); g.click('#fx button:nth-child(1)'); g.click('#fx button:nth-child(1)') ; g.click('#fx button:nth-child(1)'); g.click('[data-p=sound]'); down(4); g.wait_for_timeout(350)
    shot('play', {1: ('#engines', .97, .02), 2: ('#screen', .035, .3), 3: ('#dials .dial:nth-child(1)', .06, .25), 4: ('#tabs', .5, 1.28), 5: ('#presets', .5, 1.28), 6: ('#fx', .5, .245), 7: ('#mini', .5, .5), 8: ('#keys', .985, .62), 9: ('.mus', .95, .02), 10: ('.oct', .02, .02), 11: ('nav', 1.07, .5), 12: ('#skin', -.3, .5), 13: ('#seq', 1.06, 1.16), 14: ('.bpm', .5, 1.16), 15: ('#rec', -.1, 1.16), 16: ('#more', -.02, .5), 17: ('h1', 0, .1)}); g.mouse.up()
    eng('FM'); g.click('[data-p=lfo]'); g.click('#lon'); g.wait_for_timeout(420); shot('lfo')
    g.click('[data-p=seq]'); g.wait_for_timeout(100)
    for m in ('Steps', 'Grid', 'Draw', 'Duo', 'Arp', 'Rain'):
        g.click(f'#sqm button:text-is("{m}")'); h = g.locator('#sqc button:text-is("Hold")'); h.get_attribute('aria-pressed') == 'true' or h.click(); g.wait_for_timeout(2800)
        K = ('KeyG', 'KeyJ', 'KeyL', 'KeyP') if m in ('Arp', 'Rain') else ('KeyG', 'KeyL') if m == 'Duo' else ('KeyG',)
        for k in K: g.keyboard.down(k)
        g.wait_for_timeout(60)
        for k in K: g.keyboard.up(k)
        g.wait_for_timeout(700); g.locator('#screen').screenshot(path=str(out / f'seq-{m.lower()}.jpg'), type='jpeg', quality=88)
    g.click('#seq'); g.click('[data-go=tape]'); g.click('.hd:nth-child(2) .n')
    r = g.locator('#lc').bounding_box(); g.mouse.move(r['x'] + 4, r['y'] + 200); g.mouse.down(); g.mouse.move(r['x'] + r['width'] * .262, r['y'] + 210, steps=6); g.mouse.up(); g.get_attribute('#loop', 'aria-pressed') == 'true' or g.click('#loop')
    g.mouse.click(r['x'] + r['width'] * .175, r['y'] + 90); g.mouse.move(5, 5)
    shot('tape', {1: ('.hd:nth-child(2) .n', 0, .1), 2: ('.hd:nth-child(1) .m', 1.05, 1.06), 3: ('.hd:nth-child(1) .v', .5, 1.12), 4: ('.hd:nth-child(1) .p', .5, 1.12), 5: ('#lc', .175, .0), 6: ('#lc', .262, .52), 7: ('#mfx', .06, .1), 8: ('#loop', .06, .1), 9: ('#cut', .06, .1), 10: ('#rev', .06, .1), 11: ('#speed', .5, -.05), 12: ('#zoom', .06, .1)})
    g.click('#mfx'); g.click('#tfb button:nth-child(1)')
    g.click('#tfb button:nth-child(3)'); g.wait_for_timeout(300); g.locator('#tfx').screenshot(path=str(out / 'tfx.jpg'), type='jpeg', quality=88); g.click('#mfx')
    g.keyboard.press('Control+e'); shot('export')
    g.click('[data-go=play]'); eng('Cluster'); g.click('[data-p=sound]'); g.click('#skin'); g.wait_for_timeout(500); shot('dark'); g.click('#skin')
    # the album screen, with two made-up sides
    g.keyboard.press('Control+i'); g.evaluate('''() => { const side = (name, secs, f) => { const n = 44100 * secs, b = new ArrayBuffer(54 + n * 4), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); s(0, 'FORM'); d.setUint32(4, 46 + n * 4); s(8, 'AIFFCOMM'); d.setUint32(16, 18); d.setUint16(20, 2); d.setUint32(22, n); d.setUint16(26, 16); d.setUint16(28, 0x400E); d.setUint32(30, 0xAC440000); s(38, 'SSND'); d.setUint32(42, 8 + n * 4);
        for (let i = 0; i < n; i++) { const t = i / 44100, w = (k) => .35 + .3 * Math.abs(Math.sin(t / f + k)) + .3 * Math.abs(Math.sin(t * 1.7 + k * 2) * Math.sin(t / 7)), e = Math.min(1, t / 6, (secs - t) / 10); for (const c of [0, 1]) d.setInt16(54 + i * 4 + c * 2, 26000 * e * w(c * .3) ** 2 * Math.sin(i * (.05 + c * .004))); } return new File([b], name); };
        const t = new DataTransfer(); t.items.add(side('side_a.aif', 214, 23)); t.items.add(side('side_b.aif', 187, 31)); dispatchEvent(new DragEvent('drop', { dataTransfer: t, cancelable: true })); }''')
    g.click('#ralbum:enabled'); g.click('#doit'); g.wait_for_selector('#atab:not([hidden])'); g.wait_for_timeout(1500); g.click('#atab'); r = g.locator('#ac').bounding_box(); g.mouse.click(r['x'] + r['width'] * .3, r['y'] + r['height'] * .3); g.mouse.move(5, 5); shot('album'); b.close()
json.dump(boxes, open(out / 'marks.json', 'w'))
