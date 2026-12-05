import {
  TbBeach, TbDroplets, TbTrees, TbToolsKitchen2, TbBuildingStore,
  TbBackpack, TbDeviceMobile, TbUser, TbMoodKid,
  TbSun, TbCloud, TbCloudRain,
} from "react-icons/tb";

/*
 * Guest Guide — the language-neutral half of the hub at /guide/.
 *
 * Why the split: this file holds the facts that must NOT be translated or
 * duplicated — map URLs, phone numbers, drive times, category ids, image slots.
 * The locale files hold only the prose (`guide.places.<id>.blurb/.tags/.notes`).
 * A place therefore has exactly one map URL in the codebase, so EN and ES can
 * never drift to different coordinates the way prices once did.
 *
 * Adding a place: add the entry here, then add `guide.places.<id>` to BOTH
 * en.json and es.json. A missing copy entry degrades to "name + map button"
 * rather than throwing — see `placeCopy()` in GuidePage.jsx.
 *
 * `image` is a slot only `featured` places have — the rest stay text-only on
 * purpose, so the page keeps reading like a guide and not like a gallery. An
 * empty `""` renders a styled placeholder frame rather than a broken image;
 * keep it `""` rather than pointing at a file that does not exist, or
 * `npm run check:assets` fails.
 */

/* ── Where "how far away" is measured from ──────────────────────────────────
 *
 * Arbórea Villas, San Buenas de Osa — https://maps.app.goo.gl/EKeZHfvowLfsLmx36
 * Change this and every drive time below has to be recomputed; they are not
 * derived at runtime (no routing key, and a guest-facing number should not
 * depend on a third-party API being up).
 */
export const ORIGIN = { lat: 9.049502, lng: -83.5706 };

/*
 * HOW THE DRIVE TIMES WERE PRODUCED — read before editing one.
 *
 * Each place's short link was resolved to real coordinates, then routed by car
 * from ORIGIN and rounded to the nearest five minutes. Rounding to five is the
 * point: it reads as the estimate it is, and it stops two restaurants on the
 * same Uvita street from advertising different numbers.
 *
 * Two things the routing does not know, both flagged per entry:
 *
 *   - `approxDistance: true` — the place had no resolvable coordinates (its link
 *     is a map *search*, not a pin), so the figure is taken from a neighbour in
 *     the same village. Every Ojochal entry is in this bucket, keyed off Citrus
 *     and Exótica, which did resolve.
 *   - Routers get rural Costa Rican roads wrong in BOTH directions, so two
 *     entries carry the team's figure instead of the computed one:
 *       `linda` — router 64 min, team "approximately 1.5 hours" → 90. Unpaved
 *                 access roads route optimistically.
 *       `pavon` — router 50 min, team ~25 → 25. The opposite error: OSM tags
 *                 part of that road as a track, so the router crawls it.
 *     A quick way to spot the next one: divide km by hours. Everything in this
 *     file lands between 28 and 56 km/h, and anything outside that band is the
 *     router guessing rather than describing a real road. Always trust a local
 *     figure over this file.
 *
 * `km` is road distance, not straight line.
 */

/* Category identity: order on the page, accent colour, icon. Colours are the
 * project palette (see CLAUDE.md "Styling conventions") — the accent is what
 * gives each block its level in the hierarchy. */
export const GUIDE_CATEGORIES = [
  { id: "beaches",    color: "#213B2F", icon: TbBeach },
  { id: "waterfalls", color: "#4B4D40", icon: TbDroplets },
  { id: "parks",      color: "#6B5A2E", icon: TbTrees },
  { id: "food",       color: "#8B5A3C", icon: TbToolsKitchen2 },
  { id: "essentials", color: "#222E2C", icon: TbBuildingStore },
];

/* Eating out is one category with three subsections rather than three
 * categories: a guest deciding where to have dinner does not think of
 * "restaurants", "Ojochal" and "breakfast" as separate questions. Order is the
 * order they appear under the Food heading. */
