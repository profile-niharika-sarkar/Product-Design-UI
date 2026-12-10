# RetailMind standalone build

`retailmind.html` is the complete RetailMind demo workspace in one file, about 2 MB, with every script, style and font inlined. Download it and open it in any modern browser. It needs no server and makes no network requests.

- Start on the landing page, choose **Explore Dashboard**, and pick a demo person (admin, manager, analyst or viewer).
- Changes such as stock adjustments and purchase orders are saved in that browser. Reset them in **Settings → Reset demo data**.
- Data is the fictional Northfield Market, regenerated relative to today's date each time it opens.

Rebuild it from source with `npm run build:html` (output: `dist-html/retailmind.html`).
