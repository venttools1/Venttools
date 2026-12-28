/* The empty value leaves all supplier links direct. Set only the public
   publisher ID after Tooled-Up approves this site and confirms deep links. */
(function () {
  'use strict';
  const publisher = '';
  const program = '496';
  const root = document.querySelector('main.shop');
  const find = selector => root.querySelector(selector);
  const cards = Array.from(root.querySelectorAll('.kit-card'));
  const filters = Array.from(root.querySelectorAll('[data-filter]'));
  const selected = new Set();
  const copy = find('#copy-kit');
  const status = find('#kit-status');
  let filter = 'all';

  function report(event, params) {
    if (window.venttoolsConsent?.analytics && typeof window.gtag === 'function') {
      window.gtag('event', event, params);
    }
  }

  // No affiliate cookies, redirect or external scripts on page load.
  // A page-level opt-in is separate from optional analytics.
  function prepareLinks() {
    const consent = find('#shop-affiliate');
    const enabled = /^[1-9][0-9]{0,14}$/.test(publisher);
    const approved = [];
    for (const card of cards) {
      const link = card.querySelector('.kit-out');
      const dest = new URL(link.href);
      link.addEventListener('click', () => report('shop_outbound', {
        tool_id: card.id, supplier: link.dataset.supplier
      }));
      if (!enabled || dest.origin !== 'https://www.tooled-up.com' ||
          !/^\/[a-z0-9-]+\/prod\/[0-9]+\/$/.test(dest.pathname)) continue;
      const redirect = new URL('https://www.awin1.com/cread.php');
      redirect.search = new URLSearchParams({
        awinmid: program, awinaffid: publisher, clickref: 'vt-' + card.id, cons: '1', ued: dest.href
      });
      const badge = document.createElement('span');
      badge.className = 'ad-badge';
      badge.textContent = 'Ad';
      const art = card.querySelector('.kit-art');
      art.prepend(badge);
      link.setAttribute('aria-label', 'Ad · Check price of ' + card.querySelector('h2').textContent + ' at Tooled-Up');
      link.relList.add('sponsored', 'nofollow');
      approved.push({ link, direct: dest.href, paid: redirect.href });
    }
    if (approved.length) {
      find('#shop-commission').hidden = false;
      const update = () => {
        for (const item of approved) item.link.href = consent.checked ? item.paid : item.direct;
      };
      consent.checked = false;
      consent.addEventListener('change', update);
      window.addEventListener('pageshow', update);
      update();
    }
  }

  function render() {
    let visible = 0;
    for (const card of cards) {
      const saved = selected.has(card);
      card.hidden = !(filter === 'all' || filter === card.dataset.task || (filter === 'saved' && saved));
      if (!card.hidden) visible++;
      card.querySelector('.kit-save').setAttribute('aria-pressed', String(saved));
    }
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    find('#saved-count').textContent = selected.size;
    find('#empty-kit').hidden = visible !== 0;
    find('#kit-manual').hidden = true;
    copy.hidden = !selected.size;
    find('.kit-info').classList.toggle('has-kit', !!selected.size);
    status.textContent = selected.size ? selected.size + ' in my kit' : visible + (visible === 1 ? ' tool' : ' tools');
    find('#kit-help').textContent = selected.size ? 'Copy your kit before leaving this page.' : 'Save tools for this visit, then copy your list.';
  }

  for (const btn of filters) {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      render();
    });
  }
  find('#show-all').addEventListener('click', () => {
    filters[0].click();
    filters[0].focus();
  });
  for (const card of cards) {
    const save = card.querySelector('.kit-save');
    save.hidden = false;
    save.addEventListener('click', () => {
      if (!selected.delete(card)) selected.add(card);
      render();
      if (card.hidden) find('[data-filter="saved"]').focus();
    });
  }
  copy.addEventListener('click', async () => {
    const text = ['VentTools kit list', ...Array.from(selected, (card, index) => {
      const fields = ['h2', '.kit-model', '.kit-size'].map(s => card.querySelector(s).textContent);
      return (index + 1) + '. ' + fields.join(' · ') + '\nhttps://venttools.com/shop/#' + card.id;
    })].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Kit list copied';
    } catch {
      find('#kit-manual').hidden = false;
      const manual = find('#kit-text');
      manual.value = text;
      manual.select();
    }
  });
  find('.kit-pitch').addEventListener('click', () => report('shop_sponsor_click', { placement: 'shop' }));
  function showLinkedTool() {
    if (cards.some(c => '#' + c.id === location.hash && c.hidden)) {
      filter = 'all';
      render();
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', showLinkedTool);
  prepareLinks();
  find('.kit-bar').hidden = false;
  find('.kit-info').hidden = false;
  render();
}());
