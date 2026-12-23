# Only Buns

Website for **Only Buns**, a smashed-burger shop at Λεωφ. 28ης Οκτωβρίου 34, Νίκαια (211 110 4463). It's a sister build of the *Kids from the block* site, using the same engine with a neon-diner / 90s-arcade theme.

It's a static single page with no build step. Plain HTML/CSS/JS, plus GSAP, Lenis and Lucide from CDNs.

## Features
- Hero with rising embers, a neon burger sign with chasing bulbs, a spinning rating badge and tickers
- A scroll-driven "Anatomy of a boss" scene where the Dr. Neo Beef Burger comes apart into nine labelled layers
- A filterable, searchable menu of 37 cards: burgers, starters, salads, dips, soft drinks and beers
- Build station modal with paid extras, "hold it" removals, notes and a live price
- An order tray with delivery / take-away. Without a WhatsApp number, take-away orders go by phone and delivery goes through e-food; with one, the order is sent as a WhatsApp message in Greek
- A map card, opening hours with a live open/closed status, Instagram, e-food and Wolt links
- Mobile bottom dock, reduced-motion support, and optional sound

## Editing the menu & shop details
Everything editable lives in **`assets/js/menu-data.js`**:
- `SHOP_CONFIG`: name, phone, WhatsApp number, address, rating, delivery terms, weekly hours, special dates (holidays), Instagram, e-food and Wolt links
- `SHOP_OPTIONS`: paid extras per burger
- `SHOP_MENU`: products (name, price, description, tags, illustration recipe, options)

The brand name, address and phone also appear in `index.html` (title, meta tags, JSON-LD, hero, footer), and the name is in `assets/img/og.jpg`.

## Where the data comes from
Menu, prices, extras, opening hours and rating come from the shop's public Wolt listing (December 2026), so they can differ from e-food or in-store prices. Lines marked `// VERIFY` still need the shop's confirmation: opening hours, WhatsApp number, and own-delivery minimum and fees. Wolt's six combo deals are left out because their listed prices don't show the advertised discount: the one-burger combo costs 1,00€ more than its parts.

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
