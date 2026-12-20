const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pages = [
  ['en', 'vienna', 'Vienna'],
  ['en', 'munich-airport', 'Munich Airport (MUC)'],
  ['en', 'prague', 'Prague (Czech Republic)'],
  ['de', 'vienna', 'Vienna'],
  ['de', 'munich-airport', 'Munich Airport (MUC)'],
  ['de', 'prague', 'Prague (Czech Republic)']
];

function getBookingLinks(locale, page) {
  const relative = locale === 'de'
    ? `public/de/destinations/${page}.html`
    : `public/destinations/${page}.html`;
  const html = fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');
  return [...html.matchAll(/(<a\b[^>]*\bhref="([^"]*booking\.html[^"]*)"[^>]*>)([\s\S]*?)<\/a>/gi)]
    .map(match => ({ tag: match[1], href: match[2], text: match[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }));
}

for (const [locale, page, destination] of pages) {
  test(`${locale} ${page} booking calls preserve the route and valid link markup`, () => {
    const routeCalls = getBookingLinks(locale, page).filter(link =>
      /Book (This Transfer|Mercedes-Benz|Transfer)|Transfer online buchen|Transfer buchen|Mercedes-Benz.*buchen|Prag.*buchen/i.test(link.text));

    assert.ok(routeCalls.length > 0, 'expected at least one route booking call');
    for (const link of routeCalls) {
      assert.ok(link.href.startsWith(locale === 'de' ? '/de/booking.html?' : '/booking.html?'), link.href);
      const params = new URLSearchParams(link.href.split('?')[1]);
      assert.equal(params.get('service'), 'one-way', link.href);
      assert.equal(params.get('pickup'), 'Salzburg', link.href);
      assert.equal(params.get('dropoff'), destination, link.href);
    }

    for (const link of routeCalls) {
      assert.doesNotMatch(link.tag, /class="[^"]*\?/i, 'route query must not be stored in a class attribute');
    }
    for (const link of getBookingLinks(locale, page)) {
      assert.doesNotMatch(link.tag, /\bclass="[^"]*"[^>]*\bclass=/i, 'booking anchor must not have duplicate class attributes');
    }
  });
}

test('vehicle-specific destination calls preserve the selected vehicle', () => {
  for (const [locale, page] of pages) {
    const links = getBookingLinks(locale, page);
    for (const link of links.filter(item => /Book Mercedes-Benz/.test(item.text))) {
      const params = new URLSearchParams(link.href.split('?')[1]);
      assert.ok(['e-class', 'v-class', 'vito'].includes(params.get('vehicle')), `${locale}/${page}: ${link.text}`);
    }
  }
});

for (const [locale, page] of pages.filter(([, page]) => page !== 'prague')) {
  test(`${locale} ${page} V-Class capacity matches the approved six-passenger limit`, () => {
    const { tag, href, text } = getBookingLinks(locale, page)
      .find(link => link.href.includes('vehicle=v-class')) || {};
    assert.ok(tag, 'expected a V-Class booking link');
    const file = locale === 'de'
      ? path.join(__dirname, '..', `public/de/destinations/${page}.html`)
      : path.join(__dirname, '..', `public/destinations/${page}.html`);
    const html = fs.readFileSync(file, 'utf8');
    const titleAt = html.indexOf('Mercedes-Benz V-Class');
    const vehicleAt = html.indexOf('vehicle=v-class', titleAt);
    const card = html.slice(titleAt, vehicleAt);
    assert.ok(card.includes(locale === 'de' ? 'Bis zu 6 Personen' : 'Up to 6 Pax Capacity'));
    assert.doesNotMatch(card, /(?:Up to 8 Pax Capacity|Bis zu 8 Personen)/);
    assert.ok(text.includes('Mercedes-Benz V-Class'));
  });
}

const tourCapacityPages = [
  ['en', 'eagles-nest'], ['en', 'hallstatt'], ['en', 'innsbruck'], ['en', 'zell-am-see'],
  ['de', 'eagles-nest'], ['de', 'hallstatt'], ['de', 'innsbruck'], ['de', 'zell-am-see']
];

for (const [locale, page] of tourCapacityPages) {
  test(`${locale} ${page} tour V-Class capacity is six passengers`, () => {
    const file = locale === 'de'
      ? path.join(__dirname, '..', `public/de/tours/${page}.html`)
      : path.join(__dirname, '..', `public/tours/${page}.html`);
    const html = fs.readFileSync(file, 'utf8');
    const titleAt = html.indexOf('>Mercedes-Benz V-Class</div>');
    const vitoAt = html.indexOf('>Mercedes-Benz Vito Tourer</div>', titleAt);
    assert.ok(titleAt >= 0 && vitoAt > titleAt, 'expected a V-Class card followed by a Vito card');
    const card = html.slice(titleAt, vitoAt);
    assert.ok(card.includes(locale === 'de' ? 'Bis zu 6 Pers.' : 'Up to 6 Pax'));
    assert.doesNotMatch(card, /(?:Up to 8 Pax|Bis zu 8 Pers\.)/);
  });
}