export const FOOD_SUBSECTIONS = ["ojochal", "restaurants", "breakfast"];

/*
 * Weather.
 *
 * Costa Rica has a wet half and a dry half rather than four seasons, and the dates
 * below are the ones that hold for THIS coast (Osa / Costa Ballena) — the Caribbean
 * side runs on a different calendar entirely, so don't reuse these numbers for it.
 *
 * `rain` is a 1-5 qualitative level for the meter in the month panel, not a
 * millimetre figure: guests are deciding what to put in a suitcase, not reading a
 * forecast, and a false-precision number would age badly. The ordering is what
 * matters — Sep/Oct are the wettest here, Feb/Mar the driest, and July usually
 * breaks the pattern with the drier spell locals call the *veranillo*.
 */
export const WEATHER_SEASONS = {
  dry:        { id: "dry",        color: "#C9974F", icon: TbSun },
  transition: { id: "transition", color: "#6B5A2E", icon: TbCloud },
  green:      { id: "green",      color: "#213B2F", icon: TbCloudRain },
};

export const WEATHER_SEASON_ORDER = ["dry", "transition", "green"];

export const WEATHER_MONTHS = [
  { id: "jan", season: "dry",        rain: 1 },
  { id: "feb", season: "dry",        rain: 1 },
  { id: "mar", season: "dry",        rain: 1 },
  { id: "apr", season: "transition", rain: 2 },
  { id: "may", season: "green",      rain: 3 },
  { id: "jun", season: "green",      rain: 3 },
  { id: "jul", season: "green",      rain: 3 },
  { id: "aug", season: "green",      rain: 4 },
  { id: "sep", season: "green",      rain: 5 },
  { id: "oct", season: "green",      rain: 5 },
  { id: "nov", season: "transition", rain: 3 },
  { id: "dec", season: "dry",        rain: 2 },
];

export const RAIN_SCALE_MAX = 5;

/* Packing-list groups. `items` counts live in the locale files; this is only the
 * id -> icon/accent map so the two stay in one place. */
export const CHECKLIST_GROUPS = [
  { id: "adventure",   color: "#213B2F", icon: TbBackpack },
  { id: "electronics", color: "#4B4D40", icon: TbDeviceMobile },
  { id: "personal",    color: "#8B5A3C", icon: TbUser },
  { id: "kids",        color: "#6B5A2E", icon: TbMoodKid },
];

/*
 * Tide tables.
 *
 * Every URL here was confirmed to be a real page. tideschart.com does not have a
 * page for each of these beaches, and its path shape is not guessable (some
 * beaches sit under /Puntarenas/Osa/, others under /Other/, Bahía Uvita under
 * /San-Jose/Perez-Zeledon/), so each beach points at the NEAREST station that
 * actually exists rather than at a guessed slug that would 404 on a guest
 * standing on the sand. That costs nothing in accuracy: the whole stretch is
 * ~45 km of one coast, where high tide differs by a couple of minutes end to end.
 */
export const TIDES = {
  uvita:     "https://www.tideschart.com/Costa-Rica/San-Jose/Perez-Zeledon/Bahia-Uvita/",
  ballena:   "https://www.tideschart.com/Costa-Rica/Puntarenas/Osa/Playa-Ballena/",
  dominical: "https://www.tideschart.com/Costa-Rica/Other/Playa-Dominical/",
  hermosa:   "https://www.tideschart.com/Costa-Rica/Puntarenas/Osa/Playa-Hermosa/",
};

/* The regional default, used by the tides explainer at the top of Explore. */
export const TIDE_CHART_URL = TIDES.uvita;

