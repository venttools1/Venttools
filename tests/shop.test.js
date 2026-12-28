'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const shop = read('shop/index.html');
const cache = read('sw.js');
const art = read('assets/kit.svg');
const cards = Array.from(shop.matchAll(/<article class="kit-card" id="([a-z]+)" data-task="([a-z]+)"[\s\S]*?<\/article>/g));
assert.equal(cards.length, 12);
assert.equal(new Set(cards.map(m => m[1])).size, cards.length);
const dest = new Set();
let eligible = 0;
for (const [html, id, task] of cards) {
  assert.ok(shop.includes('data-filter="' + task + '"'), task);
  assert.ok(art.includes('<symbol id="' + id + '"'), id);
  assert.ok(html.includes('/assets/kit.svg#' + id + '"'), id);
  const target = new URL(html.match(/class="kit-out" href="([^"]+)"/)[1]);
  assert.equal(target.protocol, 'https:');
  if (id === 'crimper') {
    assert.equal(target.hostname, 'www.kleintools.co.uk');
  } else {
    assert.equal(target.hostname, 'www.tooled-up.com');
    assert.match(target.pathname, /^\/[a-z0-9-]+\/prod\/[0-9]+\/$/);
    eligible++;
  }
  dest.add(target.href);
}
assert.equal(eligible, 11);
assert.equal(dest.size, cards.length);
assert.ok(shop.includes('mailto:info@venttools.com?subject='));
assert.ok(!shop.includes('awin1.com'));
assert.ok(read('sitemap.xml').includes('<loc>https://venttools.com/shop/</loc>'));
for (const page of ['index.html','ductwork-offset-calculator/index.html','round-rectangular-duct-converter/index.html']) {
  assert.ok(read(page).includes('href="/shop/">Shop</a>'));
}
for (const asset of ['/shop/','/assets/kit.svg', ...Array.from(shop.matchAll(/(?:src|href)="(\/shop\/shop\.(?:css|js)\?[^"]+)"/g), m=>m[1])]) {
  assert.ok(cache.includes("'" + asset + "'"), asset);
}
console.log('12 unique tools, direct destinations, diagrams, sponsor contact, shop navigation and offline assets passed.');
