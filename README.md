# IRONFIT

A bilingual (English / Arabic) smart fitness front end: a body analyzer, a workout
generator, an exercise library with technique pages, a progress tracker and a
small coach assistant. Plain HTML, CSS and JavaScript. No framework, no build
step, no server, no accounts.

Live site: https://mohamed68-code.github.io/ironfit/

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Home: hero, what the platform does, popular exercises, team, call to action |
| `body-analyzer.html` | Height, weight, age, goal → BMI, its band, training frequency, a calorie and protein estimate, then a hand-off to the generator |
| `workout-generator.html` | Goal, experience, days, session length, equipment, limitations → a weekly split with sets, reps and rest per exercise; swap, tick off, save, print |
| `exercises.html` | The 27-exercise library with search and filters for muscle, equipment, level and type |
| `exercise-details.html` | One exercise: media, target and secondary muscles, steps, breathing, common mistakes, safety note, sets and reps by goal |
| `progress.html` | Body-weight, waist and session log, trend chart, personal records, weekly goal, CSV export |
| `contact.html` | Join form with live validation, studio details, FAQ |

Every page exists in both languages, with a right-to-left layout in Arabic.

## Structure

```
css/      themes, base, animations, responsive, one stylesheet per page
js/       theme, main, language, exercises, analyzer, workout-generator,
          progress, validation, assistant
images/   SVG illustrations (logo, hero, seven animated exercise demos, team)
videos/   one CSS/ffmpeg gradient loop used behind the hero
test/     headless verification scripts
```

## Honesty about the media

- **Exercise demonstrations are third-party YouTube videos.** Each exercise page
  embeds one through YouTube's privacy-friendly player
  (`youtube-nocookie.com`) and credits the channel by name under the video, with
  a link to the original. The page states that these videos are not ours and
  that they need an internet connection. Nothing is downloaded or re-hosted.
- Every video id was checked against YouTube's oEmbed endpoint before shipping.
  If a video ever disappears, the page still shows the technique text; a new id
  can be dropped into `window.IRONFIT_VIDEOS` in `js/exercises.js`.
- The animated SVGs in `images/demo-*.svg` are **illustrations**, not footage,
  and the interface labels them that way wherever they appear.
- The hero video is a generated gradient loop, not filmed gym footage.

## Safety

- BMI is presented as a screening measure, **not a diagnosis**, on the analyzer,
  in the assistant's answers and in the README.
- The generator leaves out exercises that load a joint the user flagged. It does
  not prescribe rehabilitation, and it says so.
- Every exercise page carries a safety note. The assistant refuses to give
  advice about pain or injury and points to a professional.
- Calorie and protein numbers are labelled estimates, not prescriptions.

## Local development

No build step. Serve the folder over HTTP (the pages fetch nothing, but relative
paths and `localStorage` behave properly over HTTP):

```
python3 -m http.server 8123
```

Then open <http://localhost:8123/>.

## Verification

`test/verify.js` drives the site in headless Chrome (puppeteer-core): every page
in both languages and both themes, link and button targets, the BMI maths, the
generator, progress persistence after a reload, the contact form, the assistant,
console errors, and horizontal overflow at 390 px. Run it from a folder that has
`puppeteer-core` installed:

```
NODE_PATH=/path/to/node_modules node test/verify.js
```

## Stack notes

- State lives in `localStorage` under the `ironfit.*` keys. Nothing is uploaded.
- The language engine is `js/language.js`: 500+ keys, English and Arabic, with a
  `{placeholder}` interpolation and a re-render event (`ironfit:lang`) that the
  dynamic pages listen to.
- Print styles are included for the generated plan.

## Team

Mohamed Esam, Nouredin Negm, Mahmoud Eldamaty, Mohamed Reda.

## Licence

Code: MIT. The videos belong to their channels and are embedded, not copied.
