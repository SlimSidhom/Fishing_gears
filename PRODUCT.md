# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Anglers learning their gear (primary).** Eging (squid) and sea-bass anglers who want to understand how a spinning reel and its drag actually work before buying, setting up or servicing one. They explore parts, wind the handle, cast, set the drag and watch what happens inside.
- **Casual players.** Visitors who come for the fight challenge and its game feel. They should still leave knowing something true about the reel.
- **Tackle shops and brands.** People who may use the lab to present or explain a product to customers.

## Product Purpose

Fishing_gears is an interactive 3D reel lab: a working teardown of real fishing gear in the browser, starting with the Daiwa Emeraldas Air PC LT2500-H (2025). Visitors can take the reel apart, see the drive train, line lay, bail and drag at work, and play out a fight against a squid or sea bass with the drag and rod they set.

Accurate teaching comes first. The game layer exists to make the mechanics felt and remembered, never to bend them. Success means an angler can explain what the drag setting does, why the spool slips and how line goes on and off the reel, after a few minutes with the lab.

## Positioning

Grounded in the real reel, not a generic one: geometry, ratios and ratings come from the manufacturer's published specifications and parts diagram, and the simulation runs on those numbers (5.7 rotor turns and 80 cm of line per handle turn, 10 kgf maximum drag, line pickup that varies with the wound radius). Where a value is a model estimate or an illustration, the lab says so.

## Operating Context

- Used on desktop and on phones, including at the water's edge.
- Served as a static site: Cloudflare Workers (https://fishing-experiences-3d.slimsidhom.workers.dev/, auto-deployed from `main`) with a GitHub Pages mirror.
- Visitors compare what they see with the official exploded parts diagram, the manufacturer's spec pages and their own reel in hand.

## Capabilities and Constraints

- Current reel: Daiwa Emeraldas Air PC LT2500-H, 53 parts, with its Emeraldas AIR 83ML rod and marine life for the fight.
- Interactions: pick parts, explode, X-ray, cut, strip down, wind by hand or animated, cast, bail trip, drag demo with live chart, fight challenge with fail and victory endings, synthesised sound.
- **More reels and gear are coming.** Structure, naming and navigation must scale beyond the Emeraldas Air (`src/reels/` holds reel definitions).
- **English and French always.** Every piece of copy ships in both (`src/ui/i18n.js`).
- **Phone-friendly.** Every feature must work on a phone, not only on desktop.
- Native ES modules with vendored Three.js; Node 20+ for build and tests (`npm test`, `npm run build`).
- Undecided: which reel or gear comes next.

## Brand Commitments

- **Unofficial.** Always state the lab is unofficial and not affiliated with Daiwa. No Daiwa logos or trademarks used as branding.
- Product and part names are used only to identify the real gear being modelled.

## Evidence on Hand

- Manufacturer specifications and technical descriptions, linked in `README.md` (Daiwa France, Daiwa Southeast Asia).
- Official exploded parts diagram and parts list (SL Planets), linked in `README.md`.
- Close-up photos of the reel supplied by the owner during modelling (not stored in the repository).
- Absent, and must not be fabricated: measured drag curves or fish pull data (current pulls are illustrative), user testimonials, shop or brand partnerships, sales figures.

## Product Principles

1. **Truth before spectacle.** Real numbers drive the simulation; estimates and illustrations are labelled as such.
2. **Show the mechanism.** Every effect a visitor sees or hears comes from the part that causes it.
3. **Learn by doing.** Visitors wind, cast, set and fight; explanations follow their actions rather than front-loading them.
4. **Built to grow.** Each new reel or piece of gear slots into the same lab without rework.
5. **Everywhere, in two languages.** Phone and desktop, English and French, without loss.
