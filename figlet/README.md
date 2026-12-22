# FIGlet generator

ceejay.dk/Ascii-art/figlet/ - turns text into big letters, in the browser.

- `lib/figlet.js` is the browser module of [figlet.js](https://github.com/patorjk/figlet.js) 1.13.1 by Patrick Gillespie (MIT), unchanged.
- `fonts/` holds the FIGlet fonts, saved as `.txt` so the web server compresses them. The comments in each file, with its author and terms, are kept.
  They come from figlet.js, [xero/figlet-fonts](https://github.com/xero/figlet-fonts) and [cmatsuoka/figlet-fonts](https://github.com/cmatsuoka/figlet-fonts).
  Fonts that stopped before the full character set were padded with blank letters, because figlet.js refuses them otherwise.
- `fonts.json` lists them: file name, name, group and height.

Left out: exact copies, the Chinese, Japanese and Korean fonts (several MB each), and fonts without letters.
