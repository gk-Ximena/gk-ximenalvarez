// ─────────────────────────────────────────────────────────────
//  ✏️  EDIT THIS FILE — all the site content lives here.
//  Content comes from your current portfolio (draft 7). Anything marked
//  TODO is something I could not find and you should fill in.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: 'Ximena Alvarez',
  role: 'Design Engineer',
  location: 'British Columbia, Canada',
  origin: 'Peruvian roots',
  timezone: 'America/Vancouver',
  email: 'ximenalvarezmontoya@gmail.com',
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ximena-alvarez-01b691225/' },
    { label: 'GitHub', url: 'https://github.com/gk-Ximena' },
    { label: 'Instagram', url: 'https://www.instagram.com/gk_art8' },
  ],
  // Where your full case studies live today (e.g. 'https://yourname.github.io/portfolio'). Hidden while empty.
  caseStudiesUrl: '', // TODO
  about: [
    "I'm a Computer Studies graduate of Langara College (Dean's Honour Roll), based in Port Coquitlam, BC. I like the place where a design becomes a working product, so I design interfaces and build them myself.",
    'The colors, patterns and food I use come from the Peruvian Andes: its Inca heritage, its landscapes and its long history. It is the identity I want to represent.',
  ],
  looking:
    'I am looking for design engineer and front-end roles where design and code live in the same job.',
}

// Each skill becomes a knot on the quipu: tools and languages I work with (from the resume),
// most important first. Phones show the first 10; larger screens show all of them.
export const skills = [
  { name: 'React', note: 'Component-based interfaces, built from my own designs' },
  { name: 'JavaScript', note: 'Modern ES6+ for interaction, state and logic' },
  { name: 'TypeScript', note: 'Typed React components' },
  { name: 'HTML & CSS', note: 'Semantic, responsive, accessible layouts' },
  { name: 'Figma', note: 'Interface design, components and prototypes' },
  { name: 'Git & GitHub', note: 'Feature branches and pull-request reviews' },
  { name: 'PostgreSQL', note: 'Relational databases for full-stack apps' },
  { name: 'Express', note: 'Back-end routes and REST APIs' },
  { name: 'C++', note: 'Systems and game-engine programming' },
  { name: 'Vite', note: 'Fast builds and modern tooling' },
  { name: 'Rust (Tauri)', note: 'Desktop apps with a web front end' },
  { name: 'Lua', note: 'Scripting for video games' },
  { name: 'PHP', note: 'Server-side logic for dynamic sites' },
  { name: 'Canva', note: 'Quick brand layouts and graphics' },
  { name: 'Photoshop', note: 'Image editing, including its AI features' },
  { name: 'SEO & Analytics', note: 'Google Analytics 4 and Search Console' },
]
export const activeSkills = (w) => (w < 700 ? skills.slice(0, 10) : skills)
export const alsoKnow = ['Accessibility (WCAG contrast)', 'Wireframing and prototyping', 'Bilingual interfaces (EN, ES, RO)']

// Oldest → newest. The first one is the bottom terrace, the latest sits at the top.
export const projects = [
  {
    name: 'WasteManagement', tag: 'Full stack', when: 'Nov – Dec 2025', img: '/work/waste.webp', study: 'waste-management',
    blurb: 'An employee dashboard for a fictional waste-management company: weekly and monthly schedules, feedback and profiles. I built the interface and the schedule feature end to end.',
    stack: ['React', 'Express', 'PostgreSQL'], role: 'Interface design and front end (team of 2)',
    links: [{ label: 'GitHub', url: 'https://github.com/gk-Ximena/WasteManagement' }],
  },
  {
    name: 'VetFirstSteps', tag: 'Full stack', when: 'Nov – Dec 2025', img: '/work/vet.webp', study: 'vetfirststeps',
    blurb: 'A bilingual learning site for pet owners, in the spirit of W3Schools: a filterable module list, a quiz, and light and dark themes. Lessons are coming soon.',
    stack: ['HTML / CSS / JS', 'PHP', 'EN / ES'], role: 'UI designer and developer',
    links: [{ label: 'Live site', url: 'https://gk-ximena.github.io/VetFirstSteps/', primary: true }, { label: 'GitHub', url: 'https://github.com/gk-Ximena/VetFirstSteps' }],
  },
  {
    name: 'Musicfy', tag: 'Shipped · v1.0.0', when: 'Mar 2026 – present', img: '/work/musicfy.webp', study: 'musicfy',
    blurb: 'A desktop widget that shows what is playing on YouTube Music, with a vinyl record that spins on the current album art.',
    stack: ['Figma', 'React', 'Rust / Tauri'], role: 'UI designer and developer',
    links: [{ label: 'GitHub', url: 'https://github.com/gk-Ximena/Musicfy' }, { label: 'Download', url: 'https://drive.google.com/drive/folders/1TjfUBiJgtPjNQI9elZeuJJiVtRg0i0KR' }],
  },
  {
    name: 'Fed Clicker', tag: 'In progress · v0.1.0', when: 'Oct 2026 – present', img: '/work/fed.webp', study: 'fed-clicker',
    blurb: 'A cozy, mostly idle desktop game for Windows: you look after Fed, a small creature that hatches from an egg. I designed the character and the game in Figma; Claude wrote the code as my assistant. Not released yet.',
    stack: ['Figma', 'React', 'TypeScript', 'Tauri'], role: 'Game and character designer, AI-assisted developer',
  },
  {
    name: 'Butterfly Bake', tag: 'Client work', when: 'Dec 2026', img: '/work/butterfly.webp', study: 'butterfly-bake',
    blurb: 'My first paid project: a bilingual site for a small catering business, rebuilt in code after the Wix editor was too slow. The owner still manages the menu and photos in Wix.',
    stack: ['React', 'Wix Headless', 'EN / RO'], role: 'Designer and developer',
    links: [{ label: 'Live site', url: 'https://www.butterflybakecatering.ca' }],
  },
]

