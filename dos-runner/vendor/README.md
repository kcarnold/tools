# Vendored libraries

Copied unmodified from npm so the page doesn't depend on any CDN.

- `js-dos/`: [js-dos](https://github.com/caiiiycuk/js-dos) 8.5.4, GPL-2.0. Only the files the page loads with
  the default DOSBox backend: `dist/js-dos.{js,css}` and `dist/emulators/{emulators.js,wdosbox.{js,wasm},wlibzip.{js,wasm}}`.
  The DOSBox-X variants (`wdosbox-x*.wasm`, about 8 MB each) are left out.
  Source: https://github.com/caiiiycuk/js-dos and https://github.com/caiiiycuk/emulators
- `fflate/`: [fflate](https://github.com/101arrowz/fflate) 0.8.2, MIT (see `fflate/LICENSE`). `esm/browser.js`.

To update: `npm pack js-dos@<version>` and copy the same files over.
