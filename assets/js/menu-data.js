/* ==========================================================================
   Only Buns — store config & categories
   Fixed shop details and categories. Products, paid extras, opening hours and
   business details live in products.js and are edited from the admin panel (/admin/).
   Values marked  // VERIFY  still need the shop's confirmation.
   A null / empty value means "unknown": the page hides it instead of guessing.
   ========================================================================== */

window.SHOP_CONFIG = {
  name: 'Only Buns',                    // also hard-coded in index.html
  phoneDisplay: '211 110 4463',
  phoneTel: '+302111104463',
  whatsapp: '',                         // VERIFY: WhatsApp-enabled number (intl format, no +). Empty = order by phone / e-food. Update privacy.html before setting it
  address: 'Λεωφ. 28ης Οκτωβρίου 34',
  area: 'Νίκαια',
  mapsQuery: 'Only Buns, Λεωφ. 28ης Οκτωβρίου 34, Νίκαια 18451',
  coords: '37.970°N · 23.639°E',
  rating: 9.0,                          // Wolt score, out of 10
  reviews: '20',                        // number of Wolt ratings
  ratingDate: '12/2026',                // when the two values above were read from Wolt
  minOrder: null,                       // VERIFY: own-delivery minimum in €, e.g. 6.00
  freeDeliveryOver: null,               // VERIFY: e.g. 15.00
  deliveryFee: null,                    // VERIFY: e.g. 1.50
  instagram: 'onlybuns.burgers',
  efoodUrl: 'https://www.e-food.gr/delivery/peiraias/only-buns-8887178',
  woltUrl: 'https://wolt.com/el/grc/athens/restaurant/only-buns-nikaia-grc',
};

window.SHOP_CATEGORIES = [
  { id: 'burgers',  emoji: '🍔', label: 'Burgers',     gr: 'Μπέργκερ',   color: '#FFC526' },
  { id: 'starters', emoji: '🍟', label: 'Starters',    gr: 'Ορεκτικά',    color: '#45D0C0' },
  { id: 'salads',   emoji: '🥗', label: 'Salads',      gr: 'Σαλάτες',             color: '#6CCB4E' },
  { id: 'dips',     emoji: '🥫', label: 'Dips',        gr: 'Σάλτσες σως',         color: '#FF8A1F' },
  { id: 'drinks',   emoji: '🥤', label: 'Soft Drinks', gr: 'Αναψυκτικά',   color: '#FF9EC4' },
  { id: 'beers',    emoji: '🍺', label: 'Beers',       gr: 'Μπύρες',              color: '#FFC526' },
];

// The 14 allergens that EU law asks food businesses to declare (Regulation 1169/2011, Annex II).
window.SHOP_ALLERGENS = {
  gluten: 'Γλουτένη', crustaceans: 'Καρκινοειδή', eggs: 'Αυγά', fish: 'Ψάρια', peanuts: 'Αραχίδες', soy: 'Σόγια', milk: 'Γάλα',
  nuts: 'Ξηροί καρποί', celery: 'Σέλινο', mustard: 'Μουστάρδα', sesame: 'Σουσάμι', sulphites: 'Θειώδη', lupin: 'Λούπινα', molluscs: 'Μαλάκια',
};
