/* CCE StableOS: finance tables read as cards on phones (v4.51.0).
   The tables are still rendered as tables (desktop is unchanged). This
   module labels every cell with its column name and gives the key cells a
   role (title, amount, date, status, actions). table-cards.css then lays
   each row out as a card under 700px wide, so the amount and status are
   visible without scrolling sideways. */
(function () {
  'use strict';

  // Containers whose tables become cards, and which column is "the amount".
  const CONTAINERS = {
    incTable: ['Amount', 'Total'],
    expTable: ['Amount', 'Total'],
    overdueList: ['Remaining', 'Due Now', 'Amount'],
    receiptsTable: ['Total', 'Amount'],
    bookTable: ['Amount', 'Total']
  };
  const TITLE = ['customer', 'supplier', 'customer / supplier'];
  const ACTIONS = ['actions', 'action'];
  const EMPTY = /^(—|—|-|)$/;

  function norm(text) { return String(text || '').replace(/\s+/g, ' ').trim(); }

  function cardify(table, amountPrefs) {
    if (table.dataset.cards === '1') return;
    const ths = Array.from(table.querySelectorAll(':scope > thead > tr > th'));
    const heads = ths.map(th => norm(th.textContent));
    if (!heads.length) return;
    // Roles come from the English header even when the page is in Arabic
    // (i18n-dom.js keeps the original in data-i18n-en).
    const lower = ths.map((th, i) => (th.dataset.i18nEn || heads[i]).toLowerCase());
    const find = list => { for (const name of list) { const i = lower.indexOf(name.toLowerCase()); if (i >= 0) return i; } return -1; };
    const roles = {};
    const title = find(TITLE); if (title >= 0) roles[title] = 'title';
    const amount = find(amountPrefs); if (amount >= 0) roles[amount] = 'amount';
    const status = find(['Status']); if (status >= 0 && !roles[status]) roles[status] = 'status';
    const date = find(['Date', 'Due Date', 'Due']); if (date >= 0 && !roles[date]) roles[date] = 'date';
    const actions = find(ACTIONS); if (actions >= 0) roles[actions] = 'actions';
    table.classList.add('tc-table');
    table.dataset.cards = '1';
    table.querySelectorAll(':scope > tbody > tr').forEach(tr => {
      Array.from(tr.children).forEach((td, i) => {
        if (td.tagName !== 'TD') return;
        td.setAttribute('data-label', heads[i] || '');
        const role = roles[i] || 'detail';
        td.classList.add('tc-' + role);
        if (role === 'detail' && EMPTY.test(norm(td.textContent)) && !td.querySelector('button,input,select')) td.classList.add('tc-empty');
      });
    });
  }

  function scan(root, prefs) { root.querySelectorAll('table').forEach(t => cardify(t, prefs)); }

  function init() {
    Object.entries(CONTAINERS).forEach(([id, prefs]) => {
      const root = document.getElementById(id);
      if (!root) return;
      scan(root, prefs);
      new MutationObserver(() => scan(root, prefs)).observe(root, { childList: true, subtree: true });
    });
  }

  window.CCE = window.CCE || {};
  window.CCE.tableCards = { cardify, init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