// Stops along the Qhapaq Ñan (the road). Bottom → horizon.
export const journey = [
  { name: 'Peru', note: 'Where I grew up and where my design taste began.' },
  { name: 'Langara College', note: "Computer Studies diploma · Dean's Honour Roll." },
  { name: 'First client', note: 'Catering website, Dec 2026.' },
  { name: 'Next', note: 'A design engineer role where design and code share the job.' },
]

// Tarjetas de presentación (fáciles de editar). k = etapa del scroll en que se muestran
export const taglines = [
  { k: 1, title: "Hi, I'm Ximena.", text: 'I am 22, a design engineer, and let me show you how I turn my Peruvian roots into code.' },
  { k: 3, title: 'A quipucamayoc, the keeper of knots.', text: "Specialists like this one tied and read quipus, the Incas' memory." },
  { k: 4, title: 'Every knot holds something I can do.', text: "A quipu was the Incas' way of storing information: knotted cords that held numbers and stories. Here, each knot is one of my skills." },
]

// Mensajes que aparecen entre escenas, mientras los puntos se reacomodan.
// k = punto del scroll (1 retrato, 2 casa lejana, 3 casa, 4 quipu, 5 andenes, 6 camino, 7 yo)
export const interludes = [
  { k: 1.5, title: 'My story starts long before me, in the Andes.', text: 'An entire empire never wrote a single word, and still remembered everything.' },
  { k: 2, top: true, title: "Let's go further back.", text: 'Into a stone house where memory was kept in knots.' },
  { k: 3.5, title: 'Look closer.', text: 'Every cord is a record.' },
  { k: 4.35, w: 0.19, dim: 0.3, title: 'Skills grow into projects.', text: 'Mix these skills in different ways and every project grows its own identity, like the thousands of potato varieties that grow from Andean soil.' },
  { k: 4.69, w: 0.19, top: true, title: 'Every project needs its own ground.', text: 'Like the circular terraces of Moray in Peru, where each level holds something different.' },
  { k: 5.5, title: 'Every project is a step on the road.', text: 'My whole journey, from Peru to Canada, brought me here, with everything I learned and built along the way.' },
  { k: 8.5, title: 'Behind the code, there is a person.', text: 'Nice to meet you.' },
]

// Escena del camino: el letrero gira y cambia de título en cada paso
export const roadSteps = [
  { sign: 'PERU', sub: 'Born 2004', title: 'Where it all began', text: 'The streets I grew up on, the stones, the colors, the people. This is where my taste for design started. When I am not coding I draw, so here are some of my favorites.' },
  { sign: 'LANGARA', sub: 'Computer Studies', title: 'Where I learned to build', text: "Computer Studies diploma, Dean's Honour Roll. This is where design and code finally met." },
  { sign: 'NEXT STEP', sub: 'Your team?', title: 'The next step is open', text: 'I am looking for my next opportunity as a design engineer: someone who designs it, builds it and cares how it feels. If you have a role, a project or just an idea, let us talk.' },
]
export const drawings = 13

// Concept-only projects, hidden for now. Paste one back into `projects` above (oldest → newest) to show it again.
export const hiddenProjects = [
  {
    name: 'Vera', tag: 'Brand + UI · concept', when: 'Jul 2026 – present', img: '/work/vera.webp',
    blurb: 'Brand identity and home page for a plant-care companion app: logo, palette, icon set and landing page.',
    stack: ['Canva', 'Brand identity', 'Landing page'], role: 'Brand and UI designer',
  },
  {
    name: 'Smooth Studio', tag: 'Brand + UI · concept', when: 'Aug 2026 – present', img: '/work/smooth.webp',
    blurb: 'Brand identity and an employee dashboard for a barbershop built around compassionate, judgment-free shaving.',
    stack: ['Canva', 'Brand identity', 'Dashboard UI'], role: 'Lead UI/UX designer',
  },
]
