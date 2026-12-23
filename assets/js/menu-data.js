/* ==========================================================================
   Only Buns — store config & menu data
   Everything the shop may need to edit lives in this file.
   Menu, prices and extras: the shop's public Wolt listing (December 2026).
   Values marked  // VERIFY  still need the shop's confirmation.
   A null / empty value means "unknown": the page hides it instead of guessing.
   ========================================================================== */

window.SHOP_CONFIG = {
  name: 'Only Buns',                    // also hard-coded in index.html
  phoneDisplay: '211 110 4463',
  phoneTel: '+302111104463',
  whatsapp: '',                         // VERIFY: WhatsApp-enabled number (intl format, no +). Empty = order by phone / e-food
  address: 'Λεωφ. 28ης Οκτωβρίου 34',
  area: 'Νίκαια',
  mapsQuery: 'Only Buns, Λεωφ. 28ης Οκτωβρίου 34, Νίκαια 18451',
  coords: '37.970°N · 23.639°E',
  rating: 9.0,                          // Wolt score, out of 10
  reviews: '20',                        // number of Wolt ratings
  minOrder: null,                       // VERIFY: own-delivery minimum in €, e.g. 6.00
  freeDeliveryOver: null,               // VERIFY: e.g. 15.00
  deliveryFee: null,                    // VERIFY: e.g. 1.50
  instagram: 'onlybuns.burgers',
  efoodUrl: 'https://www.e-food.gr/delivery/peiraias/only-buns-8887178',
  woltUrl: 'https://wolt.com/el/grc/athens/restaurant/only-buns-nikaia-grc',
  // Opening hours per weekday (0 = Sunday … 6 = Saturday), Athens time: a list of [open, close] windows.
  // A missing day is closed. A closing time earlier than the opening time means "after midnight".
  // VERIFY: regular Wolt hours (December 2026). In-store hours may skip the 15:00–16:00 break.
  hours: {
    2: [['13:00', '15:00'], ['16:00', '00:00']],
    3: [['13:00', '15:00'], ['16:00', '00:00']],
    4: [['13:00', '15:00'], ['16:00', '00:00']],
    5: [['13:00', '15:00'], ['16:00', '00:00']],
    6: [['13:00', '00:00']],
    0: [['16:00', '00:00']],
  },
  // Dates that differ from the weekly hours. [] = closed, null = unknown (the page asks guests to call).
  // VERIFY: from the Wolt schedule shown on 23 Dec 2026. Past dates can be deleted.
  specialHours: {
    '2026-12-23': [['16:00', '00:00']],
    '2026-12-24': [],
    '2026-12-25': [],
    '2026-12-26': [],
    '2026-12-29': [['16:00', '00:00']],
    '2026-12-30': [['16:00', '00:00']],
    '2026-12-31': null,
    '2027-01-01': null,
    '2027-01-02': null,
  },
};

window.SHOP_CATEGORIES = [
  { id: 'burgers',  emoji: '🍔', label: 'Burgers',     gr: 'Μπέργκερ μπιφτέκι',   color: '#FFC526' },
  { id: 'starters', emoji: '🍟', label: 'Starters',    gr: 'Ορεκτικά πατάτες',    color: '#45D0C0' },
  { id: 'salads',   emoji: '🥗', label: 'Salads',      gr: 'Σαλάτες',             color: '#6CCB4E' },
  { id: 'dips',     emoji: '🥫', label: 'Dips',        gr: 'Σάλτσες σως',         color: '#FF8A1F' },
  { id: 'drinks',   emoji: '🥤', label: 'Soft Drinks', gr: 'Αναψυκτικά & νερό',   color: '#FF9EC4' },
  { id: 'beers',    emoji: '🍺', label: 'Beers',       gr: 'Μπύρες',              color: '#FFC526' },
];

