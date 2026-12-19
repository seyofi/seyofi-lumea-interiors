# Lumea: concept site for an interior design studio in the UAE

A concept landing page designed and built by [Seyofi Intelligent Core](https://seyofi.github.io/seyofi-intelligent-core/) to show the style for this kind of business.

**Live preview:** https://seyofi.github.io/seyofi-lumea-interiors/

> **This is a demonstration, not a real business.** Lumea is fictional, the services and prices are samples, and no form sends, stores or charges anything. The page is marked `noindex`.

![Lumea](https://raw.githubusercontent.com/seyofi/seyofi-intelligent-core/main/img/lumea.webp)

<!-- Screenshot placeholder: replace with a phone screenshot, e.g. docs/screenshot-phone.png -->

## What it shows

- Project gallery and clearly priced packages
- A 3D chair drawn in WebGL and a full 3D villa modelled and relit in Blender
- How-we-work steps and FAQ
- A services page

Language: Arabic (RTL). Pages: `index.html`, `services.html`.

## How it is built

Static HTML, CSS and JavaScript with no build step. 3D: plain WebGL, plus three.js (loaded from unpkg) for the Blender villa. Shared base in `kit/` (styles, motion and the 3D scene). Respects reduced-motion settings.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Want one like it?

This design can be adapted to a real business, with your own brand, texts and photos, and an AI chatbot or WhatsApp automation can be added to it. Contact details are on the [studio page](https://seyofi.github.io/seyofi-intelligent-core/).

© 2026 Seyofi Intelligent Core. Fonts are loaded from Google Fonts (SIL Open Font License).
