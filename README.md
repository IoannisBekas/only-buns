# Only Buns

Website of **Only Buns**, a smashed-burger shop at Λεωφ. 28ης Οκτωβρίου 34, Νίκαια (211 110 4463): https://ioannisbekas.github.io/patty-gang/

A static site with no build step and no server: plain HTML, CSS and JavaScript. Every file it needs, fonts and libraries included, is in this repository, so opening the page contacts nobody but the host.

## What is where
| Path | What it holds |
| --- | --- |
| `index.html` | The page and its texts |
| `privacy.html`, `404.html` | Privacy notice, page-not-found |
| `assets/js/products.js` | Products, paid extras, opening hours, business details. **Edited from the admin panel** |
| `assets/js/menu-data.js` | Phone, address, rating, delivery terms, links, categories, allergen names. Edited by hand |
| `assets/js/app.js` | Menu, product options, order list, hours, animation |
| `assets/js/art.js` | Draws the product illustrations |
| `assets/img/` | The shop's logo: `logo-mark.svg` (burger only, traced from the original), `logo.png` (round, for search engines), the tab and home-screen icons, and `og.jpg`, the picture shown when the link is shared. The logo's orange is `#F37720` |
| `assets/vendor/` | GSAP 3.12.5, ScrollTrigger, Lenis 1.1.13, and the Lucide 0.468.0 icons in use |
| `admin/` | Admin panel, and `guide.html`, a one-page guide in Greek for the shop |

## How ordering works
The site takes no orders and no payments. It keeps a list on the visitor's device; pickup orders are phoned in and delivery goes through e-food or Wolt. Setting `whatsapp` in `menu-data.js` adds sending the list as a WhatsApp message; update `privacy.html` first, because that form asks for a name, phone and address.

## Admin panel
`/admin/` reads and writes `assets/js/products.js` through the GitHub API, as one commit to `main` per publish. GitHub Pages then updates the site.

- **Signing in** needs a fine-grained GitHub token limited to this repository, with *Contents: Read and write*. The page links to a pre-filled form that asks for 90 days.
- **The token never goes in the repository.** It stays in memory, or encrypted in the browser with a password of 12 or more characters. Anyone can open `/admin/`, but it changes nothing without a token.
- **Undoing a publish:** Κατάστημα → «Δες τις εκδόσεις» loads an earlier version, shows what would change and publishes it as a new commit.
- **If `products.js` gets damaged**, signing in loads the last version that can be read, and publishing repairs it.
- The panel loads no third-party scripts, because it handles the token. A Content-Security-Policy enforces this.
- A branch rule on `main` may block force pushes and deletion, but must not require pull requests, or the panel cannot publish.
- The repository, branch and file are set in `REPO` at the top of `admin/admin.js`.

## `products.js`
The part between `/*DATA*/` and `/*END*/` must be valid JSON.

- `shop`: `legalName`, `vat`, `gemi`, `email`, `priceNote`. Empty values are not shown
- `hours.week`: `"0"` (Sunday) to `"6"`, each a list of `["open", "close"]`. An empty list means closed. A closing time earlier than the opening time runs past midnight
- `hours.special`: the same by date (`"2026-12-25": []`), replacing the weekly hours. `null` means not known yet, and the site asks people to call
- `options`: groups of paid extras
- `menu`: the products, in the order shown
  - `price` in €, `opts` the extra groups, `remove` the ingredients a guest can leave out
  - `rarity`: `legendary` (Δημοφιλές), `rare` (Signature) or `common` (Classic); `badge` is a short label
  - `hidden: true` keeps a product off the site, `soldOut: true` shows it as sold out
  - `allergens`: ids from `SHOP_ALLERGENS`. **Leave it out while unknown**; an empty list tells guests that none of the 14 are present
  - `art`: the illustration recipe

Dr. Neo, Memory Card and Crispy Crash also appear on the homepage. Those parts (`data-needs` in `index.html`) leave with the product, but their texts are written in `index.html`.

## Before changing the code
- **After changing a CSS or JS file**, raise its `?v=` number wherever it is linked, or returning visitors may keep the old one for a while.
- **After changing the inline script in `index.html`**, update the `sha256-…` value in the policy at the top, or the browser refuses to run it:
  ```bash
  python3 -c "import re,hashlib,base64;s=re.search(r'<script>(.*?)</script>',open('index.html',encoding='utf8').read(),re.S)[1];print('sha256-'+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())"
  ```
- **Keep `defer` on the script tags.** The policy at the top of the page makes browsers fetch plain scripts one after the other, which adds over a second on phones.
- **New icons** must be added to `assets/vendor/icons.js`.
- **Moving to another address:** change the full URLs in `index.html` (canonical, `og:`, JSON-LD), `privacy.html`, `robots.txt` and `sitemap.xml`, and the link in `404.html`.

## Where the data comes from
Menu, prices, extras, hours and rating come from the shop's public Wolt listing (December 2026) and can differ from in-store or e-food prices. Values marked `// VERIFY` in `menu-data.js` wait for the shop's confirmation. Wolt's combo deals are left out, because the listing does not show their discounted price.

## Run locally
```bash
python3 -m http.server 5392
```
Then open http://localhost:5392. Opening `index.html` directly from disk does not work.

## Licences
Fonts: SIL Open Font License 1.1. GSAP: GreenSock standard licence. Lenis: MIT. Lucide: ISC.
