# swi-landing

The countdown page shown at <https://svalbardwatch.no> until Svalbard Watch opens on
5 January 2027 at 09:00 (Svalbard time).

GitHub Pages publishes it on every push to `main`. Visitors do not contact GitHub: the reverse
proxy in `swi-production-deployment` fetches the page and serves it from our own server.

## Look at it locally

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. There is no build step.

## Change it

| What | Where |
|---|---|
| Launch time | `index.html`: the `datetime` of `<time>` drives the countdown. Also change the written date there (title, descriptions, text) and in `landing-assets/landing.js`, in both languages |
| Texts | `landing-assets/landing.js` (both languages) and `index.html` (English, shown without JavaScript) |
| Logo | `index.html`, at the comment above the name |
| Coastline | `tools/make-coastline.py` |

At zero, the page says that the app is about to open, and checks its own address about every
30 seconds. It reloads when the answer no longer contains the `swi-landing` meta tag, so keep
that tag, and never add it to the app.

All files the page needs must stay in `landing-assets/`: the reverse proxy serves nothing else.
The page sets no cookies, stores nothing and loads nothing from other sites.

## Licences

- Code: [EUPL-1.2](LICENSE.md).
- Coastline: [Natural Earth](https://www.naturalearthdata.com/), public domain.
- Fonts: IBM Plex Sans, IBM Plex Mono and Source Serif 4, SIL Open Font License 1.1 (texts in
  `landing-assets/fonts/`).
