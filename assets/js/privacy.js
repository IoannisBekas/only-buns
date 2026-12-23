/* Only Buns — privacy page: shows the business details from products.js and clears what the site keeps in this browser. */
(() => {
  'use strict';
  const shop = (window.SHOP_DATA && window.SHOP_DATA.shop) || {};
  const rows = [['Επωνυμία', shop.legalName], ['ΑΦΜ', shop.vat], ['Αριθμός ΓΕΜΗ', shop.gemi], ['Email', shop.email]].filter(([, v]) => v);
  const list = document.getElementById('who');
  rows.forEach(([k, v]) => { const li = document.createElement('li'); li.textContent = `${k}: ${v}`; list.append(li); });

  const btn = document.getElementById('clear'), said = document.getElementById('cleared');
  btn.hidden = false;
  btn.addEventListener('click', () => {
    try {
      ['ob-cart', 'ob-mode', 'ob-details', 'ob-motion'].forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem('ob-seen');
      said.textContent = 'Σβήστηκαν. Η λίστα σου είναι άδεια.';
    } catch { said.textContent = 'Ο browser σου δεν επιτρέπει αποθήκευση, οπότε δεν υπάρχει κάτι να σβηστεί.'; }
  });
})();