/*
 * Places, each category ordered nearest-first.
 *
 * `map` is the link the guest taps. Most are the short goo.gl links the team
 * already uses. The entries marked `mapIsSearch` have no short link on record
 * (they come from the printed Ojochal guide, whose PDF buttons carry the URL
 * inside the annotation rather than in the text), so they open a Google Maps
 * search for the place name instead. Replace them with a real short link when
 * the team sends one — nothing else has to change.
 */
const search = (q) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export const GUIDE_PLACES = [
  /* ── Beaches ─────────────────────────────────────────── nearest first ── */
  {
    id: "tortuga", category: "beaches", name: "Playa Tortuga",
    minutes: 25, km: 12, tide: TIDES.ballena,
    map: "https://maps.app.goo.gl/b9oDsLQFFDLHuVWy6",
  },
  {
    id: "ventanas", category: "beaches", name: "Playa Ventanas", featured: true, image: "/assets/guide/ventanas.avif",
    minutes: 25, km: 16, tide: TIDES.ballena,
    map: "https://maps.app.goo.gl/sPSXM1meJomvpug67",
  },
  {
    id: "pinuelas", category: "beaches", name: "Playa Piñuelas", featured: true, image: "/assets/guide/pinuelas.avif",
    minutes: 25, km: 17, tide: TIDES.ballena,
    map: "https://maps.app.goo.gl/8suKYBK4dACZQADTA",
  },
  {
    id: "chaman", category: "beaches", name: "Playa Chamán", featured: true, image: "/assets/guide/chaman.avif",
    minutes: 30, km: 25, tide: TIDES.uvita,
    map: "https://maps.app.goo.gl/7PnuxY34YMRVDMcA9",
  },
  {
    id: "ballena", category: "beaches", name: "Playa Ballena",
    minutes: 35, km: 27, tide: TIDES.ballena,
    map: "https://maps.app.goo.gl/o7kc3RHvfkwnMGgv8",
  },
  {
    id: "arco", category: "beaches", name: "Playa Arco — La Cusinga Lodge", featured: true, image: "/assets/guide/arco.avif",
    minutes: 35, km: 28, approxDistance: true, tide: TIDES.uvita,
    map: search("La Cusinga Lodge Playa Arco Uvita Costa Rica"), mapIsSearch: true,
  },
  {
    id: "dominicalito", category: "beaches", name: "Playa Dominicalito",
    minutes: 45, km: 41, tide: TIDES.dominical,
    map: "https://maps.app.goo.gl/ASRdvRE36t1yDN4aA",
  },
  {
    id: "dominical", category: "beaches", name: "Playa Dominical",
    minutes: 50, km: 45, tide: TIDES.dominical,
    map: "https://maps.app.goo.gl/NPKN5tMVCdFYFwKN6",
  },
  {
    id: "linda", category: "beaches", name: "Playa Linda (Matapalo)",
    /* The team's own figure, not the router's — see the note at the top. */
    minutes: 90, km: 58, tide: TIDES.dominical,
    map: "https://maps.app.goo.gl/FLWqoCnVY4boqVgF8",
  },
  {
    /* HEADS UP: this short link resolves to Playa Hermosa de JACÓ (9.58, -84.61),
     * not the Playa Hermosa on this coast — hence the ~2 h 45 drive, far outside
     * every other beach here. The copy (surf, lifeguards, rip currents) fits Jacó,
     * so the link has been left exactly as supplied rather than silently swapped.
     * If the Osa beach was meant, change `map` and set minutes/km accordingly;
     * `tide` already points at the Osa station. */
    id: "hermosa", category: "beaches", name: "Playa Hermosa",
    minutes: 165, km: 144, tide: TIDES.hermosa,
    map: "https://maps.app.goo.gl/L3SuCKNM1ZytsVgT9",
  },

  /* ── Waterfalls ──────────────────────────────────────── nearest first ── */
  {
    id: "pavon", category: "waterfalls", name: "Catarata El Pavón",
    /* The team drives this in ~25 min. The router said 50, which works out at
     * 14 km/h — half the speed of every other entry in this file, and the
     * tell-tale sign of OSM `track` tagging on part of the road. The local
     * figure wins; see the methodology note at the top. */
    minutes: 25, km: 12,
    map: "https://maps.app.goo.gl/zuvdpLXpDuN1ToWS9",
  },
  {
    id: "uvita-falls", category: "waterfalls", name: "Catarata Uvita",
    minutes: 35, km: 28,
    map: "https://maps.app.goo.gl/v3DEQabnuw2NQWM87",
  },
  {
    id: "santa-lucia", category: "waterfalls", name: "Cataratas Santa Lucía",
    minutes: 50, km: 38,
    map: "https://maps.app.goo.gl/Ds27Wgycu4L4ff5P6",
  },
  {
    id: "nauyaca", category: "waterfalls", name: "Cataratas Nauyaca",
    minutes: 65, km: 46,
    map: "https://maps.app.goo.gl/aZvbd8i4cEx5V6k6A",
  },
  {
    id: "chontales", category: "waterfalls", name: "Cataratas Eco-Chontales",
    minutes: 90, km: 66,
    map: "https://maps.app.goo.gl/uLNjMYyYPp1J4SL17",
  },

  /* ── National parks ──────────────────────────────────── nearest first ──
   * `website` is the park's own SINAC page — the authority on hours, closures
   * and the fee of the day, none of which belong hard-coded in this file. */
  {
    id: "marino-ballena", category: "parks", name: "Parque Nacional Marino Ballena",
    minutes: 35, km: 27,
    website: "https://www.sinac.go.cr/ES/ac/acosa/pnmb/Paginas/default.aspx",
    image: "/assets/guide/ballena.avif",
    map: "https://maps.app.goo.gl/w3YXegmwy4ZbTV7T8",
  },
  {
    id: "manuel-antonio", category: "parks", name: "Parque Nacional Manuel Antonio",
    minutes: 115, km: 94,
    website: "https://www.sinac.go.cr/ES/ac/acopac/pnma/Paginas/default.aspx",
    image: "/assets/guide/manuelantonio.avif",
    map: "https://maps.app.goo.gl/iYBaM7UH1rcBEZxs9",
  },
  {
    id: "corcovado", category: "parks", name: "Parque Nacional Corcovado",
    minutes: 130, km: 117,
    website: "https://www.sinac.go.cr/ES/ac/acosa/pnc/Paginas/default.aspx",
    image: "/assets/guide/corcovado.avif",
    map: "https://maps.app.goo.gl/gehqVLN7pAXpUrJr9",
  },

  /* ── Food · Ojochal village ──────────────────────────── nearest first ──
   * Citrus and Exótica live here rather than under "Uvita & around": both are
   * physically in Ojochal, and keeping them in the village block is what stops
   * them appearing twice now that the printed Ojochal guide is folded in. */
  {
    id: "citrus", category: "food", sub: "ojochal", name: "Citrus Restaurante", price: "$$$",
    minutes: 20, km: 12,
    phone: "+506 2786 5175", map: "https://maps.app.goo.gl/jb57q8DzYM6tog1p9",
  },
  {
    id: "exotica", category: "food", sub: "ojochal", name: "Exótica", price: "$$$",
    minutes: 20, km: 13,
    phone: "+506 8447 9809", map: "https://maps.app.goo.gl/mzG8FNR8WX3hR1qRA",
  },
  {
    id: "bamboo-room", category: "food", sub: "ojochal", name: "The Bamboo Room",
    minutes: 20, km: 12, approxDistance: true,
    map: search("The Bamboo Room Alma de Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "heliconia", category: "food", sub: "ojochal", name: "Heliconia",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Heliconia Restaurant Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "fusion", category: "food", sub: "ojochal", name: "Fusión",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Fusion Restaurant Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "potz-bistro", category: "food", sub: "ojochal", name: "Potz Bistro",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Potz Bistro Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "el-castillo", category: "food", sub: "ojochal", name: "El Castillo / Castillo's Kitchen",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Castillo's Kitchen Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "gatos-locos", category: "food", sub: "ojochal", name: "Los Gatos Locos",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Los Gatos Locos Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "soda-ojoche", category: "food", sub: "ojochal", name: "Soda Ojoche",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Soda Ojoche Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "pancito-cafe", category: "food", sub: "ojochal", name: "Pancito Café",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Pancito Cafe Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "tagua-cafe", category: "food", sub: "ojochal", name: "Tagua Café Raíz",
    minutes: 20, km: 12, approxDistance: true,
    map: search("Tagua Cafe Raiz Ojochal Costa Rica"), mapIsSearch: true,
  },

  /* ── Food · Uvita & around ───────────────────────────── nearest first ── */
  {
    id: "la-choza-alejo", category: "food", sub: "restaurants", name: "La Choza de Alejo",
    minutes: 30, km: 25,
    phone: "+506 4702 3612", map: "https://maps.app.goo.gl/4jdKTBfLnBuKkY656",
  },
  {
    id: "pizza-time", category: "food", sub: "restaurants", name: "Pizza Time",
    minutes: 30, km: 25,
    phone: "+506 2201 5300", map: "https://maps.app.goo.gl/sUNVEPA2QQ7vqYRg9",
  },
  {
    id: "zaika", category: "food", sub: "restaurants", name: "Zaika Indian Cuisine Bar & Grill",
    minutes: 30, km: 27,
    phone: "+506 8800 7754", map: "https://maps.app.goo.gl/qHXTJuRfXhFCouca9",
  },
  {
    id: "la-fogata", category: "food", sub: "restaurants", name: "La Fogata",
    /* The supplied link was a Google Maps *directions* URL with a stale origin
     * near San José baked into it, which would have handed every guest a route
     * from the wrong place. Replaced with a plain pin at the same destination
     * coordinates the directions link pointed to. */
    minutes: 30, km: 27,
    phone: "+506 2743 8224", map: "https://maps.google.com/?q=9.166586,-83.738950",
  },
  {
    id: "mosaic", category: "food", sub: "restaurants", name: "Mosaic Wine & Sushi Bar",
    minutes: 30, km: 28,
    phone: "+506 2215 0068", map: "https://maps.app.goo.gl/sLNnGS1NrBCTjQMD8",
  },
  {
    id: "beehive", category: "food", sub: "restaurants", name: "Beehive Mediterranean Restaurant", price: "$$$",
    minutes: 30, km: 28,
    phone: "+506 4702 3939", map: "https://maps.app.goo.gl/9t7DkvrW2gMxrziX7",
  },
  {
    id: "indomitos", category: "food", sub: "restaurants", name: "Indómitos Café & Bar",
    minutes: 30, km: 28,
    phone: "+506 8917 6999", map: "https://maps.app.goo.gl/HrZGAc4zFD1zwBydA",
  },
  {
    id: "tribu", category: "food", sub: "restaurants", name: "Tribu Restaurant",
    minutes: 30, km: 28,
    phone: "+506 8989 2486", map: "https://maps.app.goo.gl/LNDJg6NpLki7Gy4H6",
  },
  {
    id: "sebas", category: "food", sub: "restaurants", name: "Sebas Restaurant", price: "$$$",
    minutes: 35, km: 27,
    phone: "+506 8414 1888", map: "https://maps.app.goo.gl/FSvVF8j1UvmksBtE8",
  },

  /* ── Food · Breakfast & coffee ───────────────────────── nearest first ── */
  {
    id: "the-dome", category: "food", sub: "breakfast", name: "The Dome",
    minutes: 30, km: 26,
    phone: "+506 2237 5764", map: "https://maps.app.goo.gl/WVvb4xeuNR9MesSy5",
  },
  {
    id: "sibu", category: "food", sub: "breakfast", name: "Sibu Restaurant & Coffee Store",
    minutes: 30, km: 27,
    phone: "+506 2743 8674", map: "https://maps.app.goo.gl/Sb6Ag6kwsL56Tssb7",
  },
  {
    id: "bakery-cr", category: "food", sub: "breakfast", name: "The Bakery CR — Uvita",
    minutes: 30, km: 27,
    phone: "+506 8566 2929", map: "https://maps.app.goo.gl/h9gpiWFWmnryuYTM8",
  },
  {
    id: "panoramika", category: "food", sub: "breakfast", name: "Panoramika Café",
    minutes: 30, km: 27, approxDistance: true,
    phone: "+506 8757 5042", map: "https://maps.app.goo.gl/DcbzuiNat8DaYTWS6",
  },
  {
    id: "cafe-vivo", category: "food", sub: "breakfast", name: "Café Vivo",
    minutes: 30, km: 27,
    phone: "+506 8719 3999", map: "https://maps.app.goo.gl/YrH8v7iVK34sLfin9",
  },

  /* ── Everyday essentials ─────────────────────────────── nearest first ── */
  {
    /* Not food, so it sits here rather than in the Ojochal food block — but it
     * is in Ojochal village, not Uvita, which is why this category is headed
     * "everyday essentials" and not "Uvita essentials". */
    id: "botanica", category: "essentials", name: "Botánica Apothecary",
    minutes: 20, km: 12, approxDistance: true,
    phone: "+506 8949 7997", whatsapp: true, website: "https://botanicacostarica.com",
    map: search("Botanica Apothecary Villas de Ojochal Costa Rica"), mapIsSearch: true,
  },
  {
    id: "gasolinera-colonia", category: "essentials", name: "Gasolinera La Colonia",
    minutes: 30, km: 24,
    map: "https://maps.app.goo.gl/nhBUizaENV26MhZh7",
  },
  {
    id: "maxi-pali", category: "essentials", name: "Supermercado Maxi Palí",
    minutes: 30, km: 25,
    map: "https://maps.app.goo.gl/zK8qyaV7ckjK65bG7",
  },
  {
    id: "artifice", category: "essentials", name: "Artífice",
    minutes: 30, km: 26,
    map: "https://maps.app.goo.gl/E6ciytAkk6ZS6A6Z6",
  },
  {
    id: "cls-autoshop", category: "essentials", name: "CLS Autoshop",
    minutes: 30, km: 26,
    map: "https://maps.app.goo.gl/Wb7RrXejACh6fppz7",
  },
  {
    id: "super-bm", category: "essentials", name: "Supermercado BM",
    minutes: 30, km: 26,
    phone: "+506 2743 8031", map: "https://maps.app.goo.gl/YKTuEuGH7wPo4K3M9",
  },
  {
    id: "farmacia-ibarra", category: "essentials", name: "Farmacia Ibarra",
    minutes: 30, km: 26,
    phone: "+506 8612 8000", map: "https://maps.app.goo.gl/2KHWumj2xVSxxBYDA",
  },
  {
    id: "banco-bcr", category: "essentials", name: "Banco BCR",
    minutes: 30, km: 27,
    phone: "+506 2211 1111", map: "https://maps.app.goo.gl/oavnDJZEjV9MNNnz9",
  },
  {
    id: "tecno-mundo", category: "essentials", name: "Tecno Mundo",
    minutes: 30, km: 27,
    map: "https://maps.app.goo.gl/WDi4Z8cjydaXep5s6",
  },
  {
    id: "pescaderia-brisa", category: "essentials", name: "Pescadería Brisa del Mar",
    minutes: 50, km: 46,
    map: "https://maps.google.com/?q=9.264137,-83.860146",
  },
];

export const placesByCategory = (categoryId) =>
  GUIDE_PLACES.filter((p) => p.category === categoryId);
