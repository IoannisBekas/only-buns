# Patty Gang

Website for **Patty Gang**, a smash-burger shop. It's a sister build of the *Kids from the block* site, using the same engine with a neon-diner / street-grill theme.

It's a static single page with no build step. Plain HTML/CSS/JS, plus GSAP, Lenis and Lucide from CDNs.

## Features
- Fire-up hero with rising grill embers, a neon burger sign with chasing bulbs, a spinning rating badge and delivery tickers
- A scroll-driven "Anatomy of a smash" scene where a 10-layer burger explodes into labelled parts
- A filterable, searchable menu of 31 collectible cards: smash burgers, signature stacks, chicken, veggie, sides, shakes and drinks
- Grill Station modal with a heat/doneness knob, bun and milk orbits, combo toggle, power-ups, "hold it" removals, notes and a live price
- An order drawer with delivery/take-away, a free-delivery tracker, and a WhatsApp order formatted in Greek (or call / copy)
- A delivery-zone map, opening hours with a live open/closed status (handles past-midnight closing), Instagram and e-food links
- Mobile bottom dock, reduced-motion support, and optional grill-sizzle sound

## Editing the menu & shop details
Everything editable lives in **`assets/js/menu-data.js`**:
- `SHOP_CONFIG`: name, phone, WhatsApp number, address, rating, min order, delivery fee, free-delivery threshold, hours, Instagram, e-food link
- `SHOP_OPTIONS`: customization groups and surcharges
- `SHOP_MENU`: products (name, price, description, tags, illustration recipe, options)

Phone, address, area, rating, delivery time and minimum order are filled into the page from `SHOP_CONFIG`, so you only change them once.
The brand name also appears as text in `index.html` (title, meta tags, hero, footer) and in the logo/OG artwork.

**Every business detail is a placeholder.** Lines marked `// VERIFY` must be confirmed before launch: name, address, phone/WhatsApp, rating & review count, prices, hours, delivery fee, Instagram handle and e-food URL.

## Assets
- `assets/img/logo-mark.svg`: line-art burger mascot, used as a CSS mask (preloader, nav, sign, footer)
- `assets/img/favicon.svg` / `favicon.png` / `apple-touch-icon.png`: app icons
- `assets/img/og.jpg`: 1200×630 social share image

## Run locally
The logo is applied as a CSS mask, so open the site through a local server (not `file://`):
```bash
python -m http.server 5392
```
Then open http://localhost:5392.
