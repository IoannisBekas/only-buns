/* ==========================================================================
   Only Buns — store config & categories
   Shop details, opening hours and categories. Products and paid extras live in
   products.js and are edited from the admin panel (/admin/).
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
