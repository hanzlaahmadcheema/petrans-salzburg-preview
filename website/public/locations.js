// PETRANS Taxi & Tour Salzburg — Custom Locations, Photon Search, Leaflet Map & OSRM Routing
// Zero API keys, zero billing, graceful offline/timeout fallbacks.

(function (global) {
  'use strict';

  const SALZBURG_CENTER = { lat: 47.8095, lng: 13.0550 };
  const REQUEST_TIMEOUT_MS = 8000;
  const searchCache = new Map();

  // Curated places for instant suggestions, EN/DE matching, and zero-network routing
  const CURATED_PLACES = [
    // Popular Pickup Locations
    {
      label: 'Salzburg Airport W. A. Mozart (SZG)',
      shortName: 'Salzburg Airport (SZG)',
      shortNameDe: 'Flughafen Salzburg (SZG)',
      fullAddress: 'Innsbrucker Bundesstraße 95, 5020 Salzburg • Arrival Hall',
      fullAddressDe: 'Innsbrucker Bundesstraße 95, 5020 Salzburg • Ankunftshalle',
      category: 'pickup',
      lat: 47.7933,
      lng: 13.0043,
      isAirport: true,
      keywords: ['salzburg airport', 'szg', 'mozart', 'flughafen salzburg']
    },
    {
      label: 'Salzburg Central Train Station (Hbf)',
      shortName: 'Salzburg Central Station (Hbf)',
      shortNameDe: 'Salzburg Hauptbahnhof (Hbf)',
      fullAddress: 'Südtiroler Platz 1, 5020 Salzburg',
      fullAddressDe: 'Südtiroler Platz 1, 5020 Salzburg',
      category: 'pickup',
      lat: 47.8131,
      lng: 13.0450,
      keywords: ['salzburg hbf', 'salzburg central', 'train station', 'hauptbahnhof', 'bahnhof']
    },
    {
      label: 'Salzburg City Center / Old Town',
      shortName: 'Salzburg City Center / Old Town',
      shortNameDe: 'Salzburg Zentrum / Altstadt',
      fullAddress: 'Altstadt, 5020 Salzburg • Fixed Base €45.00',
      fullAddressDe: 'Altstadt, 5020 Salzburg • Mindestpreis €45.00',
      category: 'pickup',
      lat: 47.7989,
      lng: 13.0473,
      isCityCenter: true,
      keywords: ['salzburg old town', 'salzburg city center', 'altstadt', 'zentrum', 'mirabell', 'sacher']
    },

    // Popular Transfer Destinations
    {
      label: 'Munich Airport (MUC)',
      shortName: 'Munich Airport (MUC)',
      shortNameDe: 'Flughafen München (MUC)',
      fullAddress: 'Terminal 1 & 2, Munich (~175 km • 1h 50m)',
      fullAddressDe: 'Terminal 1 & 2, München (ca. 175 km • 1 Std. 50 Min.)',
      category: 'transfer',
      lat: 48.3537,
      lng: 11.7750,
      knownKm: 175,
      knownDuration: '1h 50m',
      keywords: ['munich airport', 'muc', 'flughafen münchen', 'münchen', 'munich']
    },
    {
      label: 'Zell am See / Kaprun',
      shortName: 'Zell am See / Kaprun',
      shortNameDe: 'Zell am See / Kaprun',
      fullAddress: 'Lake Zell & Kitzsteinhorn Glacier (~85 km • 1h 30m)',
      fullAddressDe: 'Zeller See & Kitzsteinhorn Gletscher (ca. 85 km • 1 Std. 30 Min.)',
      category: 'transfer',
      lat: 47.3235,
      lng: 12.7968,
      knownKm: 85,
      knownDuration: '1h 30m',
      keywords: ['zell am see', 'kaprun', 'kitzsteinhorn', 'glacier']
    },
    {
      label: 'Kitzbühel Ski Arena',
      shortName: 'Kitzbühel Ski Arena',
      shortNameDe: 'Skigebiet Kitzbühel',
      fullAddress: 'Tyrolean Ski Resort (~80 km • 1h 20m)',
      fullAddressDe: 'Tiroler Skigebiet (ca. 80 km • 1 Std. 20 Min.)',
      category: 'transfer',
      lat: 47.4492,
      lng: 12.3919,
      knownKm: 80,
      knownDuration: '1h 20m',
      keywords: ['kitzbühel', 'kitzbuhel', 'hahnenkamm', 'ski']
    },
    {
      label: 'Vienna City Center / VIE',
      shortName: 'Vienna City Center / VIE',
      shortNameDe: 'Wien Zentrum / Flughafen VIE',
      fullAddress: 'Vienna Ringstraße & VIE Airport (~300 km • 3h 15m)',
      fullAddressDe: 'Wien Ringstraße & Flughafen VIE (ca. 300 km • 3 Std. 15 Min.)',
      category: 'transfer',
      lat: 48.2082,
      lng: 16.3738,
      knownKm: 300,
      knownDuration: '3h 15m',
      keywords: ['vienna', 'vie', 'wien', 'schwechat']
    },
    {
      label: 'Prague (Czech Republic)',
      shortName: 'Prague (Czech Republic)',
      shortNameDe: 'Prag (Tschechien)',
      fullAddress: 'Prague Old Town & Hotels (~375 km • 4h 15m)',
      fullAddressDe: 'Prager Altstadt & Hotels (ca. 375 km • 4 Std. 15 Min.)',
      category: 'transfer',
      lat: 50.0755,
      lng: 14.4378,
      knownKm: 375,
      knownDuration: '4h 15m',
      keywords: ['prague', 'praha', 'prag', 'czech']
    },
    {
      label: 'Saalbach-Hinterglemm',
      shortName: 'Saalbach-Hinterglemm',
      shortNameDe: 'Saalbach-Hinterglemm',
      fullAddress: 'Skicircus Alpine Resort (~92 km • 1h 35m)',
      fullAddressDe: 'Skicircus Alpenresort (ca. 92 km • 1 Std. 35 Min.)',
      category: 'transfer',
      lat: 47.3917,
      lng: 12.6367,
      knownKm: 92,
      knownDuration: '1h 35m',
      keywords: ['saalbach', 'hinterglemm', 'ski']
    },

    // Popular Tour Destinations
    {
      label: 'Hallstatt Lahn Terminal',
      shortName: 'Hallstatt Heritage Village',
      shortNameDe: 'Hallstatt Weltkulturerbe',
      fullAddress: 'UNESCO Salzkammergut Lakes (~73 km • 1h 15m)',
      fullAddressDe: 'UNESCO Salzkammergut-Seen (ca. 73 km • 1 Std. 15 Min.)',
      category: 'tour',
      lat: 47.5622,
      lng: 13.6493,
      knownKm: 73,
      knownDuration: '1h 15m',
      keywords: ['hallstatt', 'salzkammergut', 'lahn', 'skywalk']
    },
    {
      label: 'Eagles Nest / Berchtesgaden',
      shortName: "Eagle's Nest & Berchtesgaden",
      shortNameDe: 'Kehlsteinhaus & Berchtesgaden',
      fullAddress: 'Kehlsteinhaus & Königssee (~30 km • 35m)',
      fullAddressDe: 'Kehlsteinhaus & Königssee (ca. 30 km • 35 Min.)',
      category: 'tour',
      lat: 47.6111,
      lng: 13.0419,
      knownKm: 30,
      knownDuration: '35m',
      keywords: ['eagles nest', "eagle's nest", 'kehlsteinhaus', 'berchtesgaden', 'königssee', 'konigssee']
    },
    {
      label: 'Werfen Ice Caves & Fortress',
      shortName: 'Werfen Ice Caves (Eisriesenwelt)',
      shortNameDe: 'Eisriesenwelt Werfen & Hohenwerfen',
      fullAddress: 'Tennengebirge & Hohenwerfen Castle (~50 km • 45m)',
      fullAddressDe: 'Tennengebirge & Burg Hohenwerfen (ca. 50 km • 45 Min.)',
      category: 'tour',
      lat: 47.4828,
      lng: 13.1897,
      knownKm: 50,
      knownDuration: '45m',
      keywords: ['werfen', 'eisriesenwelt', 'ice caves', 'hohenwerfen']
    },
    {
      label: 'Bad Gastein Valley',
      shortName: 'Bad Gastein & Thermal Valley',
      shortNameDe: 'Bad Gastein & Gasteinertal',
      fullAddress: '341m Waterfall & Felsentherme (~100 km • 1h 30m)',
      fullAddressDe: '341 m Wasserfall & Felsentherme (ca. 100 km • 1 Std. 30 Min.)',
      category: 'tour',
      lat: 47.1157,
      lng: 13.1348,
      knownKm: 100,
      knownDuration: '1h 30m',
      keywords: ['bad gastein', 'gastein', 'hofgastein', 'thermal']
    },
    {
      label: 'Swarovski Crystal Worlds (Wattens)',
      shortName: 'Swarovski Crystal Worlds',
      shortNameDe: 'Swarovski Kristallwelten Wattens',
      fullAddress: 'Wattens & Hall in Tirol (~165 km • 1h 45m)',
      fullAddressDe: 'Wattens & Hall in Tirol (ca. 165 km • 1 Std. 45 Min.)',
      category: 'tour',
      lat: 47.2939,
      lng: 11.5999,
      knownKm: 165,
      knownDuration: '1h 45m',
      keywords: ['swarovski', 'kristallwelten', 'crystal worlds', 'wattens', 'hall in tirol']
    },
    {
      label: 'Innsbruck Highlights',
      shortName: 'Innsbruck & Tyrolean Alps',
      shortNameDe: 'Innsbruck & Tiroler Alpen',
      fullAddress: 'Golden Roof & Nordkette (~185 km • 2h 00m)',
      fullAddressDe: 'Goldenes Dachl & Nordkette (ca. 185 km • 2 Std. 00 Min.)',
      category: 'tour',
      lat: 47.2692,
      lng: 11.4041,
      knownKm: 185,
      knownDuration: '2h 00m',
      keywords: ['innsbruck', 'tyrol', 'tirol', 'golden roof', 'goldenes dachl', 'bergisel']
    }
  ];

  function toPresetItem(place) {
    const isDe = global.PETRANS_I18N && global.PETRANS_I18N.getLang() === 'de';
    return {
      label: place.label,
      shortName: isDe ? place.shortNameDe : place.shortName,
      fullAddress: isDe ? place.fullAddressDe : place.fullAddress,
      lat: place.lat,
      lng: place.lng,
      source: 'preset',
      category: place.category,
      isAirport: Boolean(place.isAirport),
      isCityCenter: Boolean(place.isCityCenter),
      knownKm: place.knownKm,
      knownDuration: place.knownDuration
    };
  }

  function matchKnownPlace(text) {
    if (!text) return null;
    const norm = text.trim().toLowerCase();

    // Prefer exact labels across the whole directory before checking aliases.
    // Otherwise a generic alias such as "terminal" can classify Hallstatt Lahn
    // Terminal as Salzburg Airport simply because the airport entry appears first.
    for (const p of CURATED_PLACES) {
      if (p.label.toLowerCase() === norm || p.shortName.toLowerCase() === norm || p.shortNameDe.toLowerCase() === norm) {
        return toPresetItem(p);
      }
    }

    const matches = CURATED_PLACES.flatMap((place) =>
      place.keywords
        .filter((keyword) => keyword.length >= 4 && (norm === keyword || norm.includes(keyword)))
        .map((keyword) => ({ place, keyword }))
    ).sort((a, b) => b.keyword.length - a.keyword.length);

    if (matches.length) {
      const { place } = matches[0];
      if (place) {
        return toPresetItem(place);
      }
    }
    return null;
  }

  function getCuratedSuggestions(query, role) {
    const q = (query || '').trim().toLowerCase();
    if (!q) {
      // Empty / initial focus: return curated suggestions tailored to Pickup vs Dropoff
      const preferredOrder = role === 'pickup'
        ? ['pickup', 'transfer', 'tour']
        : ['transfer', 'tour', 'pickup'];
      const sorted = [];
      for (const cat of preferredOrder) {
        const items = CURATED_PLACES.filter((p) => p.category === cat);
        const cap = (role === 'pickup' && cat !== 'pickup') ? 2 : 5;
        for (const item of items.slice(0, cap)) {
          sorted.push(toPresetItem(item));
        }
      }
      return sorted;
    }

    const scored = [];
    for (const p of CURATED_PLACES) {
      const hay = [p.label, p.shortName, p.shortNameDe, p.fullAddress, p.fullAddressDe, ...p.keywords]
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) {
        const starts = p.shortName.toLowerCase().startsWith(q) || p.shortNameDe.toLowerCase().startsWith(q) || p.keywords.some((k) => k.startsWith(q));
        scored.push({ score: starts ? 2 : 1, item: toPresetItem(p) });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.item).slice(0, 6);
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    // The same deadline also covers reading the body after headers arrive.
    return fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  }

  function formatPhotonFeature(feature) {
    const props = feature?.properties || {};
    const coords = feature?.geometry?.coordinates || [];
    const streetAddress = [props.street, props.housenumber].filter(Boolean).join(' ');
    const cityAddress = [props.postcode, props.city || props.locality || props.district].filter(Boolean).join(' ');
    const primary = props.name || streetAddress || props.city || props.locality || props.district || props.state || props.country || 'Address';
    const secondary = [
      streetAddress && streetAddress !== primary ? streetAddress : '',
      cityAddress,
      props.state,
      props.country
    ].filter((part, index, parts) => part && parts.indexOf(part) === index && part !== primary).join(', ');
    return {
      label: secondary ? `${primary}, ${secondary}` : primary,
      shortName: primary,
      fullAddress: secondary || primary,
      lat: Number(coords[1]),
      lng: Number(coords[0]),
      source: 'search'
    };
  }

  async function searchLocations(query, onUnavailable) {
    const q = (query || '').trim();
    if (q.length < 3) return [];
    const language = (global.PETRANS_I18N && global.PETRANS_I18N.getLang() === 'de') ? 'de' : 'en';
    const cacheKey = `${language}:${q.toLowerCase()}`;
    if (searchCache.has(cacheKey)) {
      return searchCache.get(cacheKey);
    }

    try {
      let res;
      for (let attempt = 0; attempt < 2; attempt++) {
        res = await fetchWithTimeout('/api/locations/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query:q, language })
        });
        if (res.ok) break;
        if (res.status !== 503 || attempt > 0) throw Error('Search unavailable');
        await res.body?.cancel();
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      if (!res?.ok) throw Error('Search unavailable');
      const data = await res.json();
      if (!Array.isArray(data.features)) throw Error('Invalid search response');
      const seenLabels = new Set();
      const formatted = data.features.map(formatPhotonFeature).filter(item => {
        if (!Number.isFinite(item.lat) || Math.abs(item.lat) > 90 || !Number.isFinite(item.lng) || Math.abs(item.lng) > 180) return false;
        const labelKey = item.label.trim().normalize('NFKC').toLocaleLowerCase(language);
        if (seenLabels.has(labelKey)) return false;
        seenLabels.add(labelKey);
        return true;
      });
      searchCache.set(cacheKey, formatted);
      return formatted;
    } catch {
      onUnavailable?.();
      return [];
    }
  }

  async function geocodeTopResult(query) {
    const q = (query || '').trim();
    if (!q) return null;
    const known = matchKnownPlace(q);
    if (known) return known;
    const results = await searchLocations(q);
    if (results.length > 0) return results[0];
    return null;
  }

  async function reverseGeocode(lat, lng) {
    const fallbackLabel = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    try {
      const language = (global.PETRANS_I18N && global.PETRANS_I18N.getLang() === 'de') ? 'de' : 'en';
      const res = await fetchWithTimeout('/api/locations/reverse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng, language })
      });
      if (!res.ok) {
        return { label: fallbackLabel, lat, lng, source: 'pin', reverseLookupUnavailable: true };
      }
      const data = await res.json();
      if (data?.features?.length) {
        const result = formatPhotonFeature(data.features[0]);
        return { ...result, lat, lng, source: 'pin' };
      }
      return { label: fallbackLabel, lat, lng, source: 'pin', reverseLookupUnavailable: true };
    } catch {
      return { label: fallbackLabel, lat, lng, source: 'pin', reverseLookupUnavailable: true };
    }
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDuration(minutes) {
    const mins = Math.max(5, Math.round(minutes));
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h 00m`;
  }

  async function routeBetween(a, b) {
    if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) {
      return null;
    }

    // Same-point guard
    if (Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lng - b.lng) < 0.0005) {
      return null;
    }

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const data = await res.json();
        if (data && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          if (!Number.isFinite(route.distance) || route.distance <= 0 ||
              !Number.isFinite(route.duration) || route.duration <= 0) throw Error('Invalid route');
          const distanceKm = Math.max(1, Math.round(route.distance / 100) / 10);
          const durationText = formatDuration(route.duration / 60);
          return {
            distanceKm,
            durationText,
            geometry: route.geometry || null,
            approx: false
          };
        }
      }
    } catch {
      // Fall through to Haversine fallback
    }

    // Mandatory fallback: Haversine straight-line * 1.3 road factor
    const straightKm = haversineKm(a.lat, a.lng, b.lat, b.lng);
    const approxRoadKm = Math.max(2, Math.round(straightKm * 1.3 * 10) / 10);
    const estMinutes = Math.max(10, (approxRoadKm / 70) * 60);
    return {
      distanceKm: approxRoadKm,
      durationText: formatDuration(estMinutes),
      geometry: {
        type: 'LineString',
        coordinates: [
          [a.lng, a.lat],
          [b.lng, b.lat]
        ]
      },
      approx: true
    };
  }

  // Attach accessible keyboard-navigable autocomplete to an input + dropdown container
  function attachLocationAutocomplete(inputEl, listEl, onSelect, options = {}) {
    if (!inputEl || !listEl) return;
    const role = options.role || (inputEl.id && inputEl.id.includes('pickup') ? 'pickup' : 'dropoff');
    let debounceTimer = null;
    let searchVersion = 0;
    let activeIndex = -1;
    let currentItems = [];

    function tOr(key, fallback) {
      return (global.PETRANS_I18N && global.PETRANS_I18N.t(key)) || fallback;
    }

    function closeList() {
      clearTimeout(debounceTimer);
      searchVersion++;
      listEl.classList.add('hidden');
      listEl.innerHTML = '';
      activeIndex = -1;
      currentItems = [];
    }

    function getCategoryMeta(cat) {
      if (cat === 'pickup') {
        return {
          section: tOr('locSecPickup', 'Popular Pickup Locations'),
          badge: tOr('locBadgePickup', 'Pickup'),
          icon: 'lucide:plane-landing',
          badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
        };
      }
      if (cat === 'tour') {
        return {
          section: tOr('locSecTour', 'Tour Destinations'),
          badge: tOr('locBadgeTour', 'Tour'),
          icon: 'lucide:compass',
          badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        };
      }
      if (cat === 'transfer') {
        return {
          section: tOr('locSecTransfer', 'Popular Destinations'),
          badge: tOr('locBadgeTransfer', 'Transfer'),
          icon: 'lucide:navigation',
          badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        };
      }
      return {
        section: tOr('locSecSearch', 'Matching Addresses'),
        badge: '',
        icon: 'lucide:map-pin',
        badgeCls: ''
      };
    }

    function renderItems(items, isSearchingMore = false, unavailable = false, noExactMatch = false) {
      currentItems = items;
      activeIndex = -1;

      const statusMessage = unavailable
          ? tOr('searchUnavailable', 'Address search is unavailable. Use a shortcut or pin the location on the map.')
          : noExactMatch ? tOr('noSuggestMatch', 'No exact match found. Keep typing or use <strong>Pin on map</strong>.') : '';
      if (!items.length && !isSearchingMore) {
        listEl.innerHTML = `
          <div class="px-3.5 py-3 text-xs text-slate-400">
            ${statusMessage || tOr('noSuggestMatch', 'No exact match found. Keep typing or use <strong>Pin on map</strong>.')}
          </div>`;
        listEl.classList.remove('hidden');
        return;
      }

      let lastSection = '';
      const rowsHtml = items.map((item, idx) => {
        const meta = getCategoryMeta(item.source === 'preset' ? item.category : 'search');
        let headerHtml = '';
        if (meta.section !== lastSection) {
          lastSection = meta.section;
          headerHtml = `<div class="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gold/80 bg-midnight/95 border-b border-slate-800/80">${escapeHtml(meta.section)}</div>`;
        }
        const badgeHtml = meta.badge
          ? `<span class="px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase shrink-0 ${meta.badgeCls}">${escapeHtml(meta.badge)}</span>`
          : '';
        return `${headerHtml}
          <button type="button" data-idx="${idx}" class="loc-suggest-item w-full text-left px-3.5 py-2.5 hover:bg-gold/15 border-b border-slate-800/80 last:border-b-0 flex items-start gap-2.5 transition min-h-[48px]">
            <iconify-icon icon="${meta.icon}" width="16" height="16" class="text-gold shrink-0 mt-0.5"></iconify-icon>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs sm:text-sm font-semibold text-snow truncate">${escapeHtml(item.shortName)}</span>
                ${badgeHtml}
              </div>
              <div class="text-[11px] text-slate-400 truncate">${escapeHtml(item.fullAddress)}</div>
            </div>
          </button>`;
      }).join('');

      const loadingFooter = isSearchingMore
        ? `<div class="px-3.5 py-2.5 text-[11px] text-slate-400 flex items-center gap-2 bg-midnight/70">
            <iconify-icon icon="lucide:loader-2" width="13" height="13" class="text-gold animate-spin"></iconify-icon>
            <span>${escapeHtml(tOr('searchingAddr', 'Searching addresses...'))}</span>
          </div>`
        : '';

      const statusHtml = statusMessage
        ? `<div class="px-3.5 py-3 text-xs text-slate-400 border-b border-slate-800/80">${statusMessage}</div>`
        : '';
      listEl.innerHTML = statusHtml + rowsHtml + loadingFooter;
      listEl.classList.remove('hidden');

      listEl.querySelectorAll('.loc-suggest-item').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          if (currentItems[idx]) {
            inputEl.value = currentItems[idx].label;
            const chosen = currentItems[idx];
            closeList();
            if (onSelect) onSelect(chosen);
          }
        });
      });
    }

    function openDefaultOrFiltered(queryVal, triggerRemote) {
      const version = ++searchVersion;
      const q = (queryVal || '').trim();
      const presets = getCuratedSuggestions(q, role);

      if (q.length < 3 || !triggerRemote) {
        // Show curated suggestions when focused/empty or short query
        const displayList = q.length === 0 ? presets : (presets.length ? presets : getCuratedSuggestions('', role));
        renderItems(displayList, false);
        return;
      }

      // Keep presets available while Photon is loading.
      renderItems(presets, true);
      debounceTimer = setTimeout(async () => {
        let unavailable = false;
        const remote = await searchLocations(q, () => { unavailable = true; });
        if (version !== searchVersion || inputEl.value.trim() !== q) return;
        if (document.activeElement !== inputEl && listEl.classList.contains('hidden')) return;
        const presetLabels = new Set(presets.map((p) => p.label.toLowerCase()));
        const dedupedRemote = remote.filter((r) => !presetLabels.has(r.label.toLowerCase()));
        renderItems([...presets, ...dedupedRemote], false, unavailable, remote.length === 0);
      }, 280);
    }

    inputEl.addEventListener('focus', () => {
      clearTimeout(debounceTimer);
      // On focus, show curated popular pickup/transfer/tour options (or filtered matches if text exists)
      openDefaultOrFiltered('', false);
    });

    inputEl.addEventListener('click', () => {
      if (listEl.classList.contains('hidden')) {
        clearTimeout(debounceTimer);
        openDefaultOrFiltered('', false);
      }
    });

    inputEl.addEventListener('input', () => {
      const val = inputEl.value.trim();
      clearTimeout(debounceTimer);
      openDefaultOrFiltered(val, val.length >= 3);
    });

    inputEl.addEventListener('keydown', (e) => {
      if (listEl.classList.contains('hidden')) return;
      const btns = listEl.querySelectorAll('.loc-suggest-item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = Math.min(activeIndex + 1, btns.length - 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = Math.max(activeIndex - 1, 0);
      } else if (e.key === 'Enter' && activeIndex >= 0 && currentItems[activeIndex]) {
        e.preventDefault();
        inputEl.value = currentItems[activeIndex].label;
        const chosen = currentItems[activeIndex];
        closeList();
        if (onSelect) onSelect(chosen);
        return;
      } else if (e.key === 'Escape') {
        closeList();
        return;
      } else {
        return;
      }
      btns.forEach((b, i) => {
        b.classList.toggle('bg-gold/20', i === activeIndex);
      });
    });

    document.addEventListener('click', (e) => {
      if (!inputEl.contains(e.target) && !listEl.contains(e.target)) {
        closeList();
      }
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Lazy-load Leaflet CSS/JS once if not already present
  let leafletPromise = null;
  function ensureLeaflet() {
    if (leafletPromise) return leafletPromise;
    const assets = [];
    let timeout;
    leafletPromise = (async () => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        assets.push(link);
      }
      if (!global.L) {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        assets.push(script);
      }
      const loaded = Promise.all(assets.map(asset => new Promise((resolve, reject) => {
        asset.onload = resolve;
        asset.onerror = () => reject(new Error('Map asset failed to load'));
        document.head.appendChild(asset);
      })));
      try {
        await Promise.race([loaded, new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Map loading timed out')), REQUEST_TIMEOUT_MS);
        })]);
        if (!global.L) throw new Error('Map library unavailable');
        return global.L;
      } catch (error) {
        assets.forEach(asset => asset.remove());
        throw error;
      } finally {
        clearTimeout(timeout);
        assets.forEach(asset => { asset.onload = asset.onerror = null; });
        leafletPromise = null;
      }
    })();
    return leafletPromise;
  }

  // Interactive Map Pin Modal (Full-screen on mobile, centered on desktop)
  async function openLocationMapModal({ title, initialLoc, pickupLoc, dropoffLoc, routeGeom, onConfirm }) {
    const opener = document.activeElement;
    let L;
    const t = (k) => (global.PETRANS_I18N ? global.PETRANS_I18N.t(k) : null);
    try {
      L = await ensureLeaflet();
    } catch {
      alert(t('pinMapModalErr') || 'Map could not be loaded right now. Please type your address or select a quick destination.');
      return;
    }

    const startLat = initialLoc && initialLoc.lat != null ? initialLoc.lat : SALZBURG_CENTER.lat;
    const startLng = initialLoc && initialLoc.lng != null ? initialLoc.lng : SALZBURG_CENTER.lng;

    if (document.getElementById('petrans-map-modal')) return;
    const modal = document.createElement('dialog');
    modal.id = 'petrans-map-modal';
    modal.setAttribute('aria-labelledby', 'petrans-map-title');
    modal.className = 'fixed inset-0 m-0 h-full w-full border-0 p-0 text-inherit bg-midnight/95 sm:bg-midnight/85 backdrop-blur-md flex items-center justify-center sm:p-6';
    modal.style.maxWidth = 'none';
    modal.style.maxHeight = 'none';
    modal.innerHTML = `
      <div class="w-full h-full sm:h-[85vh] sm:max-w-3xl bg-surface sm:rounded-2xl border border-gold/40 shadow-2xl flex flex-col overflow-hidden">
        <div class="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-midnight/90 shrink-0 gap-3">
          <div class="min-w-0">
            <h3 id="petrans-map-title" class="text-sm sm:text-base font-bold font-outfit text-snow truncate">${escapeHtml(title || t('pinModalDefaultTitle') || 'Pin Location on Map')}</h3>
            <p class="text-[11px] text-slate-400">${escapeHtml(t('pinModalSub') || 'Tap anywhere on the map or drag the pin to set exact spot')}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" id="map-my-loc-btn" aria-label="${escapeHtml(t('myLocation') || 'My Location')}" class="px-3 py-2 rounded-lg border border-gold/40 bg-surface text-gold text-xs font-semibold flex items-center gap-1.5 min-h-[48px] hover:bg-gold hover:text-midnight transition">
              <iconify-icon icon="lucide:crosshair" width="15" height="15"></iconify-icon>
              <span class="hidden sm:inline">${escapeHtml(t('myLocation') || 'My Location')}</span>
            </button>
            <button type="button" id="map-close-btn" autofocus class="w-12 h-12 rounded-lg border border-slate-700 text-slate-300 hover:text-gold flex items-center justify-center min-h-[48px] min-w-[48px]" aria-label="${escapeHtml(t('closeMap') || 'Close Map')}">
              <iconify-icon icon="lucide:x" width="20" height="20"></iconify-icon>
            </button>
          </div>
        </div>

        <div id="petrans-leaflet-canvas" class="flex-1 w-full bg-slate-900 relative z-0"></div>

        <div class="p-4 border-t border-slate-800 bg-midnight/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div class="text-xs text-slate-300 min-w-0">
            <span class="text-slate-400 block text-[10px] uppercase tracking-wider">${escapeHtml(t('selectedCoords') || 'Selected Coordinates')}</span>
            <span id="map-coord-readout" class="font-mono text-gold font-semibold">${startLat.toFixed(4)}, ${startLng.toFixed(4)}</span>
          </div>
          <button type="button" id="map-confirm-btn" class="btn-gold py-3 px-6 text-sm font-bold min-h-[48px] flex items-center justify-center gap-2">
            <iconify-icon icon="lucide:check" width="18" height="18"></iconify-icon>
            <span>${escapeHtml(t('useThisLocation') || 'Use This Location')}</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.showModal();

    const map = L.map('petrans-leaflet-canvas', { zoomControl: true }).setView([startLat, startLng], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    let chosenLat = startLat;
    let chosenLng = startLng;
    const marker = L.marker([startLat, startLng], { draggable: true }).addTo(map);
    const readout = modal.querySelector('#map-coord-readout');

    function updatePin(lat, lng) {
      chosenLat = lat;
      chosenLng = lng;
      marker.setLatLng([lat, lng]);
      if (readout) readout.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }

    map.on('click', (e) => updatePin(e.latlng.lat, e.latlng.lng));
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      updatePin(pos.lat, pos.lng);
    });

    if (routeGeom && routeGeom.coordinates && routeGeom.coordinates.length > 1) {
      const latlngs = routeGeom.coordinates.map(([lng, lat]) => [lat, lng]);
      const line = L.polyline(latlngs, { color: '#D4AF37', weight: 4, opacity: 0.9 }).addTo(map);
      map.fitBounds(line.getBounds(), { padding: [36, 36] });
    } else if (pickupLoc && dropoffLoc && pickupLoc.lat && dropoffLoc.lat) {
      const bounds = L.latLngBounds([
        [pickupLoc.lat, pickupLoc.lng],
        [dropoffLoc.lat, dropoffLoc.lng]
      ]);
      map.fitBounds(bounds, { padding: [40, 40] });
    }

    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    modal.querySelector('#map-my-loc-btn').addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!modal.open) return;
          updatePin(pos.coords.latitude, pos.coords.longitude);
          map.setView([pos.coords.latitude, pos.coords.longitude], 14);
        },
        () => {
          if (!modal.open) return;
          map.setView([SALZBURG_CENTER.lat, SALZBURG_CENTER.lng], 12);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });

    function cleanup() {
      if (!modal.open) return;
      clearTimeout(resizeTimer);
      map.remove();
      modal.close();
      modal.remove();
      opener?.focus({preventScroll:true});
    }

    modal.querySelector('#map-close-btn').addEventListener('click', cleanup);
    modal.addEventListener('cancel', event => {
      event.preventDefault();
      cleanup();
    });

    const confirmBtn = modal.querySelector('#map-confirm-btn');
    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = `<span>${escapeHtml(t('findingAddress') || 'Finding address...')}</span>`;
      const loc = await reverseGeocode(chosenLat, chosenLng);
      if (!modal.open) return;
      cleanup();
      if (onConfirm) onConfirm(loc);
    });
  }

  // Inline Route Preview Map (when both pickup and dropoff have coordinates)
  let previewMapInstance = null;
  async function renderRoutePreviewMap(containerEl, pickupLoc, dropoffLoc, routeGeom) {
    if (!containerEl) return;
    if (!pickupLoc || !dropoffLoc || pickupLoc.lat == null || dropoffLoc.lat == null) {
      containerEl.classList.add('hidden');
      return;
    }

    let L;
    try {
      L = await ensureLeaflet();
    } catch {
      containerEl.classList.add('hidden');
      return;
    }

    containerEl.classList.remove('hidden');
    if (previewMapInstance) {
      previewMapInstance.remove();
      previewMapInstance = null;
    }

    previewMapInstance = L.map(containerEl, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(previewMapInstance);

    L.marker([pickupLoc.lat, pickupLoc.lng]).addTo(previewMapInstance).bindPopup('Pickup');
    L.marker([dropoffLoc.lat, dropoffLoc.lng]).addTo(previewMapInstance).bindPopup('Drop-off');

    if (routeGeom && routeGeom.coordinates && routeGeom.coordinates.length > 1) {
      const latlngs = routeGeom.coordinates.map(([lng, lat]) => [lat, lng]);
      const poly = L.polyline(latlngs, { color: '#D4AF37', weight: 4, opacity: 0.9 }).addTo(previewMapInstance);
      previewMapInstance.fitBounds(poly.getBounds(), { padding: [24, 24] });
    } else {
      const bounds = L.latLngBounds([
        [pickupLoc.lat, pickupLoc.lng],
        [dropoffLoc.lat, dropoffLoc.lng]
      ]);
      previewMapInstance.fitBounds(bounds, { padding: [24, 24] });
    }

    setTimeout(() => {
      if (previewMapInstance) previewMapInstance.invalidateSize();
    }, 120);
  }

  const CHAT_TRANSFER_KEY = 'petrans-chat-transfer';

  function createChatTransferButton(transfer, bookingPath) {
    const de = document.documentElement.lang.startsWith('de');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'inline-flex items-center min-h-[44px] text-gold underline';
    button.textContent = de ? 'Fahrt im Buchungsformular prüfen' : 'Review this trip in the booking form';
    button.addEventListener('click', () => {
      try {
        const id = global.crypto.randomUUID();
        const url = new URL(bookingPath, global.location.origin);
        url.searchParams.set('chat-trip', id);
        global.sessionStorage.setItem(CHAT_TRANSFER_KEY, JSON.stringify({id, transfer, at:Date.now()}));
        global.location.assign(url.href);
      } catch {
        button.textContent = de ? 'Fahrt konnte nicht übernommen werden. Bitte nutzen Sie das Buchungsformular.'
          : 'The trip could not be carried over. Please use the booking form.';
      }
    });
    return button;
  }

  function createChatBookingButton(prefill={}){
    const de=document.documentElement.lang.startsWith('de');
    const button=document.createElement('button');button.type='button';
    button.className='inline-flex items-center min-h-[44px] px-4 py-2 rounded-xl bg-gold text-midnight font-bold';
    button.textContent=de?'Buchung hier beginnen':'Start booking here';
    button.addEventListener('click',()=>{
      const dialog=document.createElement('dialog');dialog.className='fixed inset-0 m-auto w-[min(94vw,34rem)] max-h-[90vh] overflow-auto rounded-2xl border border-gold bg-midnight p-5 text-white shadow-2xl';dialog.setAttribute('aria-label',de?'Buchungsanfrage':'Booking request');
      const title=document.createElement('h2');title.className='text-xl font-bold text-gold';title.textContent=de?'Fahrt bestätigen':'Build your booking';dialog.append(title);
      const form=document.createElement('form');form.className='grid gap-3 mt-4';form.noValidate=true;dialog.append(form);
      const setFieldHidden=(element,hidden)=>{element.hidden=hidden;element.classList.toggle('hidden',hidden);};
      const labels=de?{service:'Fahrtart',pickup:'Abholung',dropoff:'Ziel',date:'Abholdatum und Uhrzeit',returnDate:'Rückfahrt',tour:'Tour',hours:'Stunden (Stadtrundfahrt)',pax:'Fahrgäste',vehicle:'Fahrzeug',stops:'Zwischenstopps',payment:'Zahlung',name:'Vollständiger Name',email:'E-Mail',phone:'Telefon',flight:'Flugnummer (falls zutreffend)',submit:'Preis berechnen',close:'Schließen',confirm:'Bestätigen und Buchung anfragen'}:{service:'Trip type',pickup:'Pickup address',dropoff:'Destination',date:'Pickup date and time',returnDate:'Return date and time',tour:'Tour',hours:'Hours (city tour)',pax:'Passengers',vehicle:'Vehicle',stops:'Intermediate stops',payment:'Payment',name:'Full name',email:'Email',phone:'Phone',flight:'Flight number (if applicable)',submit:'Calculate fare',close:'Close',confirm:'Confirm and request booking'};
      const field=(key,type='text',required=true)=>{const wrap=document.createElement('label');wrap.className='grid gap-1 text-sm';wrap.textContent=labels[key];const input=document.createElement('input');input.name=key;input.type=type;input.required=required;input.className='rounded-lg border border-slate-600 bg-slate-900 p-3 text-white';if(type==='number'){input.min=key==='pax'?'1':'0';input.max=key==='pax'?'12':key==='hours'?'24':'5';input.value=key==='pax'?'1':key==='hours'?'3':'0';}wrap.append(input);form.append(wrap);return input;};
      const select=(key,options)=>{const wrap=document.createElement('label');wrap.className='grid gap-1 text-sm';wrap.textContent=labels[key];const el=document.createElement('select');el.name=key;el.className='rounded-lg border border-slate-600 bg-slate-900 p-3 text-white';for(const [value,text] of options){const o=document.createElement('option');o.value=value;o.textContent=text;el.append(o);}wrap.append(el);form.append(wrap);return el;};
      const service=select('service',[['ONE_WAY',de?'Einfache Fahrt':'One way'],['RETURN',de?'Hin- und Rückfahrt':'Return'],['TOUR',de?'Tour':'Tour']]);
      const pickup=field('pickup');const dropoff=field('dropoff');const date=field('date','datetime-local');date.min=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(Date.now()+30*60*1000)).replace(' ','T');
      const returnDate=field('returnDate','datetime-local',false);setFieldHidden(returnDate.parentElement,true);
      const tour=select('tour',[['hallstatt','Hallstatt'],['sound-of-music','Sound of Music'],['salzburg-city','Salzburg City Tour'],['innsbruck-swarovski','Innsbruck & Swarovski'],['kaprun-zell-am-see','Kaprun & Zell am See'],['eagles-nest',"Eagle's Nest"],['grossglockner','Grossglockner'],['werfen-ice-caves','Werfen Ice Caves'],['zell-am-see','Zell am See'],['bad-gastein','Bad Gastein'],['swarovski-crystal-worlds','Swarovski Crystal Worlds'],['innsbruck','Innsbruck']]);setFieldHidden(tour.parentElement,true);
      const hours=field('hours','number',false);hours.min='3';hours.max='24';hours.value='3';setFieldHidden(hours.parentElement,true);
      const pax=field('pax','number');const vehicle=select('vehicle',[['E_CLASS','Mercedes E-Class'],['V_CLASS','Mercedes V-Class'],['VITO','Mercedes Vito'],['RENAULT','Renault'],['SPRINTER',de?'Mercedes Sprinter • 12 Fahrgäste':'Mercedes Sprinter • 12 passengers']]);
      const stops=field('stops','number',false);select('payment',[['PAY_TO_DRIVER_CASH',de?'Bar beim Fahrer':'Cash to driver'],['STRIPE_ONLINE',de?'Karte online':'Card online (Stripe)']]);
      field('name');field('email','email');field('phone','tel');field('flight', 'text', false);
      const error=document.createElement('p');error.className='text-rose-300';error.setAttribute('role','alert');form.append(error);
      const quoteView=document.createElement('div');quoteView.className='rounded-xl border border-gold p-3';quoteView.hidden=true;form.append(quoteView);
      const quoteBtn=document.createElement('button');quoteBtn.type='submit';quoteBtn.className='min-h-[44px] rounded-lg bg-gold px-4 py-2 font-bold text-midnight';quoteBtn.textContent=labels.submit;form.append(quoteBtn);
      const close=document.createElement('button');close.type='button';close.className='min-h-[44px] text-slate-300 underline';close.textContent=labels.close;close.addEventListener('click',()=>dialog.close());form.append(close);
      let quoteToken='';
      const capacities={E_CLASS:3,V_CLASS:6,VITO:8,RENAULT:8,SPRINTER:12};
      const syncCapacity=()=>{pax.max=String(Math.min(capacities[vehicle.value]||12,service.value==='TOUR'?8:12));};
      const syncService=()=>{setFieldHidden(dropoff.parentElement,service.value==='TOUR');setFieldHidden(returnDate.parentElement,service.value!=='RETURN');setFieldHidden(tour.parentElement,service.value!=='TOUR');setFieldHidden(hours.parentElement,service.value!=='TOUR'||tour.value!=='salzburg-city');setFieldHidden(stops.parentElement,service.value==='TOUR');syncCapacity();};
      service.addEventListener('change',syncService);vehicle.addEventListener('change',syncCapacity);tour.addEventListener('change',syncService);
      const validText=value=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=200?value.trim():'';
      const validTours=['hallstatt','sound-of-music','salzburg-city','innsbruck-swarovski','kaprun-zell-am-see','eagles-nest','grossglockner','werfen-ice-caves','zell-am-see','bad-gastein','swarovski-crystal-worlds','innsbruck'];
      const validVehicles=['E_CLASS','V_CLASS','VITO','RENAULT','SPRINTER'];
      if(prefill.serviceType==='RETURN'||prefill.serviceType==='TOUR')service.value=prefill.serviceType;
      if(validTours.includes(prefill.tourKey)){service.value='TOUR';tour.value=prefill.tourKey;}
      if(tour.value==='salzburg-city'&&Number.isInteger(prefill.tourHours)&&prefill.tourHours>=3&&prefill.tourHours<=24)hours.value=String(prefill.tourHours);
      if(validVehicles.includes(prefill.vehicleCategory))vehicle.value=prefill.vehicleCategory;
      if(Number.isInteger(prefill.passengerCount)&&prefill.passengerCount>=1&&prefill.passengerCount<=12)pax.value=String(prefill.passengerCount);
      if(!validVehicles.includes(prefill.vehicleCategory)&&Number(pax.value)>capacities[vehicle.value])
        vehicle.value=Number(pax.value)<=6?'V_CLASS':Number(pax.value)<=8?'VITO':'SPRINTER';
      if(Number.isInteger(prefill.intermediateStopsCount)&&prefill.intermediateStopsCount>=0&&prefill.intermediateStopsCount<=5)stops.value=String(prefill.intermediateStopsCount);
      pickup.value=validText(prefill.pickupAddress);
      dropoff.value=validText(prefill.dropoffAddress);
      syncService();
      const invalidateQuote=()=>{if(quoteToken){quoteToken='';quoteView.replaceChildren();quoteView.hidden=true;}};
      form.addEventListener('input',invalidateQuote);form.addEventListener('change',invalidateQuote);
      form.addEventListener('submit',async event=>{event.preventDefault();error.textContent='';
        if(Number(pax.value)>Number(pax.max)){error.textContent=de?`Dieses Fahrzeug passt für höchstens ${pax.max} Fahrgäste bei dieser Fahrtart.`:`This vehicle fits up to ${pax.max} passengers for this trip type.`;return;}
        quoteBtn.disabled=true;
        const values=Object.fromEntries(new FormData(form));
        const input={serviceType:values.service,pickupAddress:values.pickup,dropoffAddress:values.dropoff,
          pickupDateTime:values.date+':00',returnDateTime:values.returnDate?values.returnDate+':00':null,
          tourKey:values.tour,tourHours:values.tour==='salzburg-city'?Number(values.hours):8,
          passengerCount:Number(values.pax),vehicleCategory:values.vehicle,intermediateStopsCount:values.service==='TOUR'?0:Number(values.stops||0),
          paymentMethod:values.payment,flightNumber:values.flight,fullName:values.name,email:values.email,phoneNumber:values.phone,lang:de?'de':'en'};
        try{
          const r=await fetch('/api/chat/booking/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(25000)});const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||'Quote unavailable');
          quoteToken=d.quoteToken;quoteView.replaceChildren();const amount=document.createElement('p');amount.className='font-bold text-gold text-lg';amount.textContent=new Intl.NumberFormat(de?'de-AT':'en-IE',{style:'currency',currency:'EUR'}).format(d.amountEur);quoteView.append(amount);
          const summary=document.createElement('p');summary.className='mt-2 text-sm';summary.textContent=[values.service==='TOUR'?values.tour:(values.pickup+' → '+values.dropoff),values.date.replace('T',' '),values.vehicle,values.pax+' '+(de?'Fahrgäste':'passengers'),values.name,values.email,values.phone].join(' · ');quoteView.append(summary);
          const status=document.createElement('p');status.textContent=de?'Preis serverseitig berechnet. Nach dem Absenden bleibt die Buchung bis zur Bestätigung durch PETRANS ausstehend.':'Fare calculated by PETRANS. After submission, the request remains pending until PETRANS confirms it.';quoteView.append(status);
          const confirm=document.createElement('button');confirm.type='button';confirm.className='mt-3 min-h-[44px] rounded-lg bg-gold px-4 py-2 font-bold text-midnight';confirm.textContent=labels.confirm;quoteView.append(confirm);quoteView.hidden=false;
          confirm.addEventListener('click',async()=>{confirm.disabled=true;quoteBtn.disabled=true;form.querySelectorAll('input,select').forEach(control=>control.disabled=true);error.textContent='';try{
            const result=await fetch('/api/chat/booking/confirm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirmed:true,quoteToken}),signal:AbortSignal.timeout(30000)});
            const booked=await result.json();
            if(booked.code==='NOTIFICATION_REVIEW_REQUIRED'&&booked.bookingReference){
              quoteView.replaceChildren();quoteBtn.hidden=true;
              error.textContent=de
                ? 'Anfrage gespeichert: '+booked.bookingReference+'. Benachrichtigung unbestätigt. Bitte nicht erneut buchen. Kontaktieren Sie PETRANS unter +43 660 1640064.'
                : 'Request saved: '+booked.bookingReference+'. Notification unconfirmed. Do not book again. Contact PETRANS at +43 660 1640064.';
              return;
            }
            if(!result.ok||!booked.success)throw Error(booked.error||'Booking could not be submitted');
            if(booked.requiresPayment){
              const ref=booked.booking.reference;
              const unavailable=de?'Zahlung konnte nicht geöffnet werden. Bitte versuchen Sie es erneut.':'Secure payment could not be opened. Please retry.';
              const checkout=await fetch('/api/stripe/create-checkout-session',{method:'POST',headers:{'Content-Type':'application/json','X-Booking-Token':booked.bookingToken},body:JSON.stringify({bookingReference:ref,expectedCents:Math.round(d.amountEur*100),language:de?'de':'en'}),signal:AbortSignal.timeout(25000)});
              const payment=await checkout.json().catch(()=>null);
              if(!checkout.ok||!payment?.success||payment.amountEur!==d.amountEur||!payment.sessionId||
                typeof payment.url!=='string'||new URL(payment.url).protocol!=='https:')throw Error(unavailable);
              // The booking page needs the same tab-only proof as a standard Checkout return.
              try{
                sessionStorage.setItem('payment:'+ref,booked.bookingToken);
                sessionStorage.setItem('stripeSession:'+ref,payment.sessionId);
                sessionStorage.setItem('chatCheckout:'+ref,'1');
                sessionStorage.setItem('stripeBookingRef',ref);
              }catch{throw Error(de?'Bitte erlauben Sie Sitzungsspeicher für die Kartenzahlung.':'Allow session storage to continue with card payment.');}
              location.assign(payment.url);return;
            }
            quoteView.replaceChildren();const success=document.createElement('p');success.setAttribute('role','status');
            success.textContent=booked.notification?.dispatched
              ? (de?'Anfrage gespeichert: ':'Request saved: ')+booked.booking.reference+' — '+(de?'Ausstehend; PETRANS meldet sich in 15–30 Minuten per WhatsApp/E-Mail.':'Pending owner confirmation; expect WhatsApp/email in 15–30 minutes.')
              : (de?'Anfrage gespeichert: ':'Request saved: ')+booked.booking.reference+' — '+(de?'PETRANS wurde noch nicht benachrichtigt. Bitte kontaktieren Sie uns per WhatsApp unter +43 660 1640064 und nennen Sie diese Referenz.':'PETRANS has not been notified yet. Contact us on WhatsApp at +43 660 1640064 and give this reference.');
            quoteView.append(success);quoteBtn.hidden=true;
          }catch(err){error.textContent=err.message;confirm.disabled=false;quoteBtn.disabled=false;form.querySelectorAll('input,select').forEach(control=>control.disabled=false);}});
        }catch(err){error.textContent=err.message;}finally{quoteBtn.disabled=false;}
      });
      dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
    });
    return button;
  }

  function consumeChatTransfer(id) {
    if (!id) return null;
    try {
      const saved = JSON.parse(global.sessionStorage.getItem(CHAT_TRANSFER_KEY));
      if (saved?.id !== id) return null;
      global.sessionStorage.removeItem(CHAT_TRANSFER_KEY);
      if (Date.now() - saved.at > 10 * 60 * 1000) return null;
      const {pickup, dropoff, passengers, vehicle, serviceType, intermediateStopsCount} = saved.transfer;
      const validPoint = point => typeof point?.label === 'string' && point.label.length > 0 &&
        point.label.length <= 120 && Number.isFinite(point.lat) && Math.abs(point.lat) <= 90 &&
        Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
      if (!validPoint(pickup) || !validPoint(dropoff) || !Number.isInteger(passengers) ||
          passengers < 1 || passengers > 12 || !['ONE_WAY','RETURN'].includes(serviceType) ||
          !Number.isInteger(intermediateStopsCount) || intermediateStopsCount < 0 || intermediateStopsCount > 5 ||
          !['E_CLASS','V_CLASS','VITO','RENAULT','SPRINTER'].includes(vehicle)) return null;
      return new URLSearchParams({
        service:serviceType, pickup:pickup.label, plat:pickup.lat, plng:pickup.lng,
        dropoff:dropoff.label, dlat:dropoff.lat, dlng:dropoff.lng,
        pax:passengers, vehicle, stops:intermediateStopsCount
      });
    } catch {
      return null;
    }
  }

  global.PETRANS_LOCATIONS = {
    SALZBURG_CENTER,
    KNOWN_PLACES: CURATED_PLACES,
    matchKnownPlace,
    searchLocations,
    geocodeTopResult,
    reverseGeocode,
    routeBetween,
    attachLocationAutocomplete,
    openLocationMapModal,
    renderRoutePreviewMap,
    createChatTransferButton,
    createChatBookingButton,
    consumeChatTransfer
  };
})(window);
