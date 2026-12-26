// ---------------------------------------------------------------------------
// To add a project, add one entry here. Nothing else needs touching: it gets a
// place on the home page, its own page at /work/<slug>, and its own 3D form.
//
// Required
//   slug, name, summary
//
// The 3D part (optional)
//   form    what the pins become. One of:
//             a built-in: play star plane search lock cart card lines wave
//                         picture timeline posters stars chat
//             { icon: 'M12 2L3 22h18z' }   any 24×24 SVG icon path
//             { text: 'AI' }               letters
//           Left out, it spells the first two letters of the name.
//   tone    'contrast' (black room), 'accent' (colour room) or 'base' (white room)
//   chapters  [{ form, title, text }]  steps the page walks through
//   image   a screenshot in /public/images; it is projected onto the pins
//
// Everything else (year, status, about, features, tags, github, demo, video) is
// shown only if it is filled in.
// ---------------------------------------------------------------------------

export const projects = [
  {
    slug: 'lightube',
    name: 'LighTube',
    summary: 'A web app that automates making a YouTube video, from topic research to the final cut.',
    year: '2025',
    status: 'In progress',
    form: 'play',
    tone: 'contrast',
    chapters: [
      { form: 'search', title: 'Find the topic', text: 'Google’s Gemini models research topics and plan the production.' },
      { form: 'lines', title: 'Write the script', text: 'The script is drafted by AI, with several writing personas to choose from.' },
      { form: 'wave', title: 'Record the voice', text: 'Gemini text-to-speech turns the script into a natural voiceover.' },
      { form: 'picture', title: 'Draw the scenes', text: 'Stability AI generates the thumbnail and an image for every scene.' },
      { form: 'timeline', title: 'Cut the video', text: 'FFmpeg puts it all together with subtitles, ready to download.' },
    ],
    image: '/images/ai-youtube-automation.png',
    about:
      'LighTube lets creators run several channels from one dashboard and make videos with very little manual work. It is built with Next.js and TypeScript, with Firestore behind it.',
    features: [
      'Several channels, each with its own settings',
      'AI scriptwriting with multiple personas',
      'Thumbnail and scene image generation',
      'Voiceovers with Gemini text-to-speech',
      'Video assembly and subtitles with FFmpeg',
      'SEO titles, descriptions and tags',
      'Live job tracking with downloadable files',
    ],
    tags: ['Next.js', 'TypeScript', 'Gemini', 'Stability AI', 'FFmpeg', 'Firestore', 'Tailwind CSS', 'shadcn/ui'],
    github: 'https://github.com/nahoomg/youtube-automation-script',
    demo: 'https://lightube.vercel.app',
    video: '',
  },
  {
    slug: 'cinereview',
    name: 'CineReview',
    summary: 'A place to discover movies, read reviews and write your own.',
    year: '2024',
    status: 'Completed',
    form: 'star',
    tone: 'accent',
    chapters: [
      { form: 'posters', title: 'Browse the films', text: 'Search the catalogue or narrow it down by genre.' },
      { form: 'stars', title: 'Rate and review', text: 'Give a film a rating, write a review and join the comments.' },
      { form: 'lock', title: 'Keep it yours', text: 'Token-based sign-in protects your account, profile and avatar.' },
    ],
    image: '/images/movie-review.png',
    about:
      'CineReview is a full-stack app: a REST API built with Django REST Framework and a React front end that talks to it. People can follow their own review history and upload a profile picture.',
    features: [
      'REST API with Django REST Framework',
      'React front end using the Context API',
      'Token-based authentication and protected routes',
      'Search and genre filters',
      'Ratings, reviews and comments',
      'Profiles with avatar uploads',
    ],
    tags: ['Django', 'Django REST Framework', 'React', 'Vite', 'Tailwind CSS', 'SQLite'],
    github: 'https://github.com/nahoomg/movie-review-api',
    demo: 'https://movie-review-api-omega.vercel.app/',
    video: '',
  },
  {
    slug: 'suq-et',
    name: 'Suq.et',
    summary: 'A whole shop inside Telegram, built for the Arifpay hackathon.',
    year: '2025',
    status: 'Completed',
    form: 'plane',
    tone: 'base',
    chapters: [
      { form: 'chat', title: 'Shop by chatting', text: 'Browse the catalogue and open product details without leaving the conversation.' },
      { form: 'cart', title: 'Fill the cart', text: 'The cart remembers what you picked while you keep looking.' },
      { form: 'card', title: 'Pay and track', text: 'Checkout runs through a payment gateway, then the bot follows the order.' },
    ],
    image: '/images/Suq-et-ecommerce.png',
    about:
      'Suq.et is a Telegram bot written in Python during the Arifpay hackathon in October 2025. Shop owners get an admin dashboard to manage their products.',
    features: [
      'Product catalogue browsing',
      'Persistent shopping cart',
      'Payment gateway integration',
      'Order tracking',
      'Admin dashboard for products',
    ],
    tags: ['Python', 'Telegram Bot API', 'Payments'],
    github: '',
    demo: '',
    video: '',
  },
];

export const formOf = (project) => project.form ?? { text: project.name.slice(0, 2).toUpperCase() };

// Wide Archivo averages about 0.74em a letter.
export const fitName = ({ name }) => ({ '--fit': 1 / (0.74 * Math.max(...name.split(' ').map((w) => w.length))) });

export const findProject = (slug) => projects.find((p) => p.slug === slug);

export const nextProject = (slug) => projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