/* Option groups. Prices are extra charges in €.
   type: dial (knob) | orbit (colour-moon switch) | single | multi | toggle
   fmt (how the choice reads in the cart / order text):
     single → 'plain' (default) · 'labeled' → "Ψωμί: Brioche" · 'prefix' → "Γάλα βρώμης"
     multi  → 'plus' (default) → "+ Μπέικον" · 'list' → "Τυρί: Cheddar, Gouda" */
window.SHOP_OPTIONS = {
  protein: {
    type: 'multi', title: 'Protein', label: 'Πρόσθεσε πρωτεΐνη',
    choices: [
      { id: 'beef',    label: 'Μπιφτέκι μοσχαρίσιο',   price: 2.10 },
      { id: 'chicken', label: 'Κοτόπουλο παναρισμένο', price: 3.10 },
      { id: 'bacon',   label: 'Μπέικον',               price: 1.00 },
    ],
  },
  cheese: {
    type: 'multi', title: 'Cheese', label: 'Πρόσθεσε τυριά',
    choices: [
      { id: 'cheddar', label: 'Cheddar',    price: 0.70 },
      { id: 'goat',    label: 'Κατσικότυρο', price: 1.00 },
    ],
  },
  toppings: {
    type: 'multi', title: 'Toppings', label: 'Πρόσθεσε λαχανικά',
    choices: [
      { id: 'iceberg',   label: 'Iceberg',         price: 0.40 },
      { id: 'tomato',    label: 'Ντομάτα',         price: 0.35 },
      { id: 'pickles',   label: 'Πίκλα αγγούρι',   price: 0.40 },
      { id: 'rocket',    label: 'Ρόκα',            price: 0.30 },
      { id: 'spinach',   label: 'Baby σπανάκι',    price: 0.30 },
      { id: 'mushrooms', label: 'Μανιτάρια',       price: 0.90 },
      { id: 'cabbage',   label: 'Λάχανο',          price: 0.50 },
      { id: 'onion',     label: 'Κρεμμύδι ξερό',   price: 0.80 },
      { id: 'spring',    label: 'Spring onions',   price: 0.50 },
      { id: 'jalapeno',  label: 'Πίκλα jalapeño',  price: 0.60 },
      { id: 'ponion',    label: 'Πίκλα κρεμμύδι',  price: 0.30 },
    ],
  },
  specials: {
    type: 'multi', title: 'Specials', label: 'Πρόσθεσε specials',
    choices: [
      { id: 'florina',  label: 'Κρέμα πιπεριάς Φλωρίνης', price: 0.50 },
      { id: 'caramel',  label: 'Καραμελωμένο κρεμμύδι',   price: 1.00 },
      { id: 'slaw',     label: 'Coleslaw',                price: 0.80 },
      { id: 'chili',    label: 'Sweet chili mayo',        price: 0.80 },
      { id: 'caesar',   label: 'Κοτόπουλο για Caesar',    price: 2.10 },
      { id: 'baconjam', label: 'Μαρμελάδα μπέικον',       price: 1.10 },
    ],
  },
  neoExtras: {
    type: 'multi', title: 'Power-ups', label: 'Πρόσθεσε extra',
    choices: [
      { id: 'beef',    label: 'Μπιφτέκι μοσχαρίσιο', price: 1.50 },
      { id: 'bacon',   label: 'Μπέικον',             price: 0.50 },
      { id: 'iceberg', label: 'Iceberg',             price: 0.20 },
      { id: 'bbq',     label: 'BBQ sauce',           price: 0.80 },
      { id: 'cheddar', label: 'Cheddar',             price: 0.40 },
      { id: 'ponion',  label: 'Πίκλα κρεμμύδι',      price: 0.10 },
      { id: 'tomato',  label: 'Ντομάτα',             price: 0.20 },
    ],
  },
  crashExtras: {
    type: 'multi', title: 'Power-ups', label: 'Πρόσθεσε extra',
    choices: [
      { id: 'chicken', label: 'Τηγανητό κοτόπουλο', price: 2.00 },
      { id: 'rocket',  label: 'Ρόκα',               price: 0.20 },
      { id: 'slaw',    label: 'Coleslaw',           price: 0.40 },
    ],
  },
};

