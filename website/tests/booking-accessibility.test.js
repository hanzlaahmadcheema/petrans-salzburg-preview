'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('English and German booking selectors expose group and selected state to assistive technology',()=>{
  for(const file of ['booking.html','de/booking.html']){
    const html=fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
    assert.match(html,/id="trip-type-label"[^>]*>[^<]+<\/p>\s*<div[^>]*role="group" aria-labelledby="trip-type-label"/);
    const serviceButtons=[...html.matchAll(/<button\b(?=[^>]*class="[^"]*service-opt-btn[^"]*")[^>]*>/g)].map(match=>match[0]);
    assert.equal(serviceButtons.length,3);
    assert.deepEqual(serviceButtons.map(button=>button.match(/aria-pressed="(true|false)"/)?.[1]),['true','false','false']);
    assert.match(html,/id="water-preference-label"/);
    assert.match(html,/role="group" aria-labelledby="water-preference-label"/);
    const waterButtons=[...html.matchAll(/<button\b(?=[^>]*class="[^"]*water-opt-btn[^"]*")[^>]*>/g)].map(match=>match[0]);
    assert.equal(waterButtons.length,2);
    assert.deepEqual(waterButtons.map(button=>button.match(/aria-pressed="(true|false)"/)?.[1]),['true','false']);
    for(const vehicle of ['V_CLASS','VITO','E_CLASS','RENAULT','SPRINTER'])
      assert.match(html,new RegExp('role="button" aria-pressed="(?:true|false)"[^>]*data-veh="'+vehicle+'"|data-veh="'+vehicle+'" role="button" aria-pressed="(?:true|false)"'));
    assert.match(html,/data-step="1" aria-current="step"/);
    assert.ok(html.indexOf('class="flight-wait-badge')<html.indexOf('id="step1-flight"'),`${file} flight wait badge must appear above, not overlay, the flight input`);
    assert.doesNotMatch(html,/id="step1-flight"[^>]*>[\s\S]{0,160}class="absolute[^\"]*flight-wait-badge/);
  }
  const script=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  assert.match(script,/b\.setAttribute\('aria-pressed', 'false'\)[\s\S]*btn\.setAttribute\('aria-pressed', 'true'\)/);
  assert.match(script,/card\.setAttribute\('aria-pressed', 'true'\)/);
  assert.match(script,/card\.setAttribute\('aria-pressed', 'false'\)/);
  assert.match(script,/ind\.setAttribute\('aria-disabled', String\(step === 4\)\)/);
  assert.match(script,/ind\.setAttribute\('aria-current', 'step'\)/);
});

test('reverse-geocode outage keeps the pinned coordinates and exposes a bilingual warning',async()=>{
  const vm=require('node:vm');
  const locationsSource=fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8');
  const bookingSource=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const i18nSource=fs.readFileSync(path.join(__dirname,'../public/i18n.js'),'utf8');
  for(const failure of ['http-503','timeout']){
    for(const lang of ['en','de']){
      let requests=0;
      const window={PETRANS_I18N:{getLang:()=>lang}};
      const context={window,AbortSignal,URLSearchParams,URL,Date,console,
        fetch:async()=>{requests++;if(failure==='timeout')throw Object.assign(Error('timed out'),{name:'AbortError'});return {ok:false};}};
      vm.runInNewContext(locationsSource,context);
      const pinned=await window.PETRANS_LOCATIONS.reverseGeocode(47.7957,13.4143);
      assert.equal(pinned.label,'47.7957, 13.4143');
      assert.equal(pinned.lat,47.7957);assert.equal(pinned.lng,13.4143);
      assert.equal(pinned.source,'pin');assert.equal(pinned.reverseLookupUnavailable,true);
      assert.equal(requests,1,`${lang} ${failure} should settle without retrying a user-side request`);
    }
  }
  assert.match(bookingSource,/loc\.reverseLookupUnavailable \? window\.PETRANS_I18N\?\.t\('pinReverseUnavailable'\) : ''/);
  assert.match(bookingSource,/recalculateCustomRoute\(\);/);
  assert.match(i18nSource,/pinReverseUnavailable: 'We could not find a readable address for this pin\. The selected map coordinates will be used for routing\.'/);
  assert.match(i18nSource,/pinReverseUnavailable: 'Für diese Markierung wurde keine lesbare Adresse gefunden\. Die ausgewählten Kartenkoordinaten werden für die Route verwendet\.'/);
});

test('OSRM outage produces only an approximate route that booking must not price as final',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8');
  for(const failure of ['http-503','timeout']){
    const window={};
    const context={window,AbortSignal,URLSearchParams,URL,Date,console,
      fetch:async()=>{if(failure==='timeout')throw Object.assign(Error('timed out'),{name:'AbortError'});return {ok:false};}};
    vm.runInNewContext(source,context);
    const route=await window.PETRANS_LOCATIONS.routeBetween({lat:47.7933,lng:13.0043},{lat:47.5622,lng:13.6493});
    assert.equal(route.approx,true,`${failure} must be explicitly marked approximate`);
    assert.ok(route.distanceKm>0);assert.ok(route.durationText);assert.equal(route.geometry.type,'LineString');
  }
  const bookingSource=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  assert.match(bookingSource,/const validTransfer = \['ONE_WAY','RETURN'\]\.includes\(appState\.serviceType\) && appState\.routeReady/);
});
