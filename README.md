# Portfolio

Nahom Getachew's portfolio. The background is one field of about 10,000 square
pins that rise into a different shape for every section and every project.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Add a project

Add one entry to `src/data/projects.js`. This is enough:

```js
{
  slug: 'temari-pal',
  name: 'Temari Pal',
  summary: 'One sentence about what it does.',
}
```

It appears on the home page and gets its own page at `/work/temari-pal`. To give it
its own shape, room colour and story, add:

```js
  form: 'star',                       // or { icon: '<24x24 SVG path>' } or { text: 'TP' }
  tone: 'accent',                     // 'contrast' (black), 'accent' (orange), 'base' (white)
  image: '/images/temari-pal.png',    // projected onto the pins
  chapters: [{ form: 'chat', title: 'Ask anything', text: '…' }],
```

The comment at the top of that file lists every option. To replace a project, edit
or delete its entry.

## Change your photo

Put it in `public/images` and set `PHOTO` in `src/config/profile.js`.

## Where things are

| Path | What it does |
| --- | --- |
| `src/world/World.js` | The pin field: springs, ripples, camera (three.js) |
| `src/world/forms.js` | Every shape, painted with plain 2D canvas calls |
| `src/world/tones.js` | The three room colours; keep `src/index.css` in step |
| `src/world/director.js` | Matches scroll position to shape and tone |
| `src/components/Stage.jsx` | Pinned full-screen moments and their text (anime.js) |

## The Play page

`/play` turns the pins into toys: a step sequencer, Snake and a camera mirror. Each
is one file in `src/play` that returns a form for the pins plus its input handlers.
The mirror asks for the camera only when its button is pressed, and frames never
leave the page.

## Contact form

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, locally in `.env` and in your
host's settings. Without them the form asks visitors to email instead.

## Deploy

Import the repository on Vercel. `vercel.json` already sends project links to the app.
