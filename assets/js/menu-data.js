/* ==========================================================================
   Patty Gang — store config & menu data
   Everything the shop may need to edit lives in this file.
   Values marked  // VERIFY  are placeholders — replace them before launch.
   ========================================================================== */

window.SHOP_CONFIG = {
  name: 'Patty Gang',                  // VERIFY: brand name (also hard-coded in index.html)
  phoneDisplay: '210 000 0000',        // VERIFY
  phoneTel: '+302100000000',           // VERIFY
  whatsapp: '302100000000',            // VERIFY: must be a WhatsApp-enabled number (intl format, no +)
  address: 'Ηρώων Πολυτεχνείου 88',    // VERIFY
  area: 'Πειραιάς',                     // VERIFY
  mapsQuery: 'Ηρώων Πολυτεχνείου 88, Πειραιάς', // VERIFY
  coords: '37.94°N · 23.65°E',         // VERIFY
  rating: 4.8,                          // VERIFY: your real Google / e-food rating
  reviews: '900+',                      // VERIFY
  deliveryTime: '25–35′',
  minOrder: 5.00,                       // VERIFY: min order for delivery
  freeDeliveryOver: 15.00,              // VERIFY
  deliveryFee: 1.50,                    // VERIFY
  instagram: 'pattygang',               // VERIFY handle
  efoodUrl: 'https://www.e-food.gr/',   // VERIFY: replace with the shop's e-food page
  est: 2021,                            // VERIFY
  // Opening hours per weekday (0 = Sunday … 6 = Saturday), Athens time.
  // A closing time earlier than the opening time means "after midnight".  // VERIFY
  hours: {
    1: ['12:00', '00:30'],
    2: ['12:00', '00:30'],
    3: ['12:00', '00:30'],
    4: ['12:00', '00:30'],
    5: ['12:00', '02:00'],
    6: ['12:00', '02:00'],
    0: ['13:00', '00:30'],
  },
};

window.SHOP_CATEGORIES = [
  { id: 'smash',   emoji: '🍔', label: 'Smash Burgers',    gr: 'Smash μπιφτέκια',    color: '#FFC526', meter: 'JUICINESS' },
  { id: 'stacks',  emoji: '🔥', label: 'Signature Stacks', gr: 'Signature burgers',  color: '#FF8A1F', meter: 'MESS LEVEL' },
  { id: 'chicken', emoji: '🐔', label: 'Cluck Club',       gr: 'Κοτόπουλο',          color: '#FFC526', meter: 'CRUNCH' },
  { id: 'green',   emoji: '🌱', label: 'Green Gang',       gr: 'Veggie & vegan',     color: '#6CCB4E', meter: 'FRESHNESS' },
  { id: 'sides',   emoji: '🍟', label: 'Fries & Sides',    gr: 'Πατάτες & σνακ',     color: '#45D0C0', meter: 'CRUNCH' },
  { id: 'shakes',  emoji: '🥤', label: 'Shakes & Drinks',  gr: 'Milkshakes & ποτά',  color: '#FF9EC4', meter: 'THICKNESS' },
];

/* Option groups. Prices are extra charges in €.  // VERIFY all surcharges
   type: dial (grill knob) | orbit (colour-moon switch) | single | multi | toggle
   fmt (how the choice reads in the cart / WhatsApp message):
     single → 'plain' (default) · 'labeled' → "Ψωμί: Brioche" · 'prefix' → "Γάλα βρώμης"
     multi  → 'plus' (default) → "+ Μπέικον" · 'list' → "Τυρί: Cheddar, Gouda"
   silent: true on a choice keeps it out of the message (e.g. the default "no combo"). */
