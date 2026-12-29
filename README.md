# Conure call log

What is your parrot yelling about? Record your bird or tap what you heard. **Pip**, a talking bird on a perch, asks what happened just before, suggests what to try, and remembers what worked.

**Live:** https://conure-call-log.julietous.workers.dev

![Pip, a green cheek conure on a perch, saying: Where are you?](public/og-20261228b.jpg)

## How it works

- **Choose your bird:** green cheek conure, cockatiel or budgie. Each has its own six sounds, its own advice and its own training data.
- **Talk:** pick a sound, say what happened just before, and note what you tried and whether it helped.
- **Listen:** the browser listens through the microphone and turns each sound into 24 numbers. A new sound is compared with labelled ones (the five nearest neighbours vote). It needs at least 8 labelled recordings each of two sounds, so it improves as more are added.
- **Patterns:** the loudest hours, and what came before the screams.

The suggestions are general tips, not veterinary advice.

## What changed on 29 December 2026

Pip has an own icon for the browser tab and the home screen, there is an own page for unknown addresses, and Settings links to my other apps.

## Privacy

- No audio is stored or sent, only the 24 numbers per sound.
- No account. A random code in an HttpOnly cookie links a browser to its log; the database holds only a hash of that code.
- Without the admin password, a log stays in the visitor's own browser. With it, labelled sounds also go to the shared training data, without times or ids.
- Everything can be deleted in Settings.

## Structure

```
public/index.html         The page: Pip, the conversation, recognition
public/store.js           Connects the page to the API
public/birds/             The painted birds, one small picture per moving part
src/worker.js             Cloudflare Worker: API, validation, limits
schema.sql                D1 tables
art/art.js                Paints the birds feather by feather on canvas
scripts/render-birds.mjs  Saves those paintings to public/birds/
tests/                    Playwright tests
```

## Why it is built this way

- **Birds painted ahead of time:** the painting is done once on a computer. The browser only moves small pictures with `transform` and `opacity`, so phones and older browsers get the same bird. With reduced motion switched on, Pip sits still.
- **Recognition in the browser:** simple enough to explain and test, and the audio never has to leave the device.
- **One screen, no scrolling:** the page is a conversation with Pip, so everything fits, from a 360×600 phone to a wide monitor.
- **A password only for training:** anyone can record and identify sounds, but shared data is only as good as its labels.

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev        # http://localhost:8145
npm run birds      # only after changing art/art.js
```

To run your own copy, create a D1 database (`npm run db:create`), put its id in `wrangler.jsonc`, run `npm run db:remote`, set a password with `npx wrangler secret put SUBMIT_PASSWORD`, then `npm run deploy`.

## Tests

72 Playwright tests: `npx playwright install`, then `npm test`. They start their own local Worker with an empty database and never touch the live site. GitHub Actions runs them on every push.

- **API:** ownership, the password, validation, sharing without times or ids, separate data per bird.
- **UI:** the chooser, all sounds and advice, recognition, the log, deleting, a simulated microphone, and accessibility checks in light and dark colours. The parts that matter most also run in Firefox, WebKit and at iPhone size.
- **Screen sizes:** every screen on 18 sizes, checked for scrolling and for anything cut off or covered.
