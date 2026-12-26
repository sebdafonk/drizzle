# Manual

`Drizzle-Manuel.pdf` (French) and `Drizzle-Manual.pdf` (English), and the same pages as pictures for the app.

To rebuild after a change of the app (needs Python with Playwright and Pillow, and pdftoppm):

```
python3 manual/shots.py /tmp/ms     # pictures of the app
cp window.png /tmp/ms/vst.png       # a picture of the plugin window
python3 manual/build.py /tmp/ms     # text, in both languages, and layout
```

If the number of pages changes, change it in `help.js` and `sw.js` too.