window.SHOP_OPTIONS = {
  doneness: {
    type: 'dial', title: 'Grill level', label: 'Ψήσιμο', lcd: 'GRILL.LVL', fmt: 'labeled',
    choices: [
      { id: 'medium',  label: 'Medium' },
      { id: 'medwell', label: 'Medium well' },
      { id: 'well',    label: 'Well done' },
    ],
    default: 'medwell',
  },
  heat: {
    type: 'dial', title: 'Heat level', label: 'Καυτερό', lcd: 'HEAT.LVL', fmt: 'labeled',
    choices: [
      { id: 'mild',    label: 'Mild' },
      { id: 'hot',     label: 'Hot 🌶️' },
      { id: 'inferno', label: 'Inferno 🔥' },
    ],
    default: 'hot',
  },
  patties: {
    type: 'toggle', title: 'Patties', label: 'Μπιφτέκια', fmt: 'labeled',
    choices: [
      { id: 'single', label: 'Single' },
      { id: 'double', label: 'Double', price: 2.00 },
      { id: 'triple', label: 'Triple', price: 3.80 },
    ],
    default: 'single',
  },
  bun: {
    type: 'orbit', title: 'Bun orbit', label: 'Ψωμί', icon: 'wheat', fmt: 'labeled',
    choices: [
      { id: 'brioche', label: 'Brioche',      color: '#EBA24F' },
      { id: 'potato',  label: 'Potato bun',   color: '#F6D48A' },
      { id: 'sesame',  label: 'Σουσάμι',      color: '#D98A3D' },
      { id: 'gf',      label: 'Gluten free',  color: '#D9C9A3', price: 1.00 },
      { id: 'lettuce', label: 'Lettuce wrap', color: '#7BC043' },
    ],
    default: 'brioche',
  },
  combo: {
    type: 'toggle', title: 'Make it a combo', label: 'Combo',
    choices: [
      { id: 'solo',  label: 'Μόνο burger', silent: true },
      { id: 'combo', label: 'Combo 🍟🥤', long: 'Combo (+ πατάτες & αναψυκτικό)', price: 3.50 },
    ],
    default: 'solo',
  },
  comboDrink: {
    type: 'single', title: 'Combo drink', label: 'Αναψυκτικό', fmt: 'labeled',
    showIf: (sel) => sel.combo === 'combo',
    choices: [
      { id: 'cola',   label: 'Cola' },
      { id: 'zero',   label: 'Cola Zero' },
      { id: 'orange', label: 'Πορτοκαλάδα' },
      { id: 'lemon',  label: 'Λεμονάδα' },
      { id: 'water',  label: 'Νερό' },
    ],
    default: 'cola',
  },
  burgerExtras: {
    type: 'multi', title: 'Power-ups', label: 'Extra',
    choices: [
      { id: 'patty',    label: 'Extra patty',        price: 2.00 },
      { id: 'cheddar',  label: 'Extra cheddar',      price: 0.80 },
      { id: 'bacon',    label: 'Μπέικον',            price: 1.50 },
      { id: 'egg',      label: 'Αυγό μάτι',          price: 1.00 },
      { id: 'jalapeno', label: 'Jalapeños',          price: 0.60 },
      { id: 'onions',   label: 'Caramelized onions', price: 0.80 },
    ],
  },
  chickenExtras: {
    type: 'multi', title: 'Power-ups', label: 'Extra',
    choices: [
      { id: 'bacon',    label: 'Μπέικον',       price: 1.50 },
      { id: 'cheddar',  label: 'Cheddar',       price: 0.80 },
      { id: 'slaw',     label: 'Coleslaw',      price: 0.80 },
      { id: 'jalapeno', label: 'Jalapeños',     price: 0.60 },
      { id: 'pickles',  label: 'Extra pickles', price: 0.40 },
    ],
  },
  greenExtras: {
    type: 'multi', title: 'Power-ups', label: 'Extra',
    choices: [
      { id: 'avocado',  label: 'Αβοκάντο',       price: 1.50 },
      { id: 'vcheese',  label: 'Vegan cheddar',  price: 1.00 },
      { id: 'shrooms',  label: 'Ψητά μανιτάρια', price: 0.80 },
      { id: 'jalapeno', label: 'Jalapeños',      price: 0.60 },
    ],
  },
  byoPatty: {
    type: 'single', title: 'Protein', label: 'Μπιφτέκι', fmt: 'labeled',
    choices: [
      { id: 'beef',     label: 'Smash μοσχάρι' },
      { id: 'beef2',    label: 'Double smash',   price: 2.00 },
      { id: 'chicken',  label: 'Crispy chicken', price: 0.50 },
      { id: 'plant',    label: 'Plant-based',    price: 1.00 },
      { id: 'halloumi', label: 'Χαλούμι',        price: 0.50 },
    ],
    default: 'beef',
  },
  byoCheese: {
    type: 'multi', title: 'Cheese', label: 'Τυρί', fmt: 'list',
    choices: [
      { id: 'cheddar', label: 'Cheddar',       price: 0.60 },
      { id: 'jack',    label: 'Pepper jack',   price: 0.70 },
      { id: 'gouda',   label: 'Gouda',         price: 0.60 },
      { id: 'blue',    label: 'Blue cheese',   price: 0.90 },
      { id: 'vegan',   label: 'Vegan cheddar', price: 1.00 },
    ],
  },
  byoVeg: {
    type: 'multi', title: 'Greens', label: 'Λαχανικά', fmt: 'list',
    choices: [
      { id: 'lettuce',  label: 'Μαρούλι' },
      { id: 'tomato',   label: 'Ντομάτα' },
      { id: 'onion',    label: 'Κρεμμύδι' },
      { id: 'pickles',  label: 'Pickles' },
      { id: 'jalapeno', label: 'Jalapeños',          price: 0.40 },
      { id: 'caramel',  label: 'Caramelized onions', price: 0.60 },
      { id: 'shrooms',  label: 'Μανιτάρια',          price: 0.60 },
    ],
  },
  byoSauce: {
    type: 'multi', title: 'Sauce', label: 'Σάλτσα', fmt: 'list',
    choices: [
      { id: 'gang',     label: 'Gang sauce' },
      { id: 'ketchup',  label: 'Ketchup' },
      { id: 'mustard',  label: 'Μουστάρδα' },
      { id: 'mayo',     label: 'Μαγιονέζα' },
      { id: 'bbq',      label: 'BBQ' },
      { id: 'chipotle', label: 'Chipotle mayo' },
      { id: 'truffle',  label: 'Truffle mayo', price: 0.50 },
    ],
  },
  friesSize: {
    type: 'toggle', title: 'Size', label: 'Μερίδα', fmt: 'labeled',
    choices: [
      { id: 'regular', label: 'Κανονική' },
      { id: 'large',   label: 'Μεγάλη', price: 1.50 },
    ],
    default: 'regular',
  },
  seasoning: {
    type: 'single', title: 'Seasoning', label: 'Αλάτισμα', fmt: 'labeled',
    choices: [
      { id: 'salt',    label: 'Αλάτι & ρίγανη' },
      { id: 'cajun',   label: 'Cajun' },
      { id: 'paprika', label: 'Καπνιστή πάπρικα' },
      { id: 'none',    label: 'Χωρίς αλάτι' },
    ],
    default: 'salt',
  },
  dips: {
    type: 'multi', title: 'Dips', label: 'Dip', fmt: 'list',
    choices: [
      { id: 'ketchup', label: 'Ketchup',       price: 0.30 },
      { id: 'mayo',    label: 'Μαγιονέζα',     price: 0.30 },
      { id: 'gang',    label: 'Gang sauce',    price: 0.60 },
      { id: 'ranch',   label: 'Ranch',         price: 0.60 },
      { id: 'bbq',     label: 'BBQ',           price: 0.50 },
      { id: 'truffle', label: 'Truffle mayo',  price: 0.80 },
      { id: 'cheddar', label: 'Cheddar sauce', price: 1.00 },
    ],
  },
  tendersDip: {
    type: 'single', title: 'Free dip', label: 'Dip', fmt: 'labeled',
    choices: [
      { id: 'honey', label: 'Honey mustard' },
      { id: 'bbq',   label: 'BBQ' },
      { id: 'ranch', label: 'Ranch' },
      { id: 'gang',  label: 'Gang sauce' },
    ],
    default: 'honey',
  },
  milk: {
    type: 'orbit', title: 'Milk orbit', label: 'Γάλα', icon: 'milk', fmt: 'prefix',
    choices: [
      { id: 'cow',     label: 'Αγελάδος',      color: '#FFFFFF' },
      { id: 'lf',      label: 'Χωρίς λακτόζη', color: '#EAF4FF', price: 0.30 },
      { id: 'oat',     label: 'Βρώμης',        color: '#E9D3A6', price: 0.40 },
      { id: 'almond',  label: 'Αμυγδάλου',     color: '#D9A876', price: 0.40 },
    ],
    default: 'cow',
  },
  shakeSize: {
    type: 'toggle', title: 'Size', label: 'Μέγεθος', fmt: 'labeled',
    choices: [
      { id: 'regular', label: 'Regular' },
      { id: 'large',   label: 'Large', price: 1.50 },
    ],
    default: 'regular',
  },
  shakeExtras: {
    type: 'multi', title: 'Toppings', label: 'Extra',
    choices: [
      { id: 'cream',   label: 'Σαντιγί',         price: 0.50 },
      { id: 'cookie',  label: 'Cookie crumble',  price: 0.60 },
      { id: 'caramel', label: 'Caramel drizzle', price: 0.50 },
      { id: 'scoop',   label: 'Extra scoop',     price: 1.20 },
    ],
  },
  softDrink: {
    type: 'single', title: 'Flavor', label: 'Γεύση',
    choices: [
      { id: 'cola',   label: 'Cola' },
      { id: 'zero',   label: 'Cola Zero' },
      { id: 'orange', label: 'Πορτοκαλάδα' },
      { id: 'lemon',  label: 'Λεμονάδα' },
      { id: 'soda',   label: 'Σόδα' },
    ],
    default: 'cola',
  },
  ice: {
    type: 'toggle', title: 'Ice', label: 'Πάγος',
    choices: [
      { id: 'ice',   label: 'Με πάγο 🧊', silent: true },
      { id: 'noice', label: 'Χωρίς πάγο' },
    ],
    default: 'ice',
  },
  beerStyle: {
    type: 'single', title: 'Style', label: 'Μπύρα',
    choices: [
      { id: 'lager', label: 'Lager' },
      { id: 'pale',  label: 'Pale ale' },
      { id: 'ipa',   label: 'IPA', price: 0.50 },
      { id: 'weiss', label: 'Weiss' },
    ],
    default: 'lager',
  },
};

