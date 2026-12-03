// PETRANS Taxi & Tour Salzburg — Custom Locations, Nominatim Search, Leaflet Map & OSRM Routing
// Zero API keys, zero billing, graceful offline/timeout fallbacks.

(function (global) {
  'use strict';

  const SALZBURG_CENTER = { lat: 47.8095, lng: 13.0550 };
  const REQUEST_TIMEOUT_MS = 8000;
  const searchCache = new Map();

  // Hardcoded coordinates for instant zero-network quick chips & known places
  const KNOWN_PLACES = {
    'salzburg airport': { label: 'Salzburg Airport W. A. Mozart (SZG)', lat: 47.7933, lng: 13.0043, source: 'chip', isAirport: true },
    'szg': { label: 'Salzburg Airport W. A. Mozart (SZG)', lat: 47.7933, lng: 13.0043, source: 'chip', isAirport: true },
    'salzburg hbf': { label: 'Salzburg Central Train Station (Hbf)', lat: 47.8131, lng: 13.0450, source: 'chip' },
    'salzburg central': { label: 'Salzburg Central Train Station (Hbf)', lat: 47.8131, lng: 13.0450, source: 'chip' },
    'salzburg old town': { label: 'Salzburg City Center / Old Town', lat: 47.7989, lng: 13.0473, source: 'chip', isCityCenter: true },
    'salzburg city center': { label: 'Salzburg City Center / Old Town', lat: 47.7989, lng: 13.0473, source: 'chip', isCityCenter: true },
    'hallstatt': { label: 'Hallstatt Lahn Terminal', lat: 47.5622, lng: 13.6493, source: 'chip', knownKm: 73, knownDuration: '1h 15m' },
    'zell am see': { label: 'Zell am See / Kaprun', lat: 47.3235, lng: 12.7968, source: 'chip', knownKm: 85, knownDuration: '1h 30m' },
    'kaprun': { label: 'Zell am See / Kaprun', lat: 47.2725, lng: 12.7595, source: 'chip', knownKm: 85, knownDuration: '1h 30m' },
    'munich airport': { label: 'Munich Airport (MUC)', lat: 48.3537, lng: 11.7750, source: 'chip', knownKm: 175, knownDuration: '1h 50m' },
    'muc': { label: 'Munich Airport (MUC)', lat: 48.3537, lng: 11.7750, source: 'chip', knownKm: 175, knownDuration: '1h 50m' },
    'vienna': { label: 'Vienna City Center / VIE', lat: 48.2082, lng: 16.3738, source: 'chip', knownKm: 300, knownDuration: '3h 15m' },
    'prague': { label: 'Prague (Czech Republic)', lat: 50.0755, lng: 14.4378, source: 'chip', knownKm: 375, knownDuration: '4h 15m' },
    'innsbruck': { label: 'Innsbruck Highlights', lat: 47.2692, lng: 11.4041, source: 'chip', knownKm: 185, knownDuration: '2h 00m' },
    'bad gastein': { label: 'Bad Gastein Valley', lat: 47.1157, lng: 13.1348, source: 'chip', knownKm: 100, knownDuration: '1h 30m' },
    'eagles nest': { label: 'Eagles Nest / Berchtesgaden', lat: 47.6111, lng: 13.0419, source: 'chip', knownKm: 30, knownDuration: '35m' },
    'saalbach': { label: 'Saalbach-Hinterglemm', lat: 47.3917, lng: 12.6367, source: 'chip', knownKm: 92, knownDuration: '1h 35m' },
    'werfen': { label: 'Werfen Ice Caves & Fortress', lat: 47.4828, lng: 13.1897, source: 'chip', knownKm: 50, knownDuration: '45m' }
  };

  function matchKnownPlace(text) {
    if (!text) return null;
    const norm = text.trim().toLowerCase();
    for (const [key, val] of Object.entries(KNOWN_PLACES)) {
      if (norm === key || norm.includes(key) || val.label.toLowerCase() === norm) {
        return { ...val };
      }
    }
    return null;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      return res;
    } finally {
      clearTimeout(timer);
    }
  }

  function formatNominatimResult(item) {
    const addr = item.address || {};
    const primary = item.name || addr.amenity || addr.hotel || addr.tourism || addr.road || item.display_name.split(',')[0];
    const parts = item.display_name.split(',').map((s) => s.trim()).filter(Boolean);
    const secondary = parts.slice(1, 4).join(', ');
    return {
      label: secondary ? `${primary}, ${secondary}` : item.display_name,
      shortName: primary,
      fullAddress: secondary || item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      source: 'search'
    };
  }

  async function searchLocations(query) {
    const q = (query || '').trim();
    if (q.length < 3) return [];
    const cacheKey = q.toLowerCase();
    if (searchCache.has(cacheKey)) {
      return searchCache.get(cacheKey);
    }

    try {
      const params = new URLSearchParams({
        format: 'jsonv2',
        addressdetails: '1',
        limit: '5',
        viewbox: '12.7,47.95,13.2,47.6',
        bounded: '0',
        q
      });
      const res = await fetchWithTimeout(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: { 'Accept-Language': (global.PETRANS_I18N && global.PETRANS_I18N.getLang() === 'de') ? 'de,en' : 'en,de' }
      });
      if (!res.ok) return [];
      const data = await res.json();
      const formatted = Array.isArray(data) ? data.map(formatNominatimResult) : [];
      searchCache.set(cacheKey, formatted);
      return formatted;
    } catch {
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
      const params = new URLSearchParams({
        format: 'jsonv2',
        lat: String(lat),
        lon: String(lng),
        addressdetails: '1'
      });
      const res = await fetchWithTimeout(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
        headers: { 'Accept-Language': (global.PETRANS_I18N && global.PETRANS_I18N.getLang() === 'de') ? 'de,en' : 'en,de' }
      });
      if (!res.ok) {
        return { label: fallbackLabel, lat, lng, source: 'pin' };
      }
      const data = await res.json();
      if (data && data.display_name) {
        const parts = data.display_name.split(',').map((s) => s.trim()).filter(Boolean);
        const label = parts.slice(0, 3).join(', ') || data.display_name;
        return { label, lat, lng, source: 'pin' };
      }
      return { label: fallbackLabel, lat, lng, source: 'pin' };
    } catch {
      return { label: fallbackLabel, lat, lng, source: 'pin' };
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
      return { distanceKm: 5.5, durationText: '15m', geometry: null, approx: false };
    }

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const data = await res.json();
        if (data && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          const distanceKm = Math.max(1, Math.round((route.distance / 1000) * 10) / 10);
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
  function attachLocationAutocomplete(inputEl, listEl, onSelect) {
    if (!inputEl || !listEl) return;
    let debounceTimer = null;
    let activeIndex = -1;
    let currentItems = [];

    function closeList() {
      listEl.classList.add('hidden');
      listEl.innerHTML = '';
      activeIndex = -1;
      currentItems = [];
    }

    function renderLoading() {
      const msg = (global.PETRANS_I18N && global.PETRANS_I18N.t('searchingAddr')) || 'Searching addresses...';
      listEl.innerHTML = `
        <div class="px-3.5 py-3 text-xs text-slate-400 flex items-center gap-2">
          <iconify-icon icon="lucide:loader-2" width="14" height="14" class="text-gold animate-spin"></iconify-icon>
          <span>${msg}</span>
        </div>`;
      listEl.classList.remove('hidden');
    }

    function renderItems(items) {
      currentItems = items;
      activeIndex = -1;
      if (!items.length) {
        const noMatch = (global.PETRANS_I18N && global.PETRANS_I18N.t('noSuggestMatch')) || 'No exact match found. Keep typing or use <strong>Pin on map</strong>.';
        listEl.innerHTML = `
          <div class="px-3.5 py-3 text-xs text-slate-400">
            ${noMatch}
          </div>`;
        listEl.classList.remove('hidden');
        return;
      }

      listEl.innerHTML = items
        .map(
          (item, idx) => `
          <button type="button" data-idx="${idx}" class="loc-suggest-item w-full text-left px-3.5 py-3 hover:bg-gold/15 border-b border-slate-800/80 last:border-b-0 flex items-start gap-2.5 transition min-h-[48px]">
            <iconify-icon icon="lucide:map-pin" width="16" height="16" class="text-gold shrink-0 mt-0.5"></iconify-icon>
            <div class="min-w-0 flex-1">
              <div class="text-xs sm:text-sm font-semibold text-snow truncate">${escapeHtml(item.shortName)}</div>
              <div class="text-[11px] text-slate-400 truncate">${escapeHtml(item.fullAddress)}</div>
            </div>
          </button>`
        )
        .join('');
      listEl.classList.remove('hidden');

      listEl.querySelectorAll('.loc-suggest-item').forEach((btn) => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          if (currentItems[idx]) {
            inputEl.value = currentItems[idx].label;
            closeList();
            if (onSelect) onSelect(currentItems[idx]);
          }
        });
      });
    }

    inputEl.addEventListener('input', () => {
      const val = inputEl.value.trim();
      clearTimeout(debounceTimer);
      if (val.length < 3) {
        closeList();
        return;
      }
      renderLoading();
      debounceTimer = setTimeout(async () => {
        const items = await searchLocations(val);
        if (document.activeElement === inputEl || !listEl.classList.contains('hidden')) {
          renderItems(items);
        }
      }, 300);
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
    if (global.L) return Promise.resolve(global.L);
    if (leafletPromise) return leafletPromise;

    leafletPromise = new Promise((resolve, reject) => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => (global.L ? resolve(global.L) : reject(new Error('Leaflet failed')));
      script.onerror = () => reject(new Error('Leaflet script failed to load'));
      document.head.appendChild(script);
    });
    return leafletPromise;
  }

  // Interactive Map Pin Modal (Full-screen on mobile, centered on desktop)
  async function openLocationMapModal({ title, initialLoc, pickupLoc, dropoffLoc, routeGeom, onConfirm }) {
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

    const modal = document.createElement('div');
    modal.id = 'petrans-map-modal';
    modal.className = 'fixed inset-0 z-[100] bg-midnight/95 sm:bg-midnight/85 backdrop-blur-md flex items-center justify-center sm:p-6';
    modal.innerHTML = `
      <div class="w-full h-full sm:h-[85vh] sm:max-w-3xl bg-surface sm:rounded-2xl border border-gold/40 shadow-2xl flex flex-col overflow-hidden">
        <div class="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-midnight/90 shrink-0 gap-3">
          <div class="min-w-0">
            <h3 class="text-sm sm:text-base font-bold font-outfit text-snow truncate">${escapeHtml(title || t('pinModalDefaultTitle') || 'Pin Location on Map')}</h3>
            <p class="text-[11px] text-slate-400">${escapeHtml(t('pinModalSub') || 'Tap anywhere on the map or drag the pin to set exact spot')}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" id="map-my-loc-btn" class="px-3 py-2 rounded-lg border border-gold/40 bg-surface text-gold text-xs font-semibold flex items-center gap-1.5 min-h-[48px] hover:bg-gold hover:text-midnight transition">
              <iconify-icon icon="lucide:crosshair" width="15" height="15"></iconify-icon>
              <span class="hidden sm:inline">${escapeHtml(t('myLocation') || 'My Location')}</span>
            </button>
            <button type="button" id="map-close-btn" class="w-12 h-12 rounded-lg border border-slate-700 text-slate-300 hover:text-gold flex items-center justify-center min-h-[48px] min-w-[48px]" aria-label="${escapeHtml(t('closeMap') || 'Close Map')}">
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

    setTimeout(() => map.invalidateSize(), 150);

    modal.querySelector('#map-my-loc-btn').addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          updatePin(pos.coords.latitude, pos.coords.longitude);
          map.setView([pos.coords.latitude, pos.coords.longitude], 14);
        },
        () => {
          map.setView([SALZBURG_CENTER.lat, SALZBURG_CENTER.lng], 12);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });

    function cleanup() {
      map.remove();
      modal.remove();
    }

    modal.querySelector('#map-close-btn').addEventListener('click', cleanup);

    const confirmBtn = modal.querySelector('#map-confirm-btn');
    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = `<span>${escapeHtml(t('findingAddress') || 'Finding address...')}</span>`;
      const loc = await reverseGeocode(chosenLat, chosenLng);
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

  global.PETRANS_LOCATIONS = {
    SALZBURG_CENTER,
    KNOWN_PLACES,
    matchKnownPlace,
    searchLocations,
    geocodeTopResult,
    reverseGeocode,
    routeBetween,
    attachLocationAutocomplete,
    openLocationMapModal,
    renderRoutePreviewMap
  };
})(window);