/* Menu items.  price = base price in €
   art = illustration recipe (see art.js), rarity = common | rare | legendary
   (legendary = marked popular on the Wolt listing), remove = ingredients the guest can drop,
   optional: intensity = 1..5 card meter (needs `meter` as its label), mustPick = open the options first */
window.SHOP_MENU = [
  /* ---------------------------------------------------------------- BURGERS */
  { id: 'memory-card', cat: 'burgers', name: 'Memory Card Burger', price: 7.80,
    desc: 'Brioche με μπιφτέκι από 100% μοσχαρίσιο κιμά, cheddar, κρεμμύδι και Only Buns sauce. Απόλαυσέ το όπως είναι ή δημιούργησε το δικό σου burger.',
    tags: ['100% μοσχάρι', 'build your own'], rarity: 'legendary', badge: 'POPULAR',
    art: { kind: 'burger', seeds: false, cheese: true, over: ['onion'], sauce: '#FF8A3D' },
    remove: ['cheddar', 'Only Buns sauce', 'κρεμμύδι'],
    opts: ['protein', 'cheese', 'toppings', 'specials', 'remove'] },
  { id: 'dr-neo', cat: 'burgers', name: 'Dr. Neo Beef Burger', price: 10.80,
    desc: 'Brioche με διπλό μπιφτέκι από 100% μοσχαρίσιο κιμά, cheddar, μπέικον, πίκλα κρεμμύδι, iceberg, ντομάτα και BBQ sauce.',
    tags: ['διπλό μπιφτέκι', 'μπέικον', 'BBQ'], rarity: 'legendary', badge: 'POPULAR',
    art: { kind: 'burger', n: 2, seeds: false, cheese: true, under: ['lettuce', 'tomato'], over: ['bacon', 'onion'], sauce: '#6B2A12', flag: '#E63326' },
    remove: ['cheddar', 'μπέικον', 'πίκλα κρεμμύδι', 'iceberg', 'ντομάτα', 'BBQ sauce'],
    opts: ['neoExtras', 'remove'] },
  { id: 'crispy-crash', cat: 'burgers', name: 'Crispy Crash Burger', price: 10.50,
    desc: 'Brioche με τηγανητό κοτόπουλο, ρόκα και coleslaw.',
    tags: ['κοτόπουλο', 'coleslaw'], rarity: 'rare',
    art: { kind: 'burger', patty: 'chicken', seeds: false, cheese: false, under: ['rocket'], over: ['slaw'], bun: '#F6D48A' },
    remove: ['ρόκα', 'coleslaw'],
    opts: ['crashExtras', 'remove'] },
  { id: 'truffle-yoshi', cat: 'burgers', name: 'Truffle Yoshi', price: 10.50,
    desc: 'Ψωμάκι μπριός, μπιφτέκι, μαγιονέζα τρούφας, παρμεζάνα, μανιτάρια, καραμελωμένα κρεμμύδια και κατσικίσιο τυρί.',
    tags: ['τρούφα', 'μανιτάρια', 'κατσικίσιο'], rarity: 'rare',
    art: { kind: 'burger', seeds: false, cheese: '#FFF3D0', over: ['mushroom'], sauce: '#F4E3B5' },
    remove: ['μαγιονέζα τρούφας', 'παρμεζάνα', 'μανιτάρια', 'καραμελωμένα κρεμμύδια', 'κατσικίσιο τυρί'],
    opts: ['remove'] },
  { id: 'spicy-spyro', cat: 'burgers', name: 'Spicy Spyro', price: 11.00,
    desc: 'Ψωμάκι μπριός lobster, μαγιονέζα τσίλι, λάχανο, κοτόπουλο, maple syrup και μπέικον.',
    tags: ['spicy', 'κοτόπουλο', 'maple syrup'], rarity: 'rare', badge: 'SPICY',
    art: { kind: 'burger', patty: 'chicken', hot: true, seeds: false, cheese: false, under: ['slaw'], over: ['bacon'], sauce: '#E0662E', bun: '#D98A3D' },
    remove: ['μαγιονέζα τσίλι', 'λάχανο', 'maple syrup', 'μπέικον'],
    opts: ['remove'] },
  { id: 'cebollitas', cat: 'burgers', name: 'Cebollitas', price: 10.50,
    desc: 'Ψωμάκι μπριός, μπιφτέκι, cheddar, μαρμελάδα μπέικον, crispy onion, πίκλα jalapeños και cebollitas sauce.',
    tags: ['μαρμελάδα μπέικον', 'jalapeños'], rarity: 'rare',
    art: { kind: 'burger', seeds: false, cheese: true, over: ['jalapeno', 'onion'], sauce: '#F4C36A' },
    remove: ['cheddar & μαρμελάδα μπέικον', 'crispy onion', 'πίκλα jalapeños', 'cebollitas sauce'],
    opts: ['remove'] },
  { id: 'luffys-lunchbox', cat: 'burgers', name: "Luffy's Lunchbox", price: 10.50,
    desc: 'Παιδικό μενού: ψωμάκι μπριός, μπιφτέκι, cheddar, μαγιονέζα, κέτσαπ. Συνοδεύεται με πατάτες και χυμό.',
    tags: ['παιδικό μενού', 'πατάτες', 'χυμός'], rarity: 'rare', badge: 'KIDS',
    art: { kind: 'duo', items: [{ kind: 'fries', box: '#45D0C0' }, { kind: 'burger', seeds: false, cheese: true, sauce: '#E63326' }] },
    opts: ['protein'] },

  /* ---------------------------------------------------------------- STARTERS */
  { id: 'xp-fries', cat: 'starters', name: 'Xp Fries', price: 4.50,
    desc: 'Μερίδα τηγανητές πατάτες.',
    tags: ['πατάτες'], rarity: 'legendary', badge: 'POPULAR',
    art: { kind: 'fries', box: '#E63326' } },
  { id: 'chicken-fighter', cat: 'starters', name: 'Chicken Fighter II', price: 6.50,
    desc: 'Μερίδα παναρισμένου κοτόπουλου.',
    tags: ['κοτόπουλο'], rarity: 'legendary', badge: 'POPULAR',
    art: { kind: 'tenders', dip: '#F2C230' } },
  { id: 'xp-sweet-fries', cat: 'starters', name: 'Xp Sweet Fries', price: 5.50,
    desc: 'Γλυκοπατάτες.',
    tags: ['γλυκοπατάτα'], rarity: 'common',
    art: { kind: 'fries', box: '#6CCB4E', fry: '#F28C28' } },
  { id: 'donatello-sticks', cat: 'starters', name: 'Donatello Sticks', price: 6.00,
    desc: 'Στικς μοτσαρέλας με χειροποίητη μαρμελάδα ντομάτας.',
    tags: ['5 τμχ', 'μοτσαρέλα'], rarity: 'common',
    art: { kind: 'sticks', dip: '#E63326' } },
  { id: 'wolverings', cat: 'starters', name: 'Wolverings', price: 5.00,
    desc: 'Onion rings με γιαούρτι μυρωδικών.',
    tags: ['6 τμχ', 'onion rings'], rarity: 'common',
    art: { kind: 'rings' } },

  /* ---------------------------------------------------------------- SALADS */
  { id: 'caesars', cat: 'salads', name: "Caesar's", price: 6.50,
    desc: 'Με κοτόπουλο, καμένο καλαμπόκι, κρουτόν, μπέικον και παρμεζάνα.',
    tags: ['κοτόπουλο', 'παρμεζάνα'], rarity: 'common',
    art: { kind: 'salad', mix: 'caesar', bowl: '#E63326' } },
  { id: 'coleslaw', cat: 'salads', name: 'Coleslaw', price: 5.50,
    desc: 'Με kimchi και μυρωδικά.',
    tags: ['kimchi'], rarity: 'common',
    art: { kind: 'salad', mix: 'slaw', bowl: '#7A4FB5' } },

  /* ---------------------------------------------------------------- DIPS */
  { id: 'dip-only-buns', cat: 'dips', name: 'Only Buns Sauce Dip', price: 1.10,
    desc: 'Η sauce του Memory Card, σε dip.', tags: ['house sauce'], rarity: 'common',
    art: { kind: 'dip', color: '#FF8A3D', label: '#E63326' } },
  { id: 'dip-bbq', cat: 'dips', name: 'BBQ Sauce Dip', price: 1.10,
    desc: 'BBQ sauce σε dip.', tags: ['BBQ'], rarity: 'common',
    art: { kind: 'dip', color: '#6B2A12', label: '#FF8A1F' } },
  { id: 'dip-jack', cat: 'dips', name: "Jack Daniel's Sauce Dip", price: 1.10,
    desc: "Jack Daniel's sauce σε dip.", tags: ["Jack Daniel's"], rarity: 'common',
    art: { kind: 'dip', color: '#8A4218', label: '#2A2230' } },
  { id: 'dip-truffle', cat: 'dips', name: 'Truffle Sauce Dip', price: 1.30,
    desc: 'Sauce τρούφας σε dip.', tags: ['τρούφα'], rarity: 'common',
    art: { kind: 'dip', color: '#E9D9A8', label: '#6B5237' } },
  { id: 'dip-chili-mayo', cat: 'dips', name: 'Μαγιονέζα Τσίλι Dip', price: 1.10,
    desc: 'Μαγιονέζα τσίλι σε dip.', tags: ['spicy'], rarity: 'common',
    art: { kind: 'dip', color: '#F08A5A', label: '#C4281B' } },
  { id: 'dip-curry-mayo', cat: 'dips', name: 'Curry Mayo Dip', price: 1.00,
    desc: 'Μαγιονέζα curry σε dip.', tags: ['curry'], rarity: 'common',
    art: { kind: 'dip', color: '#EDBB3F', label: '#6CCB4E' } },
  { id: 'dip-ketchup', cat: 'dips', name: 'Ketchup Dip', price: 1.00,
    desc: 'Ketchup σε dip.', tags: ['classic'], rarity: 'common',
    art: { kind: 'dip', color: '#E63326', label: '#FFC526' } },
  { id: 'dip-mayo', cat: 'dips', name: 'Μαγιονέζα Dip', price: 1.00,
    desc: 'Μαγιονέζα σε dip.', tags: ['classic'], rarity: 'common',
    art: { kind: 'dip', color: '#FFF7DC', label: '#45D0C0' } },
  { id: 'dip-mustard', cat: 'dips', name: 'Mustard Dip', price: 0.90,
    desc: 'Μουστάρδα σε dip.', tags: ['classic'], rarity: 'common',
    art: { kind: 'dip', color: '#F2C230', label: '#8A4B14' } },

  /* ---------------------------------------------------------------- SOFT DRINKS */
  { id: 'coca-cola', cat: 'drinks', name: 'Coca-Cola', price: 2.50,
    desc: 'Κουτί 330 ml.', tags: ['330 ml'], rarity: 'common',
    art: { kind: 'can', color: '#D7261E', accent: '#FFF4E0' } },
  { id: 'coca-cola-zero', cat: 'drinks', name: 'Coca-Cola Zero', price: 2.50,
    desc: 'Χωρίς ζάχαρη, 330 ml.', tags: ['330 ml', 'χωρίς ζάχαρη'], rarity: 'common',
    art: { kind: 'can', color: '#2A2022', accent: '#D7261E' } },
  { id: 'coca-cola-zero-lemon', cat: 'drinks', name: 'Coca-Cola Zero Lemon', price: 2.50,
    desc: 'Με γεύση λεμόνι, χωρίς ζάχαρη, 330 ml.', tags: ['330 ml', 'λεμόνι'], rarity: 'common',
    art: { kind: 'can', color: '#2A2022', accent: '#FFE45C' } },
  { id: 'fanta-orange', cat: 'drinks', name: 'Fanta Πορτοκαλάδα', price: 2.50,
    desc: 'Ανθρακούχα πορτοκαλάδα, 330 ml.', tags: ['330 ml', 'πορτοκάλι'], rarity: 'common',
    art: { kind: 'can', color: '#FF8A1F', accent: '#FFF4E0' } },
  { id: 'fanta-orange-still', cat: 'drinks', name: 'Fanta Πορτοκαλάδα χωρίς ανθρακικό', price: 2.50,
    desc: 'Η μπλε Fanta, χωρίς ανθρακικό, 330 ml.', tags: ['330 ml', 'χωρίς ανθρακικό'], rarity: 'common',
    art: { kind: 'can', color: '#2F7FD1', accent: '#FF8A1F' } },
  { id: 'fanta-lemon', cat: 'drinks', name: 'Fanta Λεμονάδα', price: 2.50,
    desc: 'Αναψυκτικό λεμονάδα, 330 ml.', tags: ['330 ml', 'λεμόνι'], rarity: 'common',
    art: { kind: 'can', color: '#FFE45C', accent: '#6CCB4E' } },
  { id: 'schweppes-soda', cat: 'drinks', name: 'Schweppes Soda Water', price: 2.50,
    desc: 'Σόδα, 330 ml.', tags: ['330 ml', 'σόδα'], rarity: 'common',
    art: { kind: 'can', color: '#DDE8EE', accent: '#2F7FD1' } },
  { id: 'coca-cola-15', cat: 'drinks', name: 'Coca-Cola 1,5 l', price: 3.60,
    desc: 'Φιάλη 1,5 λίτρου για όλη την παρέα.', tags: ['1,5 l'], rarity: 'common',
    art: { kind: 'bottle', liquid: '#3A1C10', label: '#D7261E', cap: '#D7261E' } },
  { id: 'coca-cola-zero-15', cat: 'drinks', name: 'Coca-Cola Zero 1,5 l', price: 3.60,
    desc: 'Φιάλη 1,5 λίτρου, χωρίς ζάχαρη.', tags: ['1,5 l', 'χωρίς ζάχαρη'], rarity: 'common',
    art: { kind: 'bottle', liquid: '#3A1C10', label: '#2A2022', cap: '#2A2022' } },
  { id: 'water', cat: 'drinks', name: 'Νερό Σαμαριά', price: 0.50,
    desc: 'Φιάλη 0,5 l.', tags: ['0,5 l'], rarity: 'common',
    art: { kind: 'bottle', small: true, liquid: '#CDEBF5', label: '#2F7FD1', cap: '#2F7FD1' } },

  /* ---------------------------------------------------------------- BEERS */
  { id: 'beer-alfa', cat: 'beers', name: 'Άλφα', price: 2.70,
    desc: 'Μπύρα 0,33 l.', tags: ['0,33 l', '18+'], rarity: 'common',
    art: { kind: 'beer', liquid: '#F2B33A' } },
  { id: 'beer-mamos', cat: 'beers', name: 'Μάμος', price: 2.70,
    desc: 'Μπύρα 0,33 l.', tags: ['0,33 l', '18+'], rarity: 'common',
    art: { kind: 'beer', liquid: '#F2A516' } },
  { id: 'beer-piraiki', cat: 'beers', name: 'Πειραϊκή', price: 2.70,
    desc: 'Μπύρα 0,33 l.', tags: ['0,33 l', '18+'], rarity: 'common',
    art: { kind: 'beer', liquid: '#DE8E22' } },
  { id: 'beer-fix-anef', cat: 'beers', name: 'Fix Άνευ', price: 2.70,
    desc: 'Μπύρα χωρίς αλκοόλ, 0,33 l.', tags: ['0,33 l', 'χωρίς αλκοόλ'], rarity: 'common',
    art: { kind: 'beer', liquid: '#F7CB5C' } },
];