/* Menu items.  price = base price in €  // VERIFY all prices & descriptions
   art = illustration recipe (see art.js), intensity = 1..5 meter (meter = optional label override),
   rarity = common | rare | legendary, remove = ingredients the guest can drop */
window.SHOP_MENU = [
  /* ---------------------------------------------------------------- SMASH */
  { id: 'classic-smash', cat: 'smash', name: 'Classic Smash', price: 6.90,
    desc: 'Smash μπιφτέκι 100% μοσχάρι, λιωμένο cheddar, pickles, ψιλοκομμένο κρεμμύδι, ketchup & μουστάρδα σε brioche.',
    tags: ['100% μοσχάρι', 'cheddar'], intensity: 4, rarity: 'rare', badge: 'OG',
    art: { kind: 'burger', seeds: true, cheese: true, under: [], over: ['pickles', 'onion'], sauce: '#E63326' },
    remove: ['pickles', 'κρεμμύδι', 'ketchup', 'μουστάρδα'],
    opts: ['patties', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'double-trouble', cat: 'smash', name: 'Double Trouble', price: 8.90,
    desc: 'Δύο smash μπιφτέκια με τραγανές άκρες, διπλό cheddar, caramelized κρεμμύδια & η μυστική gang sauce.',
    tags: ['double smash', 'gang sauce'], intensity: 5, rarity: 'legendary', badge: 'No.1',
    art: { kind: 'burger', n: 2, seeds: true, cheese: true, under: [], over: ['onion'], sauce: '#FF8A3D' },
    remove: ['κρεμμύδια', 'gang sauce'],
    opts: ['bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'bacon-bomb', cat: 'smash', name: 'Bacon Bomb', price: 9.50,
    desc: 'Double smash, τραγανό μπέικον, cheddar, BBQ σάλτσα & crispy onions. Δεν είναι για δίαιτα.',
    tags: ['μπέικον', 'BBQ'], intensity: 5, rarity: 'rare', badge: 'BESTSELLER',
    art: { kind: 'burger', n: 2, seeds: false, cheese: true, under: [], over: ['bacon'], sauce: '#6B2A12', bun: '#D98A3D' },
    remove: ['crispy onions', 'BBQ'],
    opts: ['bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'oklahoma', cat: 'smash', name: 'Oklahoma Onion', price: 8.50,
    desc: 'Λεπτές φέτες κρεμμυδιού πατημένες μέσα στο μπιφτέκι πάνω στη σχάρα, american cheese & pickles. Old school.',
    tags: ['onion smash', 'american'], intensity: 4, rarity: 'common',
    art: { kind: 'burger', seeds: false, cheese: true, under: [], over: ['onion', 'pickles'], bun: '#F6D48A' },
    remove: ['pickles'],
    opts: ['patties', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'jalapeno-heat', cat: 'smash', name: 'Jalapeño Heat', price: 8.90,
    desc: 'Smash μπιφτέκι, pepper jack, jalapeños, chipotle mayo & τραγανά tortilla chips μέσα στο burger.',
    tags: ['spicy', 'pepper jack'], intensity: 5, rarity: 'common', badge: 'SPICY',
    art: { kind: 'burger', seeds: true, cheese: true, under: ['lettuce'], over: ['jalapeno'], sauce: '#E0662E' },
    remove: ['jalapeños', 'chipotle mayo', 'μαρούλι'],
    opts: ['patties', 'heat', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'truffle-shroom', cat: 'smash', name: 'Truffle Shroom', price: 9.90,
    desc: 'Smash μπιφτέκι, σοταρισμένα μανιτάρια, emmental & truffle mayo. Το πιο «fancy» παιδί της παρέας.',
    tags: ['truffle', 'μανιτάρια'], intensity: 4, rarity: 'rare',
    art: { kind: 'burger', seeds: false, cheese: '#FFE08A', under: [], over: ['mushroom'], sauce: '#F4E3B5', bun: '#EBA24F' },
    remove: ['μανιτάρια', 'truffle mayo'],
    opts: ['patties', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },

  /* ---------------------------------------------------------------- STACKS */
  { id: 'gang-stack', cat: 'stacks', name: 'The Gang Stack', price: 12.90,
    desc: 'Το signature: δύο smash μπιφτέκια, διπλό cheddar, μπέικον, pickles, κρεμμύδι, μαρούλι, ντομάτα & gang sauce σε brioche.',
    tags: ['signature', 'double', 'μπέικον'], intensity: 5, rarity: 'legendary', badge: 'THE STACK',
    art: { kind: 'burger', n: 2, seeds: true, cheese: true, under: ['lettuce', 'tomato'], over: ['bacon', 'pickles'], sauce: '#FF8A3D', flag: '#E63326' },
    remove: ['pickles', 'κρεμμύδι', 'μαρούλι', 'ντομάτα'],
    opts: ['bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'souvlaki-smash', cat: 'stacks', name: 'Souvlaki Smash', price: 10.50,
    desc: 'Smash μπιφτέκι με ρίγανη, τζατζίκι, ντομάτα, κόκκινο κρεμμύδι & τηγανητές πατάτες μέσα στο brioche. Πειραιάς style.',
    tags: ['τζατζίκι', 'πατάτες μέσα'], intensity: 4, rarity: 'rare', badge: 'LOCAL HERO',
    art: { kind: 'burger', seeds: false, cheese: false, under: ['tomato'], over: ['onion', 'fries'], sauce: '#F7F3E3', bun: '#F6D48A' },
    remove: ['τζατζίκι', 'κρεμμύδι', 'πατάτες'],
    opts: ['patties', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'smokey-brisket', cat: 'stacks', name: 'Smokey Brisket', price: 12.50,
    desc: 'Χοντρό μπιφτέκι 200g, pulled brisket καπνισμένο 12 ώρες, BBQ, coleslaw & pickles.',
    tags: ['200g', 'brisket'], intensity: 5, rarity: 'rare',
    art: { kind: 'burger', thick: true, seeds: false, cheese: false, under: [], over: ['slaw'], sauce: '#6B2A12', bun: '#D98A3D' },
    remove: ['coleslaw', 'pickles'],
    opts: ['doneness', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'blue-moon', cat: 'stacks', name: 'Blue Moon', price: 11.50,
    desc: 'Χοντρό μπιφτέκι 200g, blue cheese, μαρμελάδα σύκο, ρόκα & καραμελωμένα καρύδια.',
    tags: ['200g', 'blue cheese'], intensity: 4, rarity: 'common',
    art: { kind: 'burger', thick: true, seeds: false, cheese: '#E9ECF5', under: ['rocket'], over: [], sauce: '#7A2E4A', bun: '#EBA24F' },
    remove: ['ρόκα', 'καρύδια'],
    opts: ['doneness', 'bun', 'combo', 'comboDrink', 'burgerExtras', 'remove'] },
  { id: 'byo-burger', cat: 'stacks', name: 'Φτιάξε το δικό σου Burger', price: 6.00,
    desc: 'Εσύ είσαι ο pitmaster: διάλεξε ψωμί, μπιφτέκι, τυρί, λαχανικά και σάλτσα. Εμείς απλά πατάμε τη σπάτουλα.',
    tags: ['build your own'], intensity: 5, rarity: 'rare', badge: 'BUILD IT',
    art: { kind: 'burger', seeds: true, cheese: true, under: ['lettuce'], over: ['pickles'], flag: '#45D0C0' },
    opts: ['bun', 'byoPatty', 'byoCheese', 'byoVeg', 'byoSauce', 'combo', 'comboDrink'] },

  /* ---------------------------------------------------------------- CHICKEN */
  { id: 'crispy-chick', cat: 'chicken', name: 'Crispy Chick', price: 7.90,
    desc: 'Φιλέτο κοτόπουλο μαριναρισμένο σε buttermilk, διπλοπανάρισμα, coleslaw, pickles & honey mustard.',
    tags: ['buttermilk', 'coleslaw'], intensity: 4, rarity: 'rare', badge: 'FAN FAVE',
    art: { kind: 'burger', patty: 'chicken', seeds: false, cheese: false, under: ['slaw'], over: ['pickles'], sauce: '#F2C230', bun: '#F6D48A' },
    remove: ['coleslaw', 'pickles', 'honey mustard'],
    opts: ['bun', 'combo', 'comboDrink', 'chickenExtras', 'remove'] },
  { id: 'nashville-hot', cat: 'chicken', name: 'Nashville Hot', price: 8.50,
    desc: 'Τραγανό κοτόπουλο βουτηγμένο σε καυτό cayenne oil, pickles, ranch & coleslaw. Εσύ διαλέγεις πόσο καίει.',
    tags: ['spicy', 'cayenne'], intensity: 5, rarity: 'legendary', badge: 'INFERNO',
    art: { kind: 'burger', patty: 'chicken', hot: true, seeds: false, cheese: false, under: ['lettuce'], over: ['pickles'], sauce: '#F7F3E3', bun: '#EBA24F' },
    remove: ['pickles', 'ranch', 'coleslaw'],
    opts: ['heat', 'bun', 'combo', 'comboDrink', 'chickenExtras', 'remove'] },
  { id: 'bacon-ranch-chick', cat: 'chicken', name: 'Bacon Ranch Chick', price: 8.90,
    desc: 'Crispy κοτόπουλο, μπέικον, cheddar, μαρούλι, ντομάτα & σπιτική ranch.',
    tags: ['μπέικον', 'ranch'], intensity: 4, rarity: 'common',
    art: { kind: 'burger', patty: 'chicken', seeds: true, cheese: true, under: ['lettuce', 'tomato'], over: ['bacon'], sauce: '#F7F3E3' },
    remove: ['μαρούλι', 'ντομάτα', 'ranch'],
    opts: ['bun', 'combo', 'comboDrink', 'chickenExtras', 'remove'] },
  { id: 'tenders', cat: 'chicken', name: 'Chicken Tenders ×5', price: 6.90,
    desc: 'Πέντε τραγανά φιλετάκια κοτόπουλο με ένα dip της επιλογής σου. Share them (ή μην).',
    tags: ['5 τεμ.', 'dip δώρο'], intensity: 4, rarity: 'common',
    art: { kind: 'tenders', dip: '#F2C230' },
    opts: ['tendersDip', 'dips'] },

  /* ---------------------------------------------------------------- GREEN */
  { id: 'plant-smash', cat: 'green', name: 'Plant Smash', price: 8.90,
    desc: 'Plant-based μπιφτέκι πατημένο στη σχάρα, vegan cheddar, pickles, κρεμμύδι & vegan gang sauce. 100% φυτικό.',
    tags: ['vegan', 'plant-based'], intensity: 4, rarity: 'rare', badge: 'VEGAN',
    art: { kind: 'burger', patty: 'plant', seeds: true, cheese: '#FFD34D', under: ['lettuce'], over: ['pickles', 'onion'], sauce: '#FF8A3D' },
    remove: ['pickles', 'κρεμμύδι', 'μαρούλι'],
    opts: ['bun', 'combo', 'comboDrink', 'greenExtras', 'remove'] },
  { id: 'halloumi-hero', cat: 'green', name: 'Halloumi Hero', price: 8.50,
    desc: 'Ψητό χαλούμι, ψητές πιπεριές, ρόκα & honey-chili drizzle σε potato bun.',
    tags: ['χαλούμι', 'honey chili'], intensity: 3, rarity: 'common',
    art: { kind: 'burger', patty: 'halloumi', seeds: false, cheese: false, under: ['rocket'], over: ['pepper'], sauce: '#F2A516', bun: '#F6D48A' },
    remove: ['ρόκα', 'πιπεριές'],
    opts: ['bun', 'combo', 'comboDrink', 'greenExtras', 'remove'] },
  { id: 'shroom-melt', cat: 'green', name: 'Portobello Melt', price: 8.50,
    desc: 'Ολόκληρο ψητό portobello, λιωμένη gouda, caramelized κρεμμύδια & truffle mayo.',
    tags: ['portobello', 'gouda'], intensity: 3, rarity: 'common',
    art: { kind: 'burger', patty: 'shroom', seeds: false, cheese: '#FFD34D', under: ['lettuce'], over: ['onion'], sauce: '#F4E3B5', bun: '#EBA24F' },
    remove: ['κρεμμύδια', 'truffle mayo'],
    opts: ['bun', 'combo', 'comboDrink', 'greenExtras', 'remove'] },

  /* ---------------------------------------------------------------- SIDES */
  { id: 'fries', cat: 'sides', name: 'Hand-cut Fries', price: 3.50,
    desc: 'Φρέσκες πατάτες κομμένες στο χέρι κάθε πρωί, τηγανισμένες δύο φορές για extra crunch.',
    tags: ['hand-cut', 'double fried'], intensity: 4, rarity: 'common',
    art: { kind: 'fries', box: '#E63326' },
    opts: ['friesSize', 'seasoning', 'dips'] },
  { id: 'dirty-fries', cat: 'sides', name: 'Dirty Fries', price: 5.90,
    desc: 'Πατάτες πνιγμένες σε cheddar sauce, κομματάκια μπέικον, jalapeños & φρέσκο κρεμμυδάκι.',
    tags: ['cheddar sauce', 'μπέικον'], intensity: 5, rarity: 'legendary', badge: 'CULT',
    art: { kind: 'fries', box: '#1F7A8C', topping: 'dirty' },
    remove: ['μπέικον', 'jalapeños', 'κρεμμυδάκι'],
    opts: ['friesSize', 'dips', 'remove'] },
  { id: 'truffle-fries', cat: 'sides', name: 'Truffle Parm Fries', price: 5.50,
    desc: 'Πατάτες με λάδι τρούφας, τριμμένη παρμεζάνα & μαϊντανό.',
    tags: ['τρούφα', 'παρμεζάνα'], intensity: 3, rarity: 'rare',
    art: { kind: 'fries', box: '#2A2230', topping: 'truffle' },
    opts: ['friesSize', 'dips'] },
  { id: 'sweet-fries', cat: 'sides', name: 'Sweet Potato Fries', price: 4.50,
    desc: 'Γλυκοπατάτες τραγανές απ’ έξω, αφράτες μέσα, με καπνιστή πάπρικα.',
    tags: ['γλυκοπατάτα', 'πάπρικα'], intensity: 3, rarity: 'common',
    art: { kind: 'fries', box: '#6CCB4E', fry: '#F28C28' },
    opts: ['friesSize', 'dips'] },
  { id: 'onion-rings', cat: 'sides', name: 'Onion Rings ×8', price: 4.50,
    desc: 'Χοντρές ροδέλες κρεμμυδιού σε beer batter. Χρυσές, τραγανές, εθιστικές.',
    tags: ['beer batter', '8 τεμ.'], intensity: 4, rarity: 'common',
    art: { kind: 'rings' },
    opts: ['dips'] },
  { id: 'mozz-sticks', cat: 'sides', name: 'Mozzarella Sticks ×6', price: 4.90,
    desc: 'Mozzarella πανέ που κάνει «κλωστή» σε κάθε μπουκιά, με σάλτσα ντομάτας.',
    tags: ['cheese pull', '6 τεμ.'], intensity: 4, rarity: 'rare',
    art: { kind: 'sticks', dip: '#E63326' },
    opts: ['dips'] },

  /* ---------------------------------------------------------------- SHAKES & DRINKS */
  { id: 'shake-vanilla', cat: 'shakes', name: 'Vanilla Bean Shake', price: 4.90,
    desc: 'Παγωτό βανίλια Μαδαγασκάρης χτυπημένο με γάλα μέχρι να μην περνάει από καλαμάκι.',
    tags: ['βανίλια', 'thick'], intensity: 4, rarity: 'common',
    art: { kind: 'shake', liquid: '#FFF0C9', drizzle: '#E8B04B', topper: 'sprinkles', straw: '#E63326' },
    opts: ['milk', 'shakeSize', 'shakeExtras'] },
  { id: 'shake-cookies', cat: 'shakes', name: 'Cookies & Cream', price: 5.50,
    desc: 'Βανίλια με θρυμματισμένα μπισκότα κακάο και σαντιγί. Ο πιο δημοφιλής shake μας.',
    tags: ['cookies', 'σαντιγί'], intensity: 5, rarity: 'legendary', badge: 'THICC',
    art: { kind: 'shake', liquid: '#E9E1D3', drizzle: '#2B1E1E', topper: 'cookie', straw: '#45D0C0' },
    opts: ['milk', 'shakeSize', 'shakeExtras'] },
  { id: 'shake-strawberry', cat: 'shakes', name: 'Strawberry Shake', price: 5.20,
    desc: 'Φρέσκες φράουλες, παγωτό βανίλια & σάλτσα φράουλας. Ροζ και επικίνδυνο.',
    tags: ['φράουλα', 'fresh'], intensity: 4, rarity: 'rare',
    art: { kind: 'shake', liquid: '#FF8FB1', drizzle: '#D63C74', topper: 'strawberry', straw: '#FFC526' },
    opts: ['milk', 'shakeSize', 'shakeExtras'] },
  { id: 'shake-pb', cat: 'shakes', name: 'PB Caramel Shake', price: 5.50,
    desc: 'Φυστικοβούτυρο, αλατισμένη καραμέλα & παγωτό βανίλια. Γλυκό, αλμυρό, βαρύ.',
    tags: ['peanut butter', 'καραμέλα'], intensity: 5, rarity: 'rare',
    art: { kind: 'shake', liquid: '#C98A45', drizzle: '#8A4B14', topper: 'caramel', straw: '#E63326' },
    opts: ['milk', 'shakeSize', 'shakeExtras'] },
  { id: 'soda', cat: 'shakes', name: 'Soft Drinks', price: 2.00, meter: 'FIZZ',
    desc: 'Κρύα αναψυκτικά 330ml. Διάλεξε γεύση.',
    tags: ['330ml', 'παγωμένο'], intensity: 5, rarity: 'common',
    art: { kind: 'ice', liquid: '#3A1C10', straw: '#E63326' },
    opts: ['softDrink', 'ice'] },
  { id: 'lemonade', cat: 'shakes', name: 'Σπιτική Λεμονάδα', price: 3.50, meter: 'ZING',
    desc: 'Φρεσκοστυμμένα λεμόνια, δυόσμος και λίγη ζάχαρη καλαμιού. Ξινή όσο πρέπει.',
    tags: ['homemade', 'δυόσμος'], intensity: 4, rarity: 'common',
    art: { kind: 'ice', liquid: '#FFE45C', straw: '#6CCB4E', fruit: 'lemon' },
    opts: ['ice'] },
  { id: 'beer', cat: 'shakes', name: 'Craft Beer', price: 4.50, meter: 'HOPS',
    desc: 'Ελληνική craft μπύρα 330ml από μικροζυθοποιία. Ρώτα για τις γεύσεις της εβδομάδας.',
    tags: ['330ml', '18+'], intensity: 3, rarity: 'common',
    art: { kind: 'beer', liquid: '#F2A516' },
    opts: ['beerStyle'] },
];
