// PETRANS Taxi & Tour Salzburg — Dedicated Booking Engine Controller
// Distraction-free 6-stage booking wizard with URL hydration and state persistence

// Known Route Distances (km)
const ROUTES_DB = {
  'hallstatt': { name: 'Hallstatt Lahn Terminal', distance: 73, duration: '1h 15m' },
  'zell-am-see': { name: 'Zell am See / Kaprun', distance: 85, duration: '1h 30m' },
  'munich-airport': { name: 'Munich Airport MUC', distance: 175, duration: '1h 50m' },
  'innsbruck': { name: 'Innsbruck Highlights', distance: 185, duration: '2h 00m' },
  'bad-gastein': { name: 'Bad Gastein Valley', distance: 100, duration: '1h 30m' },
  'eagles-nest': { name: 'Eagles Nest / Berchtesgaden', distance: 30, duration: '35m' },
  'saalbach': { name: 'Saalbach-Hinterglemm', distance: 92, duration: '1h 35m' },
  'vienna': { name: 'Vienna City Center / VIE', distance: 300, duration: '3h 15m' },
  'prague': { name: 'Prague Cross-Border', distance: 375, duration: '4h 15m' },
  'salzburg-airport': { name: 'Salzburg Airport W. A. Mozart (SZG)', distance: 5.5, duration: '18m' },
  'salzburg-old-town': { name: 'Salzburg City Center / Old Town', distance: 5.5, duration: '18m' },
  'salzburg-hbf': { name: 'Salzburg Central Station (Hbf)', distance: 6.0, duration: '20m' }
};

const TOURS_DB = {
  'hallstatt': { title: 'Hallstatt & Salzkammergut Lakes (8 Hours)', price: 450.0, tier: 2 },
  'sound-of-music': { title: 'Sound of Music & Salzburg Lakes (8 Hours)', price: 450.0, tier: 2 },
  'salzburg-city': { title: 'Salzburg City Tour (From €70/hr • Min 3h)', price: 210.0, tier: 1 },
  'innsbruck-swarovski': { title: 'Innsbruck and Swarovski Day Tour (8-9 Hours)', price: 600.0, tier: 3 },
  'kaprun-zell-am-see': { title: 'Kaprun and Zell am See Day Tour (8 Hours)', price: 500.0, tier: 2 },
  'eagles-nest': { title: 'Eagles Nest & Berchtesgaden (6-8 Hours)', price: 450.0, tier: 1 },
  'grossglockner': { title: 'Grossglockner High Alpine Glacier Road (8-9 Hours)', price: 550.0, tier: 2 },
  'werfen-ice-caves': { title: 'Werfen Ice Caves & Fortress (8 Hours)', price: 450.0, tier: 1 },
  'zell-am-see': { title: 'Zell am See & Kaprun Alpine Glacier (8 Hours)', price: 500.0, tier: 2 },
  'bad-gastein': { title: 'Bad Gastein Thermal & Waterfall (8 Hours)', price: 500.0, tier: 2 },
  'swarovski-crystal-worlds': { title: 'Swarovski Crystal Worlds & Hall in Tirol (8 Hours)', price: 550.0, tier: 2 },
  'innsbruck': { title: 'Innsbruck & Tyrolean Alps Highlights (8-9 Hours)', price: 600.0, tier: 3 }
};

// Route Resolution Helper (Guarantees €45 floor on Airport ↔ City Center)
function resolveRouteInfo(pickup, dropoff) {
  const p = (pickup || '').trim().toLowerCase();
  const d = (dropoff || '').trim().toLowerCase();

  const isAirport = (str) => /airport|szg|flughafen|mozart|terminal/i.test(str);
  const isCity = (str) => /old town|altstadt|city center|city centre|zentrum|salzburg hotel|salzburg city|salzburg zentrum|salzburg mitte|salzburg/i.test(str);
  const isHbf = (str) => /hbf|hauptbahnhof|central train|main station/i.test(str);

  if ((isAirport(p) && isCity(d) && !d.includes('munich') && !d.includes('vienna')) ||
      (isAirport(d) && isCity(p) && !p.includes('munich') && !p.includes('vienna'))) {
    if (isHbf(p) || isHbf(d)) {
      return { name: 'Salzburg Airport (SZG) ↔ Salzburg Hbf Station', distance: 6.0, duration: '20m' };
    }
    return { name: 'Salzburg Airport (SZG) ↔ Salzburg City Center / Old Town', distance: 5.5, duration: '18m' };
  }

  const check = (str) => {
    if (!str) return null;
    if (str.includes('hallstatt')) return { name: 'Hallstatt Lahn Terminal', distance: 73, duration: '1h 15m' };
    if (str.includes('zell am see') || str.includes('kaprun')) return { name: 'Zell am See / Kaprun', distance: 85, duration: '1h 30m' };
    if (str.includes('munich airport') || str.includes('muc')) return { name: 'Munich Airport MUC', distance: 175, duration: '1h 50m' };
    if (str.includes('munich')) return { name: 'Munich City Center', distance: 145, duration: '1h 45m' };
    if (str.includes('innsbruck')) return { name: 'Innsbruck Highlights', distance: 185, duration: '2h 00m' };
    if (str.includes('bad gastein')) return { name: 'Bad Gastein Valley', distance: 100, duration: '1h 30m' };
    if (str.includes('eagles nest') || str.includes('berchtesgaden')) return { name: 'Eagles Nest / Berchtesgaden', distance: 30, duration: '35m' };
    if (str.includes('saalbach')) return { name: 'Saalbach-Hinterglemm', distance: 92, duration: '1h 35m' };
    if (str.includes('vienna')) return { name: 'Vienna City Center / VIE', distance: 300, duration: '3h 15m' };
    if (str.includes('prague')) return { name: 'Prague Cross-Border', distance: 375, duration: '4h 15m' };
    if (str.includes('werfen')) return { name: 'Werfen Ice Caves & Fortress', distance: 50, duration: '45m' };
    if (str.includes('swarovski') || str.includes('wattens')) return { name: 'Swarovski Crystal Worlds', distance: 165, duration: '1h 55m' };
    if (str.includes('old town') || str.includes('altstadt') || str.includes('city center')) return { name: 'Salzburg City Center / Old Town', distance: 5.5, duration: '18m' };
    if (isAirport(str)) return { name: 'Salzburg Airport (SZG)', distance: 5.5, duration: '18m' };
    return null;
  };

  return check(d) || check(p);
}

window.selectQuickPickup = function(address) {
  document.getElementById('pickup-pin-note')?.classList.add('hidden');
  const pInput = document.getElementById('step1-pickup');
  if (pInput) pInput.value = address;
  appState.pickupAddress = address;
  appState.pickupChosen = true;
  const known = window.PETRANS_LOCATIONS?.matchKnownPlace(address);
  appState.pickupLoc = known || { label: address, lat: null, lng: null, source: 'chip' };
  const dInput = document.getElementById('step1-dropoff');
  const route = resolveRouteInfo(address, dInput ? dInput.value : '');
  if (route) {
    appState.distanceKm = route.distance;
    appState.durationText = route.duration;
  }
  recalculateCustomRoute();
  updateAllSummaries();
};

window.selectQuickDropoff = function(address, distance, duration) {
  document.getElementById('dropoff-pin-note')?.classList.add('hidden');
  const dInput = document.getElementById('step1-dropoff');
  if (dInput) dInput.value = address;
  appState.dropoffAddress = address;
  const known = window.PETRANS_LOCATIONS?.matchKnownPlace(address);
  appState.dropoffLoc = known || { label: address, lat: null, lng: null, source: 'chip' };
  if (distance) {
    appState.distanceKm = distance;
    if (duration) appState.durationText = duration;
  } else {
    const pInput = document.getElementById('step1-pickup');
    const route = resolveRouteInfo(pInput ? pInput.value : '', address);
    if (route) {
      appState.distanceKm = route.distance;
      appState.durationText = route.duration;
    }
  }
  recalculateCustomRoute();
  updateAllSummaries();
};

const VEHICLE_META = {
  'V_CLASS': {
    name: 'Mercedes-Benz V-Class',
    subtitle: 'Luxury Van (€2.80/km)',
    ratePerKm: 2.80,
    maxPax: 6,
    maxLuggage: 6,
    maxCabin: 6
  },
  'VITO': {
    name: 'Mercedes-Benz Vito (or similar van)',
    subtitle: 'Premium Van (€2.60/km)',
    ratePerKm: 2.60,
    maxPax: 8,
    maxLuggage: 8,
    maxCabin: 8
  },
  'E_CLASS': {
    name: 'Mercedes-Benz E-Class',
    subtitle: 'Premium Car (€2.50/km)',
    ratePerKm: 2.50,
    maxPax: 3,
    maxLuggage: 2,
    maxCabin: 2
  },
  'RENAULT': {
    name: 'Renault (or similar van)',
    subtitle: 'Standard Van (€2.50/km)',
    ratePerKm: 2.50,
    maxPax: 8,
    maxLuggage: 8,
    maxCabin: 8
  },
  'SPRINTER': {
    name: 'Sprinter (or similar)',
    subtitle: 'Group Minibus (€3.50/km)',
    ratePerKm: 3.50,
    maxPax: 12,
    maxLuggage: 12,
    maxCabin: 12
  }
};

const appState = {
  currentStep: 1,
  entrySource: 'direct',
  serviceType: 'ONE_WAY', // ONE_WAY | RETURN | TOUR
  pickupAddress: 'Salzburg Airport W. A. Mozart (SZG)',
  dropoffAddress: 'Hallstatt Lahn Terminal',
  pickupLoc: { label: 'Salzburg Airport W. A. Mozart (SZG)', lat: 47.7933, lng: 13.0043, source: 'chip' },
  dropoffLoc: { label: 'Hallstatt Lahn Terminal', lat: 47.5622, lng: 13.6493, source: 'chip' },
  routeGeom: null,
  routeApprox: false,
  routeReady: false,
  distanceKm: 73.0,
  durationText: '1h 15m',
  tourKey: 'hallstatt',
  tourHours: 8,
  intermediateStops: 0,
  pickupDate: '',
  pickupTime: '10:00',
  flightNumber: '',
  flightArrivalDate: '',
  flightArrivalTime: '',
  returnDate: '',
  returnTime: '10:00',
  vehicleCategory: 'V_CLASS',
  passengerCount: 1,
  largeLuggageCount: 0,
  cabinBagsCount: 0,
  childSeats: { baby: 0, child: 0, booster: 0 },
  skiEquipment: 0,
  hospitality: { water: 'STILL', temp: 'STANDARD' },
  customer: {
    fullName: '',
    email: '',
    phoneNumber: '',
    commChannel: 'WHATSAPP_EMAIL',
    language: 'en',
    isCompanyInvoice: false,
    companyName: '',
    taxNumber: '',
    billingStreet: '',
    specialRequests: ''
  },
  paymentMethod: 'PAY_TO_DRIVER_CASH',
  currentQuote: null
};

window.appState = appState;

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initDateDefaults();
  const restoredDraft = restoreBookingDraft();
  const prefill = bookingPrefillParams(restoredDraft);
  if (!restoredDraft) restoreSessionState();
  setupBookingEventListeners();
  setupCustomLocationFields();
  hydrateBookingFromUrl(prefill);
  const expiredDraftDate = normalizeDraftDates(restoredDraft);
  updateAllSummaries();
  checkCapacityWarning();
  initSpotlightCards();
  purgeLegacyCustomerCache();
  if (!window.PETRANS_ACCOUNT_SESSION?.read(sessionStorage,localStorage) &&
      sessionStorage.getItem('petrans-contact-owner')) clearAccountContact();
  setupContactDraft();
  connectAccountProfile();

  appState.customer.language = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || 'en';
  document.getElementById('step1-tour-select').value = appState.tourKey;
  if (appState.tourKey === 'salzburg-city') {
    document.getElementById('tour-hours').value = Number(prefill.get('hours')) || appState.savedCityHours || 3;
  }
  document.getElementById('tour-hours').addEventListener('input', syncTourDuration);
  document.getElementById('step1-stops-count').textContent = appState.intermediateStops;
  document.getElementById('step1-flight').value = appState.flightNumber;
  if(document.getElementById('step1-arrival-date'))document.getElementById('step1-arrival-date').value = appState.flightArrivalDate || '';
  if(document.getElementById('step1-arrival-time'))document.getElementById('step1-arrival-time').value = appState.flightArrivalTime || '';
  for (const type of ['baby', 'child', 'booster', 'ski']) adjustAddon(type, 0);
  const water = appState.hospitality.water === 'SPARKLING' ? 'SPARKLING' : 'STILL';
  document.querySelector('[data-water="' + water + '"]')?.click();
  if (appState.customer.isCompanyInvoice) toggleCompanyInvoice();
  document.getElementById('step1-return-date').value = appState.returnDate;
  document.getElementById('step1-return-time').value = appState.returnTime;
  for (const [id, key] of [['step1-return-date','returnDate'],['step1-return-time','returnTime']]) {
    document.getElementById(id).addEventListener('change', e => {
      appState[key] = e.target.value;
      document.getElementById('step1-error')?.classList.add('hidden');
      updateAllSummaries();
    });
  }
  document.querySelector('.service-opt-btn[data-val="' + appState.serviceType + '"]')?.click();
  document.querySelector('input[name="payment-method"][value="' + appState.paymentMethod + '"]')?.click();
  syncTourDuration();
  history.replaceState({ stage: 1, bookingPrefill: location.search }, '', location.pathname + location.search + '#step-1');
  setupFloatingBarAndDrawer();
  updateAllSummaries();
  finishBookingInitialization();
  handleStripeReturnParams();
  if(restoredDraft)void resumeCheckoutAfterAuth();
  if (expiredDraftDate) {
    const error = document.getElementById('step1-error');
    const errorText = document.getElementById('step1-error-text');
    if (error && errorText) {
      errorText.textContent = window.PETRANS_I18N?.t('expiredDraftDate') || 'Your saved pickup or return time has passed. Choose a new future date and time before continuing.';
      error.classList.remove('hidden');
    }
  }
});

function finishBookingInitialization() {
  document.getElementById('booking-startup-status')?.remove();
  for (const id of ['btn-step-next', 'mobile-sticky-continue-btn']) {
    const button = document.getElementById(id);
    if (button) button.disabled = false;
  }
}

// Default dates
function initDateDefaults() {
  const today = viennaNow().split('T')[0];
  const defaultPickup = nextDefaultViennaTime(60);
  const defaultReturn = nextDefaultViennaTime(180);
  const dateInput = document.getElementById('step1-date');
  if (dateInput && !dateInput.value) {
    dateInput.value = defaultPickup.date;
    appState.pickupDate = defaultPickup.date;
  }
  if (dateInput) dateInput.min = today;
  const timeInput = document.getElementById('step1-time');
  if (timeInput) {
    timeInput.value = defaultPickup.time;
    appState.pickupTime = defaultPickup.time;
  }
  const returnInput = document.getElementById('step1-return-date');
  if (returnInput && !returnInput.value) {
    returnInput.value = defaultReturn.date;
    appState.returnDate = defaultReturn.date;
  }
  if (returnInput) returnInput.min = appState.pickupDate || today;
  const returnTimeInput = document.getElementById('step1-return-time');
  if (returnTimeInput) {
    returnTimeInput.value = defaultReturn.time;
    appState.returnTime = defaultReturn.time;
  }
}

function nextDefaultViennaTime(startMinutes) {
  const now = Date.now();
  for (let offset = startMinutes; offset <= startMinutes + 180; offset += 15) {
    const wallTime = ViennaTime.wallTime(new Date(now + offset * 60 * 1000)).slice(0, 16);
    const utcTime = ViennaTime.toUtc(wallTime + ':00');
    if (utcTime && Date.parse(utcTime) > now) {
      return {date:wallTime.slice(0, 10), time:wallTime.slice(11, 16)};
    }
  }
  const wallTime = ViennaTime.wallTime(new Date(now + 24 * 60 * 60 * 1000)).slice(0, 16);
  return {date:wallTime.slice(0, 10), time:wallTime.slice(11, 16)};
}

function normalizeDraftDates(restoredDraft) {
  const pickupInput = document.getElementById('step1-date');
  const returnInput = document.getElementById('step1-return-date');
  const now = viennaNow();
  const today = now.slice(0, 10);
  let expired = false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(appState.pickupDate) || !Number.isFinite(Date.parse(appState.pickupDate + 'T00:00:00Z'))) {
    appState.pickupDate = today;
  } else if (restoredDraft) {
    const pickupAt = appState.pickupTime ? ViennaTime.toUtc(appState.pickupDate + 'T' + appState.pickupTime + ':00') : null;
    if (appState.pickupDate < today || (pickupAt && Date.parse(pickupAt) <= Date.now())) expired = true;
    if (appState.pickupDate < today) appState.pickupDate = today;
  }

  if (!appState.returnDate || !/^\d{4}-\d{2}-\d{2}$/.test(appState.returnDate) || !Number.isFinite(Date.parse(appState.returnDate + 'T00:00:00Z'))) {
    appState.returnDate = appState.pickupDate;
  } else if (appState.returnDate < appState.pickupDate) {
    appState.returnDate = appState.pickupDate;
    if (restoredDraft) expired = true;
  }

  if (pickupInput) {
    pickupInput.min = today;
    pickupInput.value = appState.pickupDate;
  }
  if (returnInput) {
    returnInput.min = appState.pickupDate;
    returnInput.value = appState.returnDate;
  }
  return expired;
}

// Session State Restoration
function restoreSessionState() {
  try {
    const raw = sessionStorage.getItem('petrans_booking_state');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.vehicleCategory && VEHICLE_META[parsed.vehicleCategory]) {
          appState.vehicleCategory = parsed.vehicleCategory;
        }
        if (parsed.passengerCount) appState.passengerCount = parsed.passengerCount;
        if (parsed.largeLuggageCount !== undefined) appState.largeLuggageCount = parsed.largeLuggageCount;
        if (parsed.pickupAddress) appState.pickupAddress = parsed.pickupAddress;
        if (parsed.dropoffAddress) appState.dropoffAddress = parsed.dropoffAddress;
        if (parsed.serviceType) appState.serviceType = parsed.serviceType;
      }
    }
  } catch (e) {
    console.warn('Session restoration skipped:', e);
  }
}

// URL Parameter Hydration with Affirmative Preselection
function bookingPrefillParams(restoredDraft) {
  const search = location.search;
  if (restoredDraft && history.state?.bookingPrefill === search) return new URLSearchParams();
  const params = new URLSearchParams(search);
  const chatId = params.get('chat-trip');
  if (!chatId) return params;
  const trip = window.PETRANS_LOCATIONS?.consumeChatTransfer(chatId);
  if (trip) return trip;
  const note = document.getElementById('preselection-banner-text');
  if (note) showPreselectionBanner(localText(
    'This chat trip could not be restored. Please verify the pickup, destination, and passenger count.',
    'Diese Fahrt aus dem Chat konnte nicht übernommen werden. Bitte prüfen Sie Abholort, Ziel und Fahrgastzahl.'));
  return params;
}

function hydrateBookingFromUrl(params) {
  let preselectedNote = '';

  // 1. Service param
  const serviceParam = params.get('service') || (appState.serviceType === 'HOURLY' ? 'hourly' : '');
  if (serviceParam) {
    const sKey = serviceParam.toUpperCase().replace('-', '_').replace(/^ONEWAY$/, 'ONE_WAY');
    if (['ONE_WAY', 'RETURN', 'TOUR', 'HOURLY'].includes(sKey)) {
      appState.serviceType = sKey;
    }
  }

  // 1b. Stops param
  const stopsParam = parseInt(params.get('stops'));
  if (!isNaN(stopsParam) && stopsParam >= 0 && stopsParam <= 5) {
    appState.intermediateStops = stopsParam;
    const sEl = document.getElementById('step1-stops-count');
    if (sEl) sEl.textContent = stopsParam;
  }

  // 2. Vehicle param
  const vehParam = params.get('vehicle') || params.get('car');
  if (vehParam) {
    const key = vehParam.toUpperCase().replace('-', '_').replace(/^([EV])CLASS$/, '$1_CLASS').replace(/^VITO_TOURER$/, 'VITO');
    if (VEHICLE_META[key]) {
      appState.vehicleCategory = key;
      const meta = VEHICLE_META[key];
      preselectedNote = `Vehicle Pre-selected: ${meta.name}. You can change this at any time.`;
    }
  }

  // 3. Tour param
  const routeKey = params.get('destination') || params.get('route');
  const destination = params.get('dropoff') || params.get('dest') ||
    (Object.hasOwn(ROUTES_DB, routeKey) ? ROUTES_DB[routeKey].name : routeKey);
  const tourDestination = serviceParam?.toLowerCase() === 'tour' && destination;
  const tourParam = params.get('tour') || (tourDestination && /^hallstatt( lahn terminal)?$/i.test(destination) ? 'hallstatt' : '');
  if (tourParam && Object.hasOwn(TOURS_DB, tourParam.toLowerCase())) {
    appState.serviceType = 'TOUR';
    appState.tourKey = tourParam.toLowerCase();
    const tour = TOURS_DB[appState.tourKey];
    preselectedNote = `Tour Pre-selected: ${tour.title}. You can customize your schedule or change services at any time.`;
    const tourSelect = document.getElementById('step1-tour-select');
    if (tourSelect) tourSelect.value = appState.tourKey;
    const transferFields = document.getElementById('step1-transfer-fields');
    const tourFields = document.getElementById('step1-tour-fields');
    const returnBox = document.getElementById('step1-return-box');
    if (transferFields) transferFields.classList.add('hidden');
    if (tourFields) tourFields.classList.remove('hidden');
    if (returnBox) returnBox.classList.add('hidden');
  } else if (tourParam || tourDestination) {
    // No fixed rate for this destination. Never inherit a different tour from a draft.
    appState.serviceType = 'TOUR';
    appState.tourKey = '';
    preselectedNote = '';
  }

  // 4. Pickup and Dropoff (with optional coordinates from Hero Bar)
  const pickupParam = params.get('pickup') || params.get('origin');
  const dropoffParam = appState.serviceType === 'TOUR' ? null : destination;
  const plat = parseFloat(params.get('plat'));
  const plng = parseFloat(params.get('plng'));
  const dlat = parseFloat(params.get('dlat'));
  const dlng = parseFloat(params.get('dlng'));
  const kmParam = parseFloat(params.get('km'));
  if (pickupParam) {
    appState.pickupAddress = pickupParam;
    appState.pickupChosen = true;
    const knownP = window.PETRANS_LOCATIONS?.matchKnownPlace(pickupParam);
    appState.pickupLoc = !isNaN(plat) && !isNaN(plng)
      ? { label: pickupParam, lat: plat, lng: plng, source: 'prefill' }
      : (knownP || { label: pickupParam, lat: null, lng: null, source: 'typed' });
    const pInput = document.getElementById('step1-pickup');
    if (appState.serviceType === 'TOUR' && appState.pickupLoc.source === 'preset') {
      appState.pickupAddress = appState.pickupLoc.label;
    }
    if (pInput) pInput.value = appState.pickupAddress;
  }
  if (dropoffParam) {
    appState.dropoffAddress = dropoffParam;
    const knownD = window.PETRANS_LOCATIONS?.matchKnownPlace(dropoffParam);
    appState.dropoffLoc = !isNaN(dlat) && !isNaN(dlng)
      ? { label: dropoffParam, lat: dlat, lng: dlng, source: 'prefill' }
      : (knownD || { label: dropoffParam, lat: null, lng: null, source: 'typed' });
    const dInput = document.getElementById('step1-dropoff');
    if (dInput) dInput.value = dropoffParam;
  }
  if (!isNaN(kmParam) && kmParam > 0) {
    appState.distanceKm = kmParam;
  }
  const resolvedRoute = resolveRouteInfo(appState.pickupAddress, appState.dropoffAddress);
  if (resolvedRoute) {
    appState.distanceKm = resolvedRoute.distance;
    appState.durationText = resolvedRoute.duration;
  }

  // 5. Passengers and Luggage
  const paxParam = parseInt(params.get('passengers') || params.get('pax'));
  if (!isNaN(paxParam) && paxParam >= 1 && paxParam <= 12) {
    appState.passengerCount = paxParam;
    const pEl = document.getElementById('step2-pax-count');
    if (pEl) pEl.textContent = paxParam;
  }
  const lugParam = parseInt(params.get('luggage') || params.get('bags'));
  if (!isNaN(lugParam) && lugParam >= 0 && lugParam <= 8) {
    appState.largeLuggageCount = lugParam;
    const lEl = document.getElementById('step2-luggage-count');
    if (lEl) lEl.textContent = lugParam;
  }

  if (!Object.hasOwn(TOURS_DB, appState.tourKey)) {
    const select = document.getElementById('step1-tour-select');
    select.prepend(new Option(localText('Choose a listed tour', 'Angebotene Tour auswählen'), ''));
    select.options[0].disabled = true;
    const help = document.createElement('p');
    help.id = 'tour-unavailable';
    help.className = 'mt-3 text-base text-gold';
    help.setAttribute('role', 'alert');
    help.textContent = localText('This tour has no online price. Contact PETRANS for a quote or choose another tour. ',
      'Für diese Tour gibt es keinen Onlinepreis. Bitte fragen Sie bei PETRANS an oder wählen Sie eine andere Tour. ');
    const call = document.createElement('a');
    call.href = 'tel:+436601640064';
    call.textContent = '+43 660 1640064';
    call.className = 'underline inline-flex items-center min-h-[44px]';
    help.append(call);
    select.after(help);
  }
  if (appState.serviceType === 'HOURLY') {
    document.querySelectorAll('.service-opt-btn').forEach(button => {
      button.classList.remove('active','border-gold','bg-gold/15','text-gold');
      button.classList.add('border-slate-700','bg-midnight','text-slate-300');
    });
    const notice = document.createElement('p');
    notice.id = 'hourly-unavailable';
    notice.className = 'text-base text-gold';
    notice.setAttribute('role','alert');
    notice.textContent = localText('For an hourly driver, call PETRANS on +43 660 1640064. Choose a trip type above to book online.',
      'Für eine stundenweise Buchung rufen Sie PETRANS unter +43 660 1640064 an. Für eine Onlinebuchung wählen Sie oben eine Fahrtart.');
    document.querySelector('.service-opt-btn').parentElement.after(notice);
  } else if (preselectedNote) {
    showPreselectionBanner(localText(preselectedNote, 'Ihre Vorauswahl wurde übernommen. Sie können die Angaben ändern.'));
  }

  syncVehicleCardSelection();
}

function showPreselectionBanner(text) {
  const banner = document.getElementById('preselection-banner');
  const textEl = document.getElementById('preselection-banner-text');
  if (banner && textEl) {
    textEl.textContent = text;
    banner.classList.remove('hidden');
  }
}

function dismissPreselectionBanner() {
  const banner = document.getElementById('preselection-banner');
  if (banner) banner.classList.add('hidden');
}

// Pricing Formula Calculation (Calibrated Centralized Fleet Engine)
function calculateClientPrice(serviceType, distanceKm, stopsCount, vehicleCategory, tourKey, tourHours, paymentMethod) {
  if (typeof window !== 'undefined' && typeof window.calculatePetransQuote === 'function') {
    const q = window.calculatePetransQuote({
      serviceType,
      distanceKm,
      intermediateStopsCount: stopsCount,
      vehicleCategory,
      tourKey,
      tourHours,
      paymentMethod: paymentMethod || appState.paymentMethod
    });
    return {
      grossTotal: q.grossTotal,
      netTotal: q.netTotal,
      vatAmount: q.vatAmount,
      baseFare: q.breakdown.baseFare,
      stopsFee: q.breakdown.stopsFee,
      overtimeFee: q.breakdown.overtimeFee,
      discountAmount: q.breakdown.discountAmount,
      ratePerKm: q.ratePerKm
    };
  }

  return null;
}

function localText(en, de) {
  return document.documentElement.lang.startsWith('de') ? de : en;
}

function isAirportPickup(address) {
  return /\b(airport|flughafen|szg|muc)\b/i.test(address || '');
}

function formatEuro(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  const locale = localText('en-IE', 'de-AT');
  return new Intl.NumberFormat(locale, {style:'currency', currency:'EUR'}).format(value);
}

function getVehicleCapacityError(category) {
  const vehicle = VEHICLE_META[category];
  if (!vehicle) return localText('Choose an available vehicle.', 'Bitte wählen Sie ein verfügbares Fahrzeug.');
  if (appState.serviceType === 'TOUR' && appState.passengerCount > 8) {
    return localText('Private tours allow up to 8 passengers. Reduce the passenger count.',
      'Private Touren sind auf 8 Fahrgäste begrenzt. Bitte reduzieren Sie die Personenzahl.');
  }
  if (appState.passengerCount > vehicle.maxPax || appState.largeLuggageCount > vehicle.maxLuggage ||
      appState.cabinBagsCount > vehicle.maxCabin) {
    return localText(
      `${vehicle.name} fits up to ${vehicle.maxPax} passengers, ${vehicle.maxLuggage} large bags and ${vehicle.maxCabin} cabin bags. Choose another vehicle or reduce the selected quantity.`,
      `${vehicle.name} bietet Platz für höchstens ${vehicle.maxPax} Fahrgäste, ${vehicle.maxLuggage} große Koffer und ${vehicle.maxCabin} Handgepäckstücke. Wählen Sie ein anderes Fahrzeug oder reduzieren Sie die Anzahl.`
    );
  }
  return '';
}

function showVehicleCapacityError(message) {
  const error = document.getElementById('capacity-error');
  if (!error) return;
  error.textContent = message;
  error.scrollIntoView({block:'center'});
}

function viennaNow() {
  return ViennaTime.wallTime(new Date());
}

function syncTourDuration() {
  const city = appState.tourKey === 'salzburg-city';
  document.getElementById('city-duration').classList.toggle('hidden', !city);
  appState.tourHours = city ? Number(document.getElementById('tour-hours').value) : 8;
  updateAllSummaries();
}

// Event Listeners for Stepper
function setupBookingEventListeners() {
  // Stepper Service Type Buttons (Stage 1)
  document.querySelectorAll('.service-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.service-opt-btn').forEach(b => {
        b.classList.remove('active', 'border-gold', 'bg-gold/15', 'text-gold');
        b.classList.add('border-slate-700', 'bg-midnight', 'text-slate-300');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active', 'border-gold', 'bg-gold/15', 'text-gold');
      btn.classList.remove('border-slate-700', 'bg-midnight', 'text-slate-300');
      btn.setAttribute('aria-pressed', 'true');

      const val = btn.getAttribute('data-val');
      document.getElementById('hourly-unavailable')?.remove();
      appState.serviceType = val;

      const transferFields = document.getElementById('step1-transfer-fields');
      const tourFields = document.getElementById('step1-tour-fields');
      const returnBox = document.getElementById('step1-return-box');

      if (val === 'TOUR') {
        // A transfer example is not a meeting point chosen by the tour guest.
        if (!appState.pickupChosen) {
          appState.pickupAddress = '';
          appState.pickupLoc = null;
          document.getElementById('step1-pickup').value = '';
        }
        if (transferFields) transferFields.classList.add('hidden');
        if (tourFields) tourFields.classList.remove('hidden');
        if (returnBox) returnBox.classList.add('hidden');
      } else {
        if (transferFields) transferFields.classList.remove('hidden');
        if (tourFields) tourFields.classList.add('hidden');
        if (returnBox) {
          if (val === 'RETURN') returnBox.classList.remove('hidden');
          else returnBox.classList.add('hidden');
        }
      }
      updateHospitalityVisibility();
      recalculateCustomRoute();
    });
  });

  // Pickup & Destination Live Input Listeners (Airport ↔ City Center €45 floor sync)
  const step1PickupInput = document.getElementById('step1-pickup');
  const step1DropoffInput = document.getElementById('step1-dropoff');
  const handleAddressChange = () => {
    const p = step1PickupInput?.value || '';
    const d = step1DropoffInput?.value || '';
    appState.pickupAddress = p;
    appState.dropoffAddress = d;
    const info = resolveRouteInfo(p, d);
    if (info) {
      appState.distanceKm = info.distance;
      appState.durationText = info.duration;
    }
  };
  if (step1PickupInput) {
    step1PickupInput.addEventListener('input', handleAddressChange);
    step1PickupInput.addEventListener('change', handleAddressChange);
  }
  if (step1DropoffInput) {
    step1DropoffInput.addEventListener('input', handleAddressChange);
    step1DropoffInput.addEventListener('change', handleAddressChange);
  }

  // Tour Select in Stage 1
  const step1TourSelect = document.getElementById('step1-tour-select');
  if (step1TourSelect) {
    step1TourSelect.addEventListener('change', (e) => {
      appState.tourKey = e.target.value;
      const warning = document.getElementById('tour-unavailable');
      if (warning) {
        warning.remove();
        document.getElementById('step1-error').classList.add('hidden');
      }
      syncTourDuration();
    });
  }

  // Date & Time change listeners
  const step1Date = document.getElementById('step1-date');
  const step1Time = document.getElementById('step1-time');
  const step1Flight = document.getElementById('step1-flight');
  if (step1Date) {
    step1Date.addEventListener('change', (e) => {
      appState.pickupDate = e.target.value;
      document.getElementById('step1-error')?.classList.add('hidden');
      updateAllSummaries();
    });
  }
  if (step1Time) {
    step1Time.addEventListener('change', (e) => {
      appState.pickupTime = e.target.value;
      document.getElementById('step1-error')?.classList.add('hidden');
      updateAllSummaries();
    });
  }
  if (step1Flight) {
    step1Flight.addEventListener('input', (e) => {
      appState.flightNumber = e.target.value.trim();
      updateAllSummaries();
    });
  }
  for(const [id,key] of [['step1-arrival-date','flightArrivalDate'],['step1-arrival-time','flightArrivalTime']]){
    document.getElementById(id)?.addEventListener('change',event=>{
      appState[key]=event.target.value;saveBookingDraft();
    });
  }

  // Driver Notes 500-char counter
  const notesEl = document.getElementById('cust-notes');
  const notesCounter = document.getElementById('notes-char-counter');
  if (notesEl && notesCounter) {
    const syncNotesCount = () => {
      const rem = Math.max(0, 500 - (notesEl.value || '').length);
      notesCounter.textContent = window.PETRANS_I18N ? window.PETRANS_I18N.t('charsLeft', rem) : `${rem} characters left`;
      appState.customer.specialRequests = notesEl.value;
      saveBookingDraft();
    };
    notesEl.addEventListener('input', syncNotesCount);
    notesEl.value = appState.customer.specialRequests || '';
    syncNotesCount();
  }

  document.querySelectorAll('#cust-name, #cust-phone, #cust-email, #cust-phone-cc').forEach(input => {
    input.addEventListener('input', () => {
      const field = input.id === 'cust-phone-cc' ? document.getElementById('cust-phone') : input;
      field?.removeAttribute('aria-invalid');
      const message = document.getElementById(field?.id + '-error');
      if (message) {
        message.textContent = '';
        message.classList.add('hidden');
      }
      document.getElementById('step3-error').classList.add('hidden');
    });
  });
  document.querySelectorAll('.step-indicator, .vehicle-card, #invoice-toggle').forEach(control => {
    control.tabIndex = 0;
    control.setAttribute('role', 'button');
    control.addEventListener('keydown', event => {
      if (event.target === control && ['Enter',' '].includes(event.key)) {
        event.preventDefault();
        control.click();
      }
    });
  });

  // Vehicle Selection Cards in Stage 2
  document.querySelectorAll('.vehicle-card').forEach(card => {
    card.addEventListener('click', () => {
      const veh = card.getAttribute('data-veh');
      const capacityError = getVehicleCapacityError(veh);
      if (capacityError) {
        showVehicleCapacityError(capacityError);
        return;
      }
      document.getElementById('capacity-error').textContent = '';
      appState.vehicleCategory = veh;
      syncVehicleCardSelection();
      checkCapacityWarning();
      updateAllSummaries();
    });
  });

  document.querySelectorAll('input[name="comm-channel"]').forEach(radio => {
    radio.checked = radio.value === appState.customer.commChannel;
    radio.addEventListener('change', () => {
      appState.customer.commChannel = radio.value;
      saveBookingDraft();
    });
  });

  // Hospitality Options in Stage 3
  document.querySelectorAll('.water-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.water-opt-btn').forEach(b => {
        b.classList.remove('active', 'border-gold', 'bg-gold/15', 'text-gold');
        b.classList.add('border-slate-700', 'bg-midnight', 'text-slate-300');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active', 'border-gold', 'bg-gold/15', 'text-gold');
      btn.classList.remove('border-slate-700', 'bg-midnight', 'text-slate-300');
      btn.setAttribute('aria-pressed', 'true');
      appState.hospitality.water = btn.getAttribute('data-water');
      saveBookingDraft();
    });
  });

  // Payment Option Cards
  document.getElementById('card-availability-retry')?.addEventListener('click', refreshCardAvailability);
  document.querySelectorAll('.payment-option-card').forEach(card => {
    card.addEventListener('click', () => {
      const radio = card.querySelector('input[type="radio"]');
      if (!radio || radio.disabled) return;
      document.querySelectorAll('.payment-option-card').forEach(c => {
        c.classList.remove('active', 'border-gold', 'bg-gold/10', 'border-emerald-500/70', 'bg-emerald-500/10', 'shadow-sm', 'shadow-emerald-950/40');
        c.classList.add('border-slate-700', 'bg-midnight');
      });
      const isCash = radio && radio.value === 'PAY_TO_DRIVER_CASH';
      card.classList.add('active', ...(isCash ? ['border-emerald-500/70', 'bg-emerald-500/10', 'shadow-sm', 'shadow-emerald-950/40'] : ['border-gold', 'bg-gold/10']));
      card.classList.remove('border-slate-700', 'bg-midnight');
      if (radio) {
        radio.checked = true;
        appState.paymentMethod = radio.value;
        updateStep3CtaLabel();
        updateAllSummaries();
      }
    });
  });

  // Next and Prev Step Buttons
  const nextBtn = document.getElementById('btn-step-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (appState.currentStep === 3) {
        validateAndSubmitStep3();
      } else {
        goToStep(appState.currentStep + 1);
      }
    });
  }

  const prevBtn = document.getElementById('btn-step-prev');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      goToStep(appState.currentStep - 1);
    });
  }

  // Browser History & Popstate synchronization
  window.addEventListener('popstate', (e) => {
    if (e.state && typeof e.state.stage === 'number') {
      goToStep(e.state.stage, false);
    }
  });
}

// Synchronize vehicle card styling in Stage 2
function syncVehicleCardSelection() {
  document.querySelectorAll('.vehicle-card').forEach(card => {
    const veh = card.getAttribute('data-veh');
    const check = card.querySelector('.veh-check');
    if (veh === appState.vehicleCategory) {
      card.classList.add('active', 'border-gold', 'bg-gold/10');
      card.classList.remove('border-slate-700', 'bg-midnight');
      card.setAttribute('aria-pressed', 'true');
      if (check) {
        check.setAttribute('icon', 'lucide:check-circle');
        check.className = 'text-gold veh-check';
      }
    } else {
      card.classList.remove('active', 'border-gold', 'bg-gold/10');
      card.classList.add('border-slate-700', 'bg-midnight');
      card.setAttribute('aria-pressed', 'false');
      if (check) {
        check.setAttribute('icon', 'lucide:circle');
        check.className = 'text-slate-500 veh-check';
      }
    }
  });

  // Sync inline editor buttons in Stage 5
  const btnE = document.getElementById('inline-btn-eclass');
  const btnV = document.getElementById('inline-btn-vclass');
  const btnVito = document.getElementById('inline-btn-vito');
  [btnE, btnV, btnVito].forEach(b => {
    if (b) {
      b.className = 'p-2 rounded border border-slate-700 bg-surface/80 text-xs font-semibold text-center text-slate-300 min-h-[44px] hover:border-gold/40 transition';
    }
  });
  if (appState.vehicleCategory === 'E_CLASS' && btnE) {
    btnE.className = 'p-2 rounded border border-gold bg-gold text-midnight font-bold text-xs text-center min-h-[44px] shadow-sm';
  } else if (appState.vehicleCategory === 'V_CLASS' && btnV) {
    btnV.className = 'p-2 rounded border border-gold bg-gold text-midnight font-bold text-xs text-center min-h-[44px] shadow-sm';
  } else if (appState.vehicleCategory === 'VITO' && btnVito) {
    btnVito.className = 'p-2 rounded border border-gold bg-gold text-midnight font-bold text-xs text-center min-h-[44px] shadow-sm';
  }
}

function updateStep3CtaLabel() {
  if (appState.currentStep !== 3) return;
  const nextBtn = document.getElementById('btn-step-next');
  const mobNextLabel = document.getElementById('mobile-sticky-btn-label');
  const i18n = window.PETRANS_I18N;
  const isStripe = appState.paymentMethod === 'STRIPE_ONLINE';
  const lbl = isStripe
    ? ((i18n && i18n.t('payOnlineBtn')) || 'Pay Online (Stripe)')
    : ((i18n && i18n.t('confirmBooking')) || 'Confirm Booking');
  if (nextBtn) {
    nextBtn.innerHTML = `<span>${lbl}</span> <iconify-icon icon="${isStripe ? 'lucide:credit-card' : 'lucide:shield-check'}" width="18" height="18"></iconify-icon>`;
  }
  if (mobNextLabel) mobNextLabel.textContent = lbl;
}

// 3-Step Navigation State Machine (+ Step 4 Confirmation)
async function goToStep(step, pushHistory = true) {
  // Submitted bookings are receipts. Start a separate booking with the explicit
  // reset control rather than reopening a paid request as an editable draft.
  if (appState.currentStep === 4 && step !== 4) return;
  if (checkingPayment) {
    document.getElementById('payment-status-notice')?.scrollIntoView({block:'center'});
    return;
  }
  if (step < 1 || step > 4 || (step === 4 && !document.getElementById('conf-ref').textContent.trim())) return;

  const step1Err = document.getElementById('step1-error');
  const step1ErrText = document.getElementById('step1-error-text');
  const showStep1Err = (msg) => {
    if (step1Err && step1ErrText) {
      step1ErrText.textContent = msg;
      step1Err.classList.remove('hidden');
      step1Err.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      alert(msg);
    }
  };
  if (step1Err) step1Err.classList.add('hidden');

  // Validation before leaving Step 1 -> Step 2
  if (step >= 2 && step < 4 && appState.currentStep === 1) {
    if (appState.serviceType === 'HOURLY') return showStep1Err(document.getElementById('hourly-unavailable').textContent);
    if (appState.serviceType === 'TOUR') {
      if (appState.tourKey === 'salzburg-city' &&
          (!Number.isInteger(appState.tourHours) || appState.tourHours < 3 || appState.tourHours > 24)) {
        return showStep1Err(localText('Enter a whole number of hours from 3 to 24 for the Salzburg City Tour.',
          'Bitte geben Sie für die Salzburg Stadttour eine ganze Stundenzahl von 3 bis 24 ein.'));
      }
      if (!Object.hasOwn(TOURS_DB, appState.tourKey)) {
        return showStep1Err(localText('Choose a listed tour or contact PETRANS for a quote.',
          'Bitte wählen Sie eine angebotene Tour oder fragen Sie bei PETRANS nach einem Preis.'));
      }
      const pickup = document.getElementById('step1-pickup').value.trim();
      const loc = appState.pickupLoc;
      if (!pickup || !Number.isFinite(loc?.lat) || !Number.isFinite(loc?.lng) || loc.label !== pickup) {
        return showStep1Err(localText('Choose a pickup suggestion or pin the pickup on the map so we can locate it.',
          'Bitte wählen Sie einen Abholort aus den Vorschlägen oder auf der Karte.'));
      }
      appState.pickupAddress = pickup;
    } else {
      const pickup = document.getElementById('step1-pickup')?.value.trim();
      const dropoff = document.getElementById('step1-dropoff')?.value.trim();
      if (!pickup || pickup.length < 3) {
        showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidPickup') : 'Please enter a valid pickup location.');
        return;
      }
      if (!dropoff || dropoff.length < 3) {
        showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidDropoff') : 'Please enter a valid destination.');
        return;
      }
      appState.pickupAddress = pickup;
      appState.dropoffAddress = dropoff;

      // Free text must not silently resolve to a nearby or partial search hit.
      const locationResolvesTo = (location, address) => {
        if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) return false;
        if (location.label === address || location.shortName === address) return true;
        return location.source === 'preset' && window.PETRANS_LOCATIONS?.matchKnownPlace(address)?.label === location.label;
      };
      const pickupResolved = locationResolvesTo(appState.pickupLoc, pickup);
      if (!pickupResolved) {
        showStep1Err(localText('Choose a pickup suggestion or pin the pickup on the map so we can locate it.', 'Bitte wählen Sie einen Abholort aus den Vorschlägen oder auf der Karte.'));
        return;
      }
      const dropoffResolved = locationResolvesTo(appState.dropoffLoc, dropoff);
      if (!dropoffResolved) {
        showStep1Err(localText('Choose a destination suggestion or pin the destination on the map so we can locate it.', 'Bitte wählen Sie das Ziel aus den Vorschlägen oder auf der Karte.'));
        return;
      }

      if (!appState.routeReady) {
        const controls = ['btn-step-next','mobile-sticky-continue-btn'].map(id => document.getElementById(id));
        if (controls[0].disabled) return;
        controls.forEach(control => { control.disabled = true; });
        try {
          await recalculateCustomRoute();
        } finally {
          controls.forEach(control => { control.disabled = false; });
        }
        if (appState.currentStep !== 1 || appState.serviceType === 'TOUR' ||
            appState.pickupAddress !== pickup || appState.dropoffAddress !== dropoff) return;
      }
      if (!appState.routeReady) {
        const pickupLoc = appState.pickupLoc;
        const dropoffLoc = appState.dropoffLoc;
        const samePoint = Number.isFinite(pickupLoc?.lat) && Number.isFinite(pickupLoc?.lng) &&
          Number.isFinite(dropoffLoc?.lat) && Number.isFinite(dropoffLoc?.lng) &&
          Math.abs(pickupLoc.lat - dropoffLoc.lat) < 0.0005 &&
          Math.abs(pickupLoc.lng - dropoffLoc.lng) < 0.0005;
        showStep1Err(samePoint
          ? localText('Pickup and destination are the same place. Choose a different destination.', 'Abholort und Zielort sind identisch. Bitte wählen Sie ein anderes Ziel.')
          : localText('We could not calculate a reliable route for these locations. Choose another suggestion or pin both locations again.', 'Keine verlässliche Route gefunden. Bitte wählen Sie zwei unterschiedliche Orte.'));
        return;
      }

    }

    const date = document.getElementById('step1-date')?.value;
    if (!date) {
      showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errSelectDate') : 'Please select a pickup date.');
      return;
    }
    const today = viennaNow().split('T')[0];
    if (date < today) {
      showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errPastDate') : 'Pickup date cannot be in the past.');
      return;
    }
    appState.pickupDate = date;
    appState.pickupTime = document.getElementById('step1-time')?.value;
    if (!appState.pickupTime) return showStep1Err(localText('Select a pickup time.', 'Bitte wählen Sie eine Abholzeit.'));
    appState.flightNumber = document.getElementById('step1-flight')?.value.trim() || '';
    appState.flightArrivalDate = document.getElementById('step1-arrival-date')?.value || '';
    appState.flightArrivalTime = document.getElementById('step1-arrival-time')?.value || '';
    const pickupAt = date + 'T' + appState.pickupTime;
    const pickupAtUtc = ViennaTime.toUtc(pickupAt + ':00');
    const clockChangeMessage = localText(
      'Choose a different time. This hour is skipped or repeated when the clocks change in Salzburg.',
      'Bitte wählen Sie eine andere Uhrzeit. Diese Stunde entfällt oder wiederholt sich bei der Zeitumstellung in Salzburg.'
    );
    if (!pickupAtUtc) return showStep1Err(clockChangeMessage);
    if (Date.parse(pickupAtUtc) <= Date.now()) {
      return showStep1Err(localText('Choose a future pickup time in Salzburg.', 'Bitte wählen Sie eine zukünftige Abholzeit in Salzburg.'));
    }
    if (isAirportPickup(appState.pickupAddress) &&
      !/^(?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(appState.flightNumber.toUpperCase().replace(/[\s-]/g,''))) {
      return showStep1Err(localText('Enter a valid flight number, such as OS 915.', 'Bitte geben Sie eine gültige Flugnummer ein, z. B. OS 915.'));
    }
    if(Boolean(appState.flightArrivalDate)!==Boolean(appState.flightArrivalTime) ||
      (appState.flightArrivalDate && !ViennaTime.toUtc(appState.flightArrivalDate+'T'+appState.flightArrivalTime+':00'))){
      return showStep1Err(localText('Enter both a valid flight arrival date and time, or leave both empty.',
        'Geben Sie ein gültiges Ankunftsdatum und eine Uhrzeit ein oder lassen Sie beide Felder leer.'));
    }
    if (appState.serviceType === 'RETURN') {
      appState.returnDate = document.getElementById('step1-return-date')?.value || '';
      appState.returnTime = document.getElementById('step1-return-time')?.value;
      const returnAtUtc = ViennaTime.toUtc(appState.returnDate + 'T' + appState.returnTime + ':00');
      if (appState.returnDate && appState.returnTime && !returnAtUtc) return showStep1Err(clockChangeMessage);
      if (!returnAtUtc || returnAtUtc <= pickupAtUtc) {
        return showStep1Err(localText('Select a return after pickup.', 'Die Rückfahrt muss nach der Abholung liegen.'));
      }
    }
  }

  // Validation before leaving Step 2 -> Step 3
  if (step === 3) {
    updateHospitalityVisibility();
    if (appState.currentStep <= 2) {
      const message = getVehicleCapacityError(appState.vehicleCategory);
      if (message) {
        if (appState.currentStep === 1) showStep1Err(message);
        else showVehicleCapacityError(message);
        return;
      }
      if (!appState.currentQuote) {
        const priceError = localText('The price is unavailable. Go back and check your trip details.',
          'Der Preis ist nicht verfügbar. Gehen Sie zurück und prüfen Sie Ihre Fahrtdaten.');
        if (appState.currentStep === 1) showStep1Err(priceError);
        else showVehicleCapacityError(priceError);
        return;
      }
    }
  }

  const previousStep = appState.currentStep;

  for (let i = 1; i <= 4; i++) {
    const pane = document.getElementById(`step-pane-${i}`);
    if (pane) {
      pane.hidden=i!==step;
      if (i === step) {
        pane.classList.remove('hidden', 'step-slide-forward', 'step-slide-backward');
        void pane.offsetWidth;
        if (step > previousStep) pane.classList.add('step-slide-forward');
        else if (step < previousStep) pane.classList.add('step-slide-backward');
      } else {
        pane.classList.add('hidden');
        pane.classList.remove('step-slide-forward', 'step-slide-backward');
      }
    }
  }

  const displayStep = Math.min(step, 3);
  document.querySelectorAll('.step-indicator').forEach(ind => {
    ind.setAttribute('aria-disabled', String(step === 4));
    ind.tabIndex = step === 4 ? -1 : 0;
    const s = parseInt(ind.getAttribute('data-step'), 10);
    if (step !== 4 && s === step) ind.setAttribute('aria-current', 'step');
    else ind.removeAttribute('aria-current');
    const bubble = ind.querySelector('.step-bubble');
    const label = ind.querySelector('span');
    if (s < step) {
      bubble.className = 'step-bubble w-8 h-8 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-xs shadow-lg';
      bubble.innerHTML = '<iconify-icon icon="lucide:check" width="14" height="14"></iconify-icon>';
      if (label) label.className = 'text-xs font-semibold text-emerald-400';
    } else if (s === displayStep) {
      bubble.className = 'step-bubble w-8 h-8 rounded-full bg-gold text-midnight font-bold flex items-center justify-center text-xs shadow-lg';
      bubble.innerHTML = s;
      if (label) label.className = 'text-xs font-bold text-gold';
    } else {
      bubble.className = 'step-bubble w-8 h-8 rounded-full bg-elevated text-slate-400 font-bold flex items-center justify-center text-xs border border-slate-700';
      bubble.innerHTML = s;
      if (label) label.className = 'text-xs font-medium text-slate-400';
    }
  });

  const progressBar = document.getElementById('step-progress-bar');
  if (progressBar) progressBar.style.width = `${((displayStep - 1) / 2) * 100}%`;

  const stepNames = (window.PETRANS_I18N && window.PETRANS_I18N.t('stepNames')) || { 1: 'Your Trip', 2: 'Choose Vehicle', 3: 'Details & Review', 4: 'Confirmation' };
  const mobStepNum = document.getElementById('mobile-step-num');
  const mobStepName = document.getElementById('mobile-step-name');
  const mobStepInd = document.getElementById('mobile-step-indicator');
  const mobStickyProgress = document.getElementById('mobile-sticky-progress-bar');
  if (mobStepNum) mobStepNum.textContent = displayStep;
  if (mobStepName) mobStepName.textContent = stepNames[step] || '';
  if (mobStepInd) mobStepInd.textContent = step === 4 ? (window.PETRANS_I18N ? window.PETRANS_I18N.t('confirmed') : 'Confirmed') : (window.PETRANS_I18N ? window.PETRANS_I18N.t('stepOf3', displayStep) : `Step ${displayStep} of 3`);
  if (mobStickyProgress) mobStickyProgress.style.width = `${((displayStep - 1) / 2) * 100}%`;

  const prevBtn = document.getElementById('btn-step-prev');
  if (prevBtn) {
    if (step > 1 && step < 4) prevBtn.classList.remove('invisible');
    else prevBtn.classList.add('invisible');
  }

  const nextBtn = document.getElementById('btn-step-next');
  const mobNextLabel = document.getElementById('mobile-sticky-btn-label');
  const navFooter = document.getElementById('stepper-nav-footer');
  const mobStickyBar = document.getElementById('mobile-sticky-summary');

  const confirmLbl = appState.paymentMethod === 'STRIPE_ONLINE'
    ? ((window.PETRANS_I18N && window.PETRANS_I18N.t('payOnlineBtn')) || 'Pay Online (Stripe)')
    : ((window.PETRANS_I18N && window.PETRANS_I18N.t('confirmBooking')) || 'Confirm Booking');
  const continueLbl = (window.PETRANS_I18N && window.PETRANS_I18N.t('continueBtn')) || 'Continue';
  if (nextBtn) {
    if (step === 3) {
      const iconName = appState.paymentMethod === 'STRIPE_ONLINE' ? 'lucide:credit-card' : 'lucide:shield-check';
      nextBtn.innerHTML = `<span>${confirmLbl}</span> <iconify-icon icon="${iconName}" width="18" height="18"></iconify-icon>`;
      if (mobNextLabel) mobNextLabel.textContent = confirmLbl;
    } else {
      nextBtn.innerHTML = `<span>${continueLbl}</span> <iconify-icon icon="lucide:arrow-right" width="18" height="18"></iconify-icon>`;
      if (mobNextLabel) mobNextLabel.textContent = continueLbl;
    }
  }

  if (navFooter) {
    if (step === 4) navFooter.classList.add('hidden');
    else navFooter.classList.remove('hidden');
  }
  if (mobStickyBar) {
    if (step === 4) mobStickyBar.classList.add('hidden');
    else mobStickyBar.classList.remove('hidden');
  }

  if (pushHistory) {
    window.history.pushState({ ...window.history.state, stage: step }, '', '#step-' + step);
  }
  appState.currentStep = step;
  saveBookingDraft();
  updateAllSummaries();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (step === 3) void refreshCardAvailability();
}

function validateAndSubmitStep3() {
  if (appState.paymentMethod === 'STRIPE_ONLINE' &&
      document.querySelector('input[value="STRIPE_ONLINE"]')?.disabled) return;
  const errBox = document.getElementById('step3-error');
  const errText = document.getElementById('step3-error-text');
  const showErr = (msg) => {
    if (errBox && errText) {
      errText.textContent = msg;
      errBox.classList.remove('hidden');
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      alert(msg);
    }
  };
  const showFieldError = (id, message) => {
    const field = document.getElementById(id);
    const error = document.getElementById(id + '-error');
    if (!field || !error) return showErr(message);
    field.setAttribute('aria-invalid', 'true');
    error.textContent = message;
    error.classList.remove('hidden');
    field.scrollIntoView({block: 'center'});
    field.focus({preventScroll: true});
  };
  if (errBox) errBox.classList.add('hidden');

  const name = document.getElementById('cust-name')?.value.trim();
  const email = document.getElementById('cust-email')?.value.trim();
  const cc = document.getElementById('cust-phone-cc')?.value || '';
  const phoneRaw = document.getElementById('cust-phone')?.value.trim() || '';
  const fullPhone = phoneRaw.startsWith('+') ? phoneRaw : `${cc} ${phoneRaw}`.trim();
  const digits = fullPhone.replace(/\D/g, '');

  if (!name || name.length < 2 || name.length > 120) {
    showFieldError('cust-name', window.PETRANS_I18N ? window.PETRANS_I18N.t('errNameLen') : 'Please enter your full name (at least 2 characters).');
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || email.length > 254 || !emailRegex.test(email)) {
    showFieldError('cust-email', window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidEmail') : 'Please enter a valid email address.');
    return;
  }
  if (fullPhone.length > 32 || digits.length < 7 || digits.length > 15 || !/^\+?[\d\s().-]+$/.test(fullPhone)) {
    showFieldError('cust-phone', window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidPhone') : 'Please enter a valid mobile number (at least 7 digits).');
    return;
  }

  appState.customer.fullName = name;
  appState.customer.email = email;
  appState.customer.phoneNumber = fullPhone;
  const commRadio = document.querySelector('input[name="comm-channel"]:checked');
  if (commRadio) appState.customer.commChannel = commRadio.value;
  appState.customer.specialRequests = document.getElementById('cust-notes')?.value || '';
  const invoice = appState.customer.isCompanyInvoice;
  appState.customer.companyName = invoice ? document.getElementById('cust-company').value.trim() : '';
  appState.customer.taxNumber = invoice ? document.getElementById('cust-tax').value.trim() : '';
  appState.customer.billingStreet = invoice ? document.getElementById('cust-street').value.trim() : '';
  if (invoice && (!appState.customer.companyName || !appState.customer.billingStreet)) {
    return showErr(localText('Enter the company name and billing address, or close the business invoice section.',
      'Bitte geben Sie Firmennamen und Rechnungsadresse ein oder schließen Sie den Bereich für Firmenrechnungen.'));
  }

  saveBookingDraft();
  submitBooking();
}

// Capacity Safeguard & Auto-Upgrade Logic
function updateHospitalityVisibility() {
  const waterBlock = document.getElementById('water-preference-block');
  if (waterBlock) {
    if (appState.serviceType === 'TOUR') {
      waterBlock.classList.remove('hidden');
    } else {
      waterBlock.classList.add('hidden');
    }
  }
}

function checkCapacityWarning() {
  document.getElementById('capacity-error').textContent = '';
  const eclassWarn = document.getElementById('eclass-warning-banner');
  const fleetMaxWarn = document.getElementById('fleet-max-warning');

  if (appState.vehicleCategory === 'E_CLASS') {
    if (appState.passengerCount > 3 || appState.largeLuggageCount > 2 || appState.cabinBagsCount > 2) {
      if (eclassWarn) eclassWarn.classList.remove('hidden');
    } else {
      if (eclassWarn) eclassWarn.classList.add('hidden');
    }
  } else {
    if (eclassWarn) eclassWarn.classList.add('hidden');
  }

  const maxForCurrent = appState.vehicleCategory === 'V_CLASS' ? 6 : appState.vehicleCategory === 'SPRINTER' ? 12 : 8;
  if (appState.passengerCount > maxForCurrent || appState.largeLuggageCount > maxForCurrent) {
    if (fleetMaxWarn) fleetMaxWarn.classList.remove('hidden');
  } else {
    if (fleetMaxWarn) fleetMaxWarn.classList.add('hidden');
  }
}

function upgradeToVClass() {
  appState.vehicleCategory = 'V_CLASS';
  syncVehicleCardSelection();
  checkCapacityWarning();
  updateAllSummaries();
}

// In-Line Editing UX in Stage 5
function toggleInlineEdit(section) {
  const editor = document.getElementById(`inline-edit-${section}`);
  if (!editor) return;

  const isHidden = editor.classList.contains('hidden');
  ['route', 'vehicle', 'extras', 'contact'].forEach(s => {
    const el = document.getElementById(`inline-edit-${s}`);
    if (el) el.classList.add('hidden');
  });

  if (isHidden) {
    editor.classList.remove('hidden');
    if (section === 'route') {
      const p = document.getElementById('inline-pickup');
      const d = document.getElementById('inline-dropoff');
      const dt = document.getElementById('inline-date');
      const t = document.getElementById('inline-time');
      if (p) p.value = appState.pickupAddress;
      if (d) d.value = appState.dropoffAddress;
      if (dt) dt.value = appState.pickupDate;
      if (t) t.value = appState.pickupTime;
    } else if (section === 'vehicle') {
      const paxEl = document.getElementById('inline-pax-count');
      const lugEl = document.getElementById('inline-luggage-count');
      if (paxEl) paxEl.textContent = appState.passengerCount;
      if (lugEl) lugEl.textContent = appState.largeLuggageCount;
      syncVehicleCardSelection();
    } else if (section === 'extras') {
      const baby = document.getElementById('inline-addon-baby');
      const child = document.getElementById('inline-addon-child');
      if (baby) baby.textContent = appState.childSeats.baby;
      if (child) child.textContent = appState.childSeats.child;
    } else if (section === 'contact') {
      const n = document.getElementById('inline-cust-name');
      const em = document.getElementById('inline-cust-email');
      const ph = document.getElementById('inline-cust-phone');
      if (n) n.value = appState.customer.fullName;
      if (em) em.value = appState.customer.email;
      if (ph) ph.value = appState.customer.phoneNumber;
    }
  }
}

function applyInlineRoute() {
  const p = document.getElementById('inline-pickup')?.value.trim();
  const d = document.getElementById('inline-dropoff')?.value.trim();
  const dt = document.getElementById('inline-date')?.value;
  const t = document.getElementById('inline-time')?.value;

  if (p) {
    appState.pickupAddress = p;
    const step1P = document.getElementById('step1-pickup');
    if (step1P) step1P.value = p;
  }
  if (d) {
    appState.dropoffAddress = d;
    const step1D = document.getElementById('step1-dropoff');
    if (step1D) step1D.value = d;
    const route = ROUTES_DB[d.toLowerCase()];
    if (route) {
      appState.distanceKm = route.distance;
      appState.durationText = route.duration;
    }
  }
  if (dt) {
    appState.pickupDate = dt;
    const step1Dt = document.getElementById('step1-date');
    if (step1Dt) step1Dt.value = dt;
  }
  if (t) {
    appState.pickupTime = t;
    const step1T = document.getElementById('step1-time');
    if (step1T) step1T.value = t;
  }

  updateStep5Summary();
}

function setInlineVehicle(cat) {
  if (!VEHICLE_META[cat]) return;
  const capacityError = getVehicleCapacityError(cat);
  if (capacityError) {
    showVehicleCapacityError(capacityError);
    return;
  }
  appState.vehicleCategory = cat;
  syncVehicleCardSelection();
  checkCapacityWarning();
  updateStep5Summary();
}

function applyInlineContact() {
  const n = document.getElementById('inline-cust-name')?.value.trim();
  const em = document.getElementById('inline-cust-email')?.value.trim();
  const ph = document.getElementById('inline-cust-phone')?.value.trim();

  if (n) {
    appState.customer.fullName = n;
    const step4N = document.getElementById('cust-name');
    if (step4N) step4N.value = n;
  }
  if (em) {
    appState.customer.email = em;
    const step4Em = document.getElementById('cust-email');
    if (step4Em) step4Em.value = em;
  }
  if (ph) {
    appState.customer.phoneNumber = ph;
    const step4Ph = document.getElementById('cust-phone');
    if (step4Ph) step4Ph.value = ph;
  }

  updateStep5Summary();
}

// Update Stage 5 Summary Screen
function formatFixedDateTime(dateStr, timeStr) {
  const selectLbl = (window.PETRANS_I18N && window.PETRANS_I18N.t('selectDate')) || 'Select Date';
  if (!dateStr) return `${selectLbl}, ${timeStr || '10:00'}`;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return `${dateStr}, ${timeStr || '10:00'}`;
  const months = (window.PETRANS_I18N && window.PETRANS_I18N.t('months')) || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  return `${parts[2]} ${months[mIdx]} ${parts[0]}, ${timeStr || '10:00'}`;
}

function updateConfirmationNotificationState(notification, reference, status) {
  const dispatched = notification?.dispatched === true;
  const warning = document.getElementById('conf-notification-warning');
  const warningText = document.getElementById('conf-notification-warning-text');
  const dispatchSla = document.getElementById('conf-dispatch-sla');
  const badge = document.getElementById('conf-notification-badge');
  const heading = document.getElementById('conf-notification-heading');
  const isGerman = window.PETRANS_I18N?.getLang() === 'de';
  if (warning) {
    warning.hidden = dispatched;
    warning.classList.toggle('hidden', dispatched);
  }
  if (warningText) warningText.textContent = dispatched ? '' : localText(
    `Your booking is ${status==='CONFIRMED'?'confirmed':'saved'}, but operator email has not been accepted yet. Do not book again. Call PETRANS at +43 660 1640064 with reference ${reference}.`,
    `Ihre Buchung ist ${status==='CONFIRMED'?'bestätigt':'gespeichert'}, aber die Fahrer-E-Mail wurde noch nicht angenommen. Bitte buchen Sie nicht erneut. Rufen Sie PETRANS unter +43 660 1640064 mit der Referenz ${reference} an.`);
  if (dispatchSla) {
    dispatchSla.hidden = !dispatched;
    dispatchSla.classList.toggle('hidden', !dispatched);
  }
  if (badge) badge.textContent = status==='CONFIRMED'
    ? localText('Booking Confirmed','Buchung bestätigt')
    : localText('Booking Saved','Buchung gespeichert');
  if (heading) heading.textContent = status==='CONFIRMED'
    ? (isGerman?'Ihre Fahrt ist bestätigt':'Your journey is confirmed')
    : (isGerman?'Schließen Sie Ihre Zahlung ab':'Complete your payment');
  return dispatched;
}

const CONTACT_FIELDS=['cust-name','cust-email','cust-phone','cust-phone-cc','cust-company','cust-tax','cust-street','cust-notes'];
function captureContactDraft(){
  const values=Object.fromEntries(CONTACT_FIELDS.map(id=>[id,document.getElementById(id).value]));
  try{sessionStorage.setItem('petrans-contact-draft',JSON.stringify(values));}catch{}
}
function setupContactDraft() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem('petrans-contact-draft')); } catch {}
  for (const id of CONTACT_FIELDS) {
    const field = document.getElementById(id);
    if (typeof saved?.[id] === 'string') field.value = saved[id];
    field.addEventListener('input', captureContactDraft);
  }
  if (saved) document.getElementById('cust-notes').dispatchEvent(new Event('input'));
}

function saveBookingDraft() {
  try {
    if (appState.currentStep === 4) {
      sessionStorage.removeItem('petrans-contact-draft');
      sessionStorage.removeItem('petrans_booking_state');
      localStorage.removeItem('petrans-booking-draft');
      return;
    }
    // Rebuild routes and prices on load. Keep flight and contact details in the current tab.
    const {routeGeom,currentQuote,customer,flightNumber,...trip} = appState;
    trip.customer = { commChannel: customer.commChannel, isCompanyInvoice: customer.isCompanyInvoice };
    try { sessionStorage.setItem('petrans_booking_state', JSON.stringify({...trip, flightNumber})); } catch {}
    localStorage.setItem('petrans-booking-draft', JSON.stringify(trip));
  } catch (e) {}
}

function restoreBookingDraft() {
  let tabDraft;
  try {
    const value = JSON.parse(sessionStorage.getItem('petrans_booking_state'));
    // The homepage also uses this key. A booking draft always has both location slots.
    if (value && Object.hasOwn(value, 'pickupLoc') && Object.hasOwn(value, 'dropoffLoc')) tabDraft = value;
  } catch {}
  try {
    const saved = tabDraft || JSON.parse(localStorage.getItem('petrans-booking-draft'));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return false;
    const customer = {...appState.customer, commChannel:saved.customer?.commChannel || 'WHATSAPP_EMAIL',
      isCompanyInvoice: saved.customer?.isCompanyInvoice === true};
    Object.assign(appState, saved, { customer, currentStep: 1, routeReady:false, routeGeom:null, distanceKm:0, durationText:'', currentQuote:null,
      flightNumber: tabDraft?.flightNumber || '',
      savedCityHours: saved.tourKey === 'salzburg-city' ? saved.tourHours : null });
    const pIn = document.getElementById('step1-pickup');
    const dIn = document.getElementById('step1-dropoff');
    const dtIn = document.getElementById('step1-date');
    const tmIn = document.getElementById('step1-time');
    if (pIn && appState.pickupAddress) pIn.value = appState.pickupAddress;
    if (dIn && appState.dropoffAddress) dIn.value = appState.dropoffAddress;
    if (dtIn && appState.pickupDate) dtIn.value = appState.pickupDate;
    if (tmIn && appState.pickupTime) tmIn.value = appState.pickupTime;
    if(document.getElementById('step1-arrival-date'))document.getElementById('step1-arrival-date').value=appState.flightArrivalDate||'';
    if(document.getElementById('step1-arrival-time'))document.getElementById('step1-arrival-time').value=appState.flightArrivalTime||'';
    const paxEl = document.getElementById('step2-pax-count');
    const lugEl = document.getElementById('step2-luggage-count');
    const cabEl = document.getElementById('step2-cabin-count');
    if (paxEl) paxEl.textContent = appState.passengerCount;
    if (lugEl) lugEl.textContent = appState.largeLuggageCount;
    if (cabEl) cabEl.textContent = appState.cabinBagsCount;
    syncVehicleCardSelection();
    return true;
  } catch (e) { return false; }
}

function setupCustomLocationFields() {
  const locations = window.PETRANS_LOCATIONS;
  const pIn = document.getElementById('step1-pickup');
  const pList = document.getElementById('pickup-suggestions');
  const dIn = document.getElementById('step1-dropoff');
  const dList = document.getElementById('dropoff-suggestions');

  const invalidateEditedLocation = (input, stateKey) => {
    input?.addEventListener('input', () => {
      document.getElementById(stateKey === 'pickupLoc' ? 'pickup-pin-note' : 'dropoff-pin-note')?.classList.add('hidden');
      const location = appState[stateKey];
      if (!location || input.value.trim() !== location.label) {
        document.getElementById('step1-error').classList.add('hidden');
        appState[stateKey] = null;
        routeVersion++;
        routing = false;
        document.getElementById('step1-route-map').classList.add('hidden');
        appState.routeApprox = false;
        appState.routeReady = false;
        appState.routeGeom = null;
        updateAllSummaries();
      }
    });
  };

  invalidateEditedLocation(pIn, 'pickupLoc');
  invalidateEditedLocation(dIn, 'dropoffLoc');

  if (locations && pIn && pList) {
    locations.attachLocationAutocomplete(pIn, pList, (loc) => {
      document.getElementById('pickup-pin-note')?.classList.add('hidden');
      appState.pickupAddress = loc.label;
      appState.pickupLoc = loc;
      appState.pickupChosen = true;
      appState.routeReady = false;
      recalculateCustomRoute();
    });
  }
  if (locations && dIn && dList) {
    locations.attachLocationAutocomplete(dIn, dList, (loc) => {
      document.getElementById('dropoff-pin-note')?.classList.add('hidden');
      appState.dropoffAddress = loc.label;
      appState.dropoffLoc = loc;
      appState.routeReady = false;
      recalculateCustomRoute();
    });
  }
}

let routeVersion = 0;
let routing = false;
// Reuse only a recent successful route for the exact ordered coordinate pair.
// Trip options affect the fare, not the road distance. Never cache failures.
let lastVerifiedRoute = null;
async function recalculateCustomRoute() {
  const version = ++routeVersion;
  document.getElementById('step1-error').classList.add('hidden');
  routing = false;
  appState.routeApprox = false;
  appState.routeGeom = null;
  document.getElementById('step1-route-map').classList.add('hidden');
  if (appState.serviceType === 'TOUR') {
    appState.routeReady = true;
    updateAllSummaries();
    return;
  }
  appState.routeReady = false;
  routing = !!window.PETRANS_LOCATIONS && appState.pickupLoc?.lat != null && appState.dropoffLoc?.lat != null;
  updateAllSummaries();
  if (routing) {
    const routeKey = JSON.stringify([appState.pickupLoc.lat, appState.pickupLoc.lng, appState.dropoffLoc.lat, appState.dropoffLoc.lng]);
    const cachedRoute = lastVerifiedRoute?.key === routeKey && Date.now() - lastVerifiedRoute.at < 300000;
    const routed = cachedRoute
      ? lastVerifiedRoute.route
      : await window.PETRANS_LOCATIONS.routeBetween(appState.pickupLoc, appState.dropoffLoc);
    if (version !== routeVersion || !appState.pickupLoc || !appState.dropoffLoc) return;
    routing = false;
    appState.routeApprox = Boolean(routed?.approx);
    if (routed && !routed.approx) {
      if (!cachedRoute) lastVerifiedRoute = { key: routeKey, at: Date.now(), route: routed };
      appState.distanceKm = routed.distanceKm;
      appState.durationText = routed.durationText;
      appState.routeGeom = routed.geometry;
      appState.routeReady = true;
      const mapEl = document.getElementById('step1-route-map');
      window.PETRANS_LOCATIONS.renderRoutePreviewMap(mapEl, appState.pickupLoc, appState.dropoffLoc, routed.geometry);
    }
  }
  updateAllSummaries();
}

window.openPickupMapPin = function() {
  if (!window.PETRANS_LOCATIONS) return;
  window.PETRANS_LOCATIONS.openLocationMapModal({
    title: window.PETRANS_I18N ? window.PETRANS_I18N.t('pinPickupTitle') : 'Pin Pickup Location',
    initialLoc: appState.pickupLoc,
    pickupLoc: appState.pickupLoc,
    dropoffLoc: appState.serviceType === 'TOUR' ? null : appState.dropoffLoc,
    routeGeom: appState.routeGeom,
    onConfirm: (loc) => {
      const note = document.getElementById('pickup-pin-note');
      if (note) {
        note.textContent = loc.reverseLookupUnavailable ? window.PETRANS_I18N?.t('pinReverseUnavailable') : '';
        note.classList.toggle('hidden', !loc.reverseLookupUnavailable);
      }
      appState.pickupLoc = loc;
      appState.pickupChosen = true;
      appState.pickupAddress = loc.label;
      const pIn = document.getElementById('step1-pickup');
      if (pIn) pIn.value = loc.label;
      recalculateCustomRoute();
    }
  });
};

window.openDropoffMapPin = function() {
  if (!window.PETRANS_LOCATIONS) return;
  window.PETRANS_LOCATIONS.openLocationMapModal({
    title: window.PETRANS_I18N ? window.PETRANS_I18N.t('pinDropoffTitle') : 'Pin Destination Location',
    initialLoc: appState.dropoffLoc,
    pickupLoc: appState.pickupLoc,
    dropoffLoc: appState.dropoffLoc,
    routeGeom: appState.routeGeom,
    onConfirm: (loc) => {
      const note = document.getElementById('dropoff-pin-note');
      if (note) {
        note.textContent = loc.reverseLookupUnavailable ? window.PETRANS_I18N?.t('pinReverseUnavailable') : '';
        note.classList.toggle('hidden', !loc.reverseLookupUnavailable);
      }
      appState.dropoffLoc = loc;
      appState.dropoffAddress = loc.label;
      const dIn = document.getElementById('step1-dropoff');
      if (dIn) dIn.value = loc.label;
      recalculateCustomRoute();
    }
  });
};

window.swapLocations = function() {
  const tmpAddr = appState.pickupAddress;
  const tmpLoc = appState.pickupLoc;
  appState.pickupAddress = appState.dropoffAddress;
  appState.pickupLoc = appState.dropoffLoc;
  appState.pickupChosen = true;
  appState.dropoffAddress = tmpAddr;
  appState.dropoffLoc = tmpLoc;
  const pIn = document.getElementById('step1-pickup');
  const dIn = document.getElementById('step1-dropoff');
  if (pIn) pIn.value = appState.pickupAddress;
  if (dIn) dIn.value = appState.dropoffAddress;
  recalculateCustomRoute();
};

window.toggleMobileSummaryDrawer = function() {
  const drawer = document.getElementById('mobile-summary-drawer');
  if (drawer) drawer.classList.toggle('hidden');
};

function tourLabel(key, hours) {
  if (key === 'salzburg-city') return localText('Salzburg City Tour · ' + hours + ' h', 'Salzburg Stadttour · ' + hours + ' Std.');
  const option = Array.from(document.getElementById('step1-tour-select').options).find(o => o.value === key);
  return option?.text.split(' — ')[0] || localText('Private day tour', 'Private Tagestour');
}

function buildBreakdownHtml(quote) {
  const t = window.PETRANS_I18N ? window.PETRANS_I18N.t : null;
  const lines = [];
  const baseLabel = appState.serviceType === 'TOUR'
    ? tourLabel(appState.tourKey, appState.tourHours)
    : (t ? t('baseDistance', appState.distanceKm) : `Base Distance (${appState.distanceKm} km)`);
  lines.push(`<div class="flex justify-between"><span>${baseLabel}</span><span class="font-mono text-snow">${formatEuro(quote.baseFare)}</span></div>`);
  if (appState.serviceType !== 'TOUR' && appState.intermediateStops > 0) {
    lines.push(`<div class="flex justify-between"><span>${t ? t('stopsLabel', appState.intermediateStops) : `Intermediate Stops (${appState.intermediateStops})`}</span><span class="font-mono text-snow">${formatEuro(quote.stopsFee)}</span></div>`);
  }
  if (appState.serviceType === 'RETURN') {
    const label = localText('Return distance fare', 'Rückfahrt ohne zusätzliche Stopps');
    lines.push('<div class="flex justify-between"><span>' + label + '</span><span>' + formatEuro(quote.baseFare) + '</span></div>');
  }
  const seatCount = (appState.childSeats.baby || 0) + (appState.childSeats.child || 0) + (appState.childSeats.booster || 0);
  if (seatCount > 0) {
    lines.push(`<div class="flex justify-between text-emerald-400"><span>${t ? t('seatsLabel', seatCount) : `Child / Booster Seats (${seatCount})`}</span><span class="font-semibold">${t ? t('freeWord') : 'Free'}</span></div>`);
  }
  if (appState.skiEquipment > 0) {
    lines.push(`<div class="flex justify-between text-emerald-400"><span>${t ? t('skiLabel', appState.skiEquipment) : `Ski / Snowboard Gear (${appState.skiEquipment})`}</span><span class="font-semibold">${t ? t('freeWord') : 'Free'}</span></div>`);
  }
  lines.push(`<div class="flex justify-between text-emerald-400"><span>${t ? t('vatIncluded') : 'Tolls, Vignette &amp; 20% VAT'}</span><span>${t ? t('includedWord') : 'Included'}</span></div>`);
  if (quote.discountAmount > 0) {
    const discLabel = appState.serviceType === 'RETURN' && appState.paymentMethod === 'PAY_TO_DRIVER_CASH'
      ? localText('5% off the round trip, then 5% off the cash total', '5 % auf Hin- und Rückfahrt, dann 5 % auf die Barzahlung')
      : appState.paymentMethod === 'PAY_TO_DRIVER_CASH'
      ? (t ? t('cashDiscLabel') : 'Cash Payment Discount (5%)')
      : (t ? t('returnDiscLabel') : 'Return Discount (5%)');
    lines.push(`<div class="flex justify-between text-emerald-400 font-semibold"><span>${discLabel}</span><span class="font-mono">-${formatEuro(quote.discountAmount)}</span></div>`);
  }
  return lines.join('');
}

function updateAllSummaries() {
  const validTour = Object.hasOwn(TOURS_DB, appState.tourKey) && (appState.tourKey !== 'salzburg-city' ||
    (Number.isInteger(appState.tourHours) && appState.tourHours >= 3 && appState.tourHours <= 24));
  const validTransfer = ['ONE_WAY','RETURN'].includes(appState.serviceType) && appState.routeReady;
  const canPriceTrip = appState.serviceType === 'TOUR' ? validTour : validTransfer;
  const selectedCapacityError = getVehicleCapacityError(appState.vehicleCategory);
  const quote = appState.currentStep === 4 && appState.confirmedQuote ? appState.confirmedQuote
    : canPriceTrip && !selectedCapacityError ? calculateClientPrice(
    appState.serviceType,
    appState.distanceKm,
    appState.intermediateStops,
    appState.vehicleCategory,
    appState.tourKey,
    appState.tourHours,
    appState.paymentMethod
  ) : null;
  appState.currentQuote = quote;

  const t = window.PETRANS_I18N ? window.PETRANS_I18N.t : null;
  const isDe = !!(window.PETRANS_I18N && window.PETRANS_I18N.getLang() === 'de');
  const deMeta = isDe ? window.PETRANS_I18N.FLEET_DE[appState.vehicleCategory] : null;
  const meta = VEHICLE_META[appState.vehicleCategory] || VEHICLE_META['V_CLASS'];
  const routeDisplay = appState.serviceType === 'TOUR'
    ? [appState.pickupAddress, tourLabel(appState.tourKey, appState.tourHours)].filter(Boolean).join(' → ')
    : `${appState.pickupAddress} → ${appState.dropoffAddress}`;
  const dateDisplay = formatFixedDateTime(appState.pickupDate, appState.pickupTime) +
    (appState.serviceType === 'RETURN' ? localText(' · Return ', ' · Rückfahrt ') +
      formatFixedDateTime(appState.returnDate, appState.returnTime) : '');
  const passengerLabel = appState.passengerCount === 1
    ? localText('Passenger', 'Fahrgast')
    : (t ? t('paxWord') : 'Passengers');
  const paxDisplay = `${appState.passengerCount} ${passengerLabel} • ${appState.largeLuggageCount} ${t ? t('largeWord') : 'Large'} • ${appState.cabinBagsCount} ${t ? t('cabinWord') : 'Cabin'}`;
  const breakdownHtml = quote ? buildBreakdownHtml(quote) : '';
  const totalStr = quote ? formatEuro(quote.grossTotal) : '—';

  // Step 1 Mini-Estimate
  const estLine = document.getElementById('step1-estimate-line');
  const estPrice = document.getElementById('step1-estimate-price');
  if (estLine) {
    const prefix = appState.routeApprox ? (t ? t('approxPrefix') : 'approx. ') : '';
    const aboutW = t ? t('aboutWord') : 'about';
    estLine.setAttribute('role', 'status');
    estLine.textContent = routing ? localText('Calculating route…', 'Strecke wird berechnet …')
      : appState.routeApprox ? localText('Routing unavailable. Retry or choose another route.', 'Route nicht verfügbar. Bitte erneut versuchen oder eine andere Strecke wählen.')
      : canPriceTrip && selectedCapacityError ? selectedCapacityError
      : !quote ? localText('Select two different locations to calculate the route.', 'Wählen Sie zwei verschiedene Orte für die Strecke.') : `${appState.dropoffAddress} • ${prefix}${appState.distanceKm} km · ${aboutW} ${appState.durationText}`;
  }
  if (estPrice) estPrice.textContent = totalStr;

  // Step 2 Per-Vehicle Live Prices
  document.querySelectorAll('[data-veh-price]').forEach((el) => {
    const cat = el.getAttribute('data-veh-price');
    const vQuote = canPriceTrip && !getVehicleCapacityError(cat) && calculateClientPrice(
      appState.serviceType,
      appState.distanceKm,
      appState.intermediateStops,
      cat,
      appState.tourKey,
      appState.tourHours,
      appState.paymentMethod
    );
    el.textContent = vQuote ? formatEuro(vQuote.grossTotal) : '—';
  });

  // Desktop Sticky Summary
  const setTxt = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  const setHtml = (id, val) => { const e = document.getElementById(id); if (e) e.innerHTML = val; };
  setTxt('sticky-service-badge', appState.serviceType === 'TOUR' ? (t ? t('tourShort') : 'Day Tour') : appState.serviceType === 'RETURN' ? (t ? t('returnShort') : 'Return (-5%)') : (t ? t('oneWayShort') : 'One-Way'));
  setTxt('sticky-route', routeDisplay);
  setTxt('sticky-datetime', dateDisplay);
  setTxt('sticky-pax-bags', paxDisplay);
  setTxt('sticky-vehicle', deMeta ? `${deMeta.name} (${deMeta.badge})` : `${meta.name} (${meta.subtitle.split('(')[0].trim()})`);
  setHtml('sticky-breakdown-lines', breakdownHtml);
  setTxt('sticky-total-desktop', totalStr);

  // Mobile Sticky Bottom Summary
  setTxt('mobile-sum-route', routeDisplay);
  setTxt('mobile-sum-pax', paxDisplay);
  setHtml('mobile-sum-lines', breakdownHtml);
  setTxt('sticky-total-mobile', totalStr);

  // Step 3 Review Box (identical breakdown & total)
  setTxt('sum-service-badge', appState.serviceType === 'TOUR' ? tourLabel(appState.tourKey, appState.tourHours) : appState.serviceType === 'RETURN' ? (t ? t('returnLong') : 'Return Journey (-5%)') : (t ? t('oneWayLong') : 'One-Way Driver Transfer'));
  setTxt('sum-vehicle-name', deMeta ? deMeta.name : meta.name);
  setTxt('sum-route', routeDisplay);
  setTxt('sum-datetime', dateDisplay);
  setTxt('sum-capacity', paxDisplay);
  setHtml('sum-breakdown-lines', breakdownHtml);
  setTxt('sum-gross-total', totalStr);

  const sumFlightRow = document.getElementById('sum-flight-row');
  const sumFlight = document.getElementById('sum-flight');
  const airportPickup = isAirportPickup(appState.pickupAddress);
  const flightNumber = airportPickup ? appState.flightNumber : '';
  const flightFields = document.getElementById('step1-flight-fields');
  if (flightFields) flightFields.hidden = !airportPickup;
  if (sumFlightRow) {
    sumFlightRow.hidden = !flightNumber;
    if (flightNumber) sumFlightRow.classList.remove('hidden');
    else sumFlightRow.classList.add('hidden');
  }
  if (sumFlight) sumFlight.textContent = flightNumber;

  saveBookingDraft();
}

function updateStep5Summary() {
  updateAllSummaries();
}

// Counter Adjustments
function adjustPax(delta) {
  const newVal = appState.passengerCount + delta;
  if (newVal >= 1 && newVal <= 12) {
    appState.passengerCount = newVal;
    const countEl = document.getElementById('step2-pax-count');
    if (countEl) countEl.textContent = newVal;
    const inlinePax = document.getElementById('inline-pax-count');
    if (inlinePax) inlinePax.textContent = newVal;
  }
  checkCapacityWarning();
  updateAllSummaries();
}

function adjustLuggage(delta) {
  const newVal = appState.largeLuggageCount + delta;
  if (newVal >= 0 && newVal <= 12) {
    appState.largeLuggageCount = newVal;
    const countEl = document.getElementById('step2-luggage-count');
    if (countEl) countEl.textContent = newVal;
    const inlineLug = document.getElementById('inline-luggage-count');
    if (inlineLug) inlineLug.textContent = newVal;
  }
  checkCapacityWarning();
  updateAllSummaries();
}

function adjustCabin(delta) {
  const newVal = appState.cabinBagsCount + delta;
  if (newVal >= 0 && newVal <= 12) {
    appState.cabinBagsCount = newVal;
    const countEl = document.getElementById('step2-cabin-count');
    if (countEl) countEl.textContent = newVal;
  }
  checkCapacityWarning();
  updateAllSummaries();
}

function adjustStops(delta) {
  const newVal = appState.intermediateStops + delta;
  if (newVal >= 0 && newVal <= 5) {
    appState.intermediateStops = newVal;
    const countEl = document.getElementById('step1-stops-count');
    if (countEl) countEl.textContent = newVal;
  }
  updateAllSummaries();
}

function adjustAddon(type, delta) {
  if (type === 'baby') {
    const newVal = Math.max(0, Math.min(4, (appState.childSeats.baby || 0) + delta));
    appState.childSeats.baby = newVal;
    const el = document.getElementById('addon-baby-count');
    if (el) el.textContent = newVal;
    const inlineEl = document.getElementById('inline-addon-baby');
    if (inlineEl) inlineEl.textContent = newVal;
  } else if (type === 'child') {
    const newVal = Math.max(0, Math.min(4, (appState.childSeats.child || 0) + delta));
    appState.childSeats.child = newVal;
    const el = document.getElementById('addon-child-count');
    if (el) el.textContent = newVal;
    const inlineEl = document.getElementById('inline-addon-child');
    if (inlineEl) inlineEl.textContent = newVal;
  } else if (type === 'booster') {
    const newVal = Math.max(0, Math.min(4, (appState.childSeats.booster || 0) + delta));
    appState.childSeats.booster = newVal;
    const el = document.getElementById('addon-booster-count');
    if (el) el.textContent = newVal;
  } else if (type === 'ski') {
    const newVal = Math.max(0, Math.min(8, (appState.skiEquipment || 0) + delta));
    appState.skiEquipment = newVal;
    const el = document.getElementById('addon-ski-count');
    if (el) el.textContent = newVal;
  }
  updateAllSummaries();
}

function toggleCompanyInvoice() {
  const fields = document.getElementById('invoice-fields');
  const chevron = document.getElementById('invoice-chevron');
  if (fields) {
    fields.classList.toggle('hidden');
    appState.customer.isCompanyInvoice = !fields.classList.contains('hidden');
    document.getElementById('invoice-toggle').setAttribute('aria-expanded', String(appState.customer.isCompanyInvoice));
    saveBookingDraft();
  }
  if (chevron) {
    chevron.setAttribute('icon', fields && !fields.classList.contains('hidden') ? 'lucide:chevron-up' : 'lucide:chevron-down');
  }
}

let stripePaymentBookingRef = (() => { try { return sessionStorage.getItem('stripeBookingRef'); } catch { return null; } })();
let submitting = false;
let checkingPayment = false;
let redirectingToStripe = false;

function resumeHostedCheckoutFromHistory(event) {
  if (!event.persisted || !redirectingToStripe) return;
  // A cached page resumes with its old disabled/redirecting flags. Reconcile
  // the existing session before allowing a retry or showing a paid receipt.
  redirectingToStripe = false;
  submitting = false;
  return handleStripeReturnParams(true);
}
window.addEventListener('pageshow',resumeHostedCheckoutFromHistory);

function bookingError(message) {
  const banner = document.getElementById('step3-error');
  document.getElementById('step3-error-text').textContent = message;
  banner.classList.remove('hidden');
  banner.scrollIntoView({block:'center'});
}

function cardUnavailable() {
  document.querySelector('input[value="PAY_TO_DRIVER_CASH"]').click();
  bookingError(localText('Card payment is unavailable. Cash to Driver (−5%) is selected. Review the updated price before submitting.',
    'Kartenzahlung ist nicht verfügbar. Barzahlung (−5 %) ist ausgewählt. Bitte prüfen Sie den neuen Preis vor dem Absenden.'));
}

async function canUseStripeCheckout() {
  try {
    const response = await fetch('/api/stripe/config', {signal:AbortSignal.timeout(8000)});
    if (!response.ok) return false;
    const config = await response.json();
    return config?.configured === true && ['test','live'].includes(config.mode);
  } catch {
    return false;
  }
}

let checkingCardAvailability = false;
async function refreshCardAvailability() {
  if (checkingCardAvailability) return;
  const radio = document.querySelector('input[value="STRIPE_ONLINE"]');
  const controls = document.getElementById('card-availability-controls');
  const status = document.getElementById('card-availability');
  const retry = document.getElementById('card-availability-retry');
  if (!radio || !controls || !status || !retry) return;
  checkingCardAvailability = true;
  radio.disabled = true;
  controls.classList.remove('hidden');
  retry.classList.add('hidden');
  status.textContent = localText('Checking card availability…', 'Kartenzahlung wird geprüft …');
  const available = await canUseStripeCheckout();
  checkingCardAvailability = false;
  radio.disabled = !available;
  controls.classList.toggle('hidden', available);
  retry.classList.toggle('hidden', available);
  if (available) {
    status.textContent = '';
    return;
  }
  if (appState.currentStep === 3 && appState.paymentMethod === 'STRIPE_ONLINE') {
    document.querySelector('input[value="PAY_TO_DRIVER_CASH"]').click();
  }
  status.textContent = localText('Card payment is unavailable right now. You can pay cash to your driver or retry the card check.',
    'Kartenzahlung ist derzeit nicht verfügbar. Sie können beim Fahrer bar zahlen oder die Kartenzahlung erneut prüfen.');
}

function clearStripeBookingSession(reference = stripePaymentBookingRef) {
  if (!reference) return;
  try {
    sessionStorage.removeItem('payment:' + reference);
    sessionStorage.removeItem('stripeSession:' + reference);
    sessionStorage.removeItem('chatCheckout:' + reference);
    if (sessionStorage.getItem('stripeBookingRef') === reference) sessionStorage.removeItem('stripeBookingRef');
  } catch {}
  if (stripePaymentBookingRef === reference) stripePaymentBookingRef = null;
}

async function startHostedStripeCheckout(booking, grossTotal) {
  const bookingRef = booking.reference;
  sessionStorage.setItem('payment:' + bookingRef, booking.id);
  sessionStorage.setItem('stripeBookingRef', bookingRef);
  stripePaymentBookingRef = bookingRef;
  const response = await fetch('/api/stripe/create-checkout-session', {
    method:'POST', signal:AbortSignal.timeout(25000),
    headers:{'Content-Type':'application/json','X-Booking-Token':booking.id},
    body:JSON.stringify({bookingReference:bookingRef,expectedCents:Math.round(grossTotal * 100),
      language:window.PETRANS_I18N?.getLang() === 'de' ? 'de' : 'en'})
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.error || 'Secure card checkout is temporarily unavailable.');
  if (data.amountEur !== grossTotal || appState.currentQuote?.grossTotal !== grossTotal ||
      appState.currentStep !== 3 || appState.paymentMethod !== 'STRIPE_ONLINE') throw Error('Review changed');
  if (data.paid && ['PAID','PAID_TEST_MODE'].includes(data.booking?.paymentStatus)) {
    clearStripeBookingSession(bookingRef);
    renderConfirmationView(data.booking, null, data.notification);
    await goToStep(4);
    return;
  }
  const checkout = new URL(data.url);
  if (checkout.protocol !== 'https:' || !data.sessionId) throw Error('Stripe returned an invalid checkout link.');
  sessionStorage.setItem('stripeSession:' + bookingRef, data.sessionId);
  redirectingToStripe = true;
  window.location.assign(checkout.href);
}

async function checkHostedCheckout(reference, sessionId) {
  const token = sessionStorage.getItem('payment:' + reference) ||
    window.PETRANS_BOOKING_PROOF?.read(sessionStorage,reference) || '';
  const response = await fetch(`/api/stripe/session-status?ref=${encodeURIComponent(reference)}&session_id=${encodeURIComponent(sessionId)}`, {
    headers:{'X-Booking-Token':token}, signal:AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => null);
  return response.ok && data?.success && data.booking?.reference === reference ? data : null;
}

// Stage 6: Booking Submission & Status Confirmation
async function submitBooking() {
  if (checkingPayment || submitting || !appState.currentQuote || appState.currentStep !== 3) return;
  const quote = calculateClientPrice(
    appState.serviceType,
    appState.distanceKm,
    appState.intermediateStops,
    appState.vehicleCategory,
    appState.tourKey,
    appState.tourHours,
    appState.paymentMethod
  );

  const tour = appState.serviceType === 'TOUR';
  const coords = loc => loc && ({lat:loc.lat,lng:loc.lng});
  const payload = {
    expectedCents:Math.round(quote.grossTotal * 100),
    pickupLoc:coords(appState.pickupLoc), dropoffLoc:tour ? null : coords(appState.dropoffLoc),
    serviceType: appState.serviceType,
    pickupAddress: appState.pickupAddress,
    dropoffAddress: tour ? tourLabel(appState.tourKey, appState.tourHours) : appState.dropoffAddress,
    distanceKm: tour ? undefined : appState.distanceKm,
    intermediateStopsCount: tour ? 0 : appState.intermediateStops,
    waterPreference: tour ? appState.hospitality.water : undefined,
    tourKey: appState.tourKey,
    tourHours: appState.tourHours,
    pickupDateTime: `${appState.pickupDate}T${appState.pickupTime}:00`,
    flightNumber: isAirportPickup(appState.pickupAddress) ? appState.flightNumber : '',
    flightArrivalDateTime: isAirportPickup(appState.pickupAddress) && appState.flightArrivalDate && appState.flightArrivalTime
      ? `${appState.flightArrivalDate}T${appState.flightArrivalTime}:00` : null,
    returnDateTime: appState.serviceType === 'RETURN' ? `${appState.returnDate}T${appState.returnTime}:00` : null,
    vehicleCategory: appState.vehicleCategory,
    passengerCount: appState.passengerCount,
    largeLuggageCount: appState.largeLuggageCount,
    cabinBagsCount: appState.cabinBagsCount,
    babySeatsCount: appState.childSeats.baby || 0,
    childSeatsCount: appState.childSeats.child || 0,
    boosterSeatsCount: appState.childSeats.booster || 0,
    skiEquipmentCount: appState.skiEquipment || 0,
    specialRequests: appState.customer.specialRequests,
    customer: appState.customer,
    paymentMethod: appState.paymentMethod
  };

  submitting = true;
  const button = document.getElementById('btn-step-next');
  const mobile = document.getElementById('mobile-sticky-continue-btn');
  const label = document.getElementById('mobile-sticky-btn-label');
  button.disabled = true;
  mobile.disabled = true;
  label.textContent = button.textContent = localText('Processing…', 'Wird bearbeitet…');
  try {
    const card = payload.paymentMethod === 'STRIPE_ONLINE';
    const switchToCash = !card && Boolean(stripePaymentBookingRef);
    const account = !switchToCash && window.PETRANS_BOOKING_ACCOUNT
      ? window.PETRANS_BOOKING_ACCOUNT.submission() : {headers:{},identityKey:''};
    if (card && !await canUseStripeCheckout()) return cardUnavailable();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)+
      (account.identityKey ? '\naccount:'+account.identityKey : '')));
    const key = 'request:' + Array.from(new Uint8Array(digest)).join('.');
    payload.requestId = sessionStorage.getItem(key) || crypto.randomUUID();
    sessionStorage.setItem(key, payload.requestId);
    if (switchToCash) payload.bookingReference = stripePaymentBookingRef;
    const submit=async()=>{
      const response=await fetch(switchToCash ? '/api/stripe/switch-to-cash' : '/api/bookings', {
        method:'POST',signal:AbortSignal.timeout(35000),
        headers:{'Content-Type':'application/json',...account.headers,...(switchToCash?{'X-Booking-Token':sessionStorage.getItem('payment:' + stripePaymentBookingRef)||''}:{})},
        body:JSON.stringify(payload)
      });
      return {response,data:await response.json()};
    };
    let result;
    try{result=await submit();}
    catch(error){
      // The first request may have been saved while its response was lost.
      // Reuse the exact request identity; the server returns that record.
      if(switchToCash)throw error;
      label.textContent=button.textContent=localText('Checking your saved request…','Gespeicherte Anfrage wird geprüft…');
      result=await submit();
    }
    const {response,data}=result;
    if(data?.code==='NOTIFICATION_REVIEW_REQUIRED'){
      const reference=/^PET-\d{6}-\d{3,}$/.test(data.bookingReference || '') ? ' '+data.bookingReference : '';
      bookingError(localText('Your request is saved, but email delivery needs review. Do not create another request. Contact PETRANS at +43 660 1640064 with reference',
        'Ihre Anfrage wurde gespeichert, aber die E-Mail-Zustellung muss geprüft werden. Bitte keine neue Anfrage erstellen. Kontaktieren Sie PETRANS unter +43 660 1640064 mit der Referenz')+reference+'.');
      return;
    }
    if(['ACCOUNT_UNAVAILABLE','ACCOUNT_SESSION_REQUIRED'].includes(data?.code)){
      bookingError(localText('Could not save this booking to your account. Sign in again, or uncheck account saving to book as a guest.',
        'Die Buchung konnte nicht in Ihrem Konto gespeichert werden. Melden Sie sich erneut an oder deaktivieren Sie das Speichern, um als Gast zu buchen.'));
      return;
    }
    if (!response.ok || !data.booking || data.booking.pricing.grossTotal !== quote.grossTotal) {
      bookingError(!switchToCash && data?.code === 'ROUTE_UNAVAILABLE' ? localText(
        'Route verification is temporarily unavailable. No booking was created; retry shortly.',
        'Die Routenprüfung ist vorübergehend nicht verfügbar. Es wurde keine Buchung erstellt; bitte versuchen Sie es später erneut.')
        : switchToCash ? localText(
        'Could not safely switch this card booking to cash. Check the payment status before trying again or contact PETRANS.',
        'Diese Kartenzahlung konnte nicht sicher auf Barzahlung umgestellt werden. Bitte prüfen Sie den Zahlungsstatus oder kontaktieren Sie PETRANS.')
        : localText('Could not verify the booking. Check your trip details and price before retrying.',
          'Buchung konnte nicht geprüft werden. Bitte prüfen Sie Fahrtdaten und Preis.'));
      return;
    }
    if (switchToCash) {
      clearStripeBookingSession(stripePaymentBookingRef);
    }
    if (card) {
      if (data.booking.paymentStatus === 'PENDING_ONLINE_PAYMENT') {
        await startHostedStripeCheckout(data.booking, quote.grossTotal);
        return;
      }
      if (!['PAID','PAID_TEST_MODE'].includes(data.booking.paymentStatus)) throw Error('Payment unavailable');
    }
    renderConfirmationView(data.booking, null, data.notification);
    goToStep(4);
  } catch (err) {
    if(err?.code==='ACCOUNT_SESSION_REQUIRED'){
      bookingError(localText('Your account session expired. Sign in again, or uncheck account saving to book as a guest.',
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an oder deaktivieren Sie das Speichern, um als Gast zu buchen.'));
    } else if (payload.paymentMethod === 'STRIPE_ONLINE') {
      cardUnavailable();
      if (err?.message) document.getElementById('step3-error-text').textContent = localText(
        'Stripe checkout could not be opened. Cash to Driver (−5%) is selected; review the updated price, or retry card payment.',
        'Stripe Checkout konnte nicht geöffnet werden. Barzahlung (−5 %) ist ausgewählt. Prüfen Sie den neuen Preis oder versuchen Sie die Kartenzahlung erneut.');
    } else {
      bookingError(localText('Could not verify the request. Retry with the same details or contact PETRANS.',
        'Anfrage konnte nicht geprüft werden. Mit denselben Daten erneut versuchen oder PETRANS kontaktieren.'));
    }
  } finally {
    if (!redirectingToStripe) {
      submitting = false;
      button.disabled = false;
      mobile.disabled = false;
      if (appState.currentStep === 3) updateStep3CtaLabel();
    }
  }
}

function applyConfirmedBookingToState(booking) {
  for (const key of ['serviceType','pickupAddress','dropoffAddress','vehicleCategory','tourKey','tourHours',
    'passengerCount','largeLuggageCount','cabinBagsCount','paymentMethod','flightNumber']) {
    if (Object.hasOwn(booking,key)) appState[key] = booking[key];
  }
  const [date,time=''] = (booking.pickupDateTime || '').split('T');
  const [returnDate,returnTime=''] = (booking.returnDateTime || '').split('T');
  Object.assign(appState,{pickupDate:date,pickupTime:time.slice(0,5),returnDate:returnDate || '',
    returnTime:returnTime.slice(0,5),intermediateStops:booking.intermediateStopsCount || 0,
    childSeats:{baby:booking.babySeatsCount || 0,child:booking.childSeatsCount || 0,booster:booking.boosterSeatsCount || 0},
    skiEquipment:booking.skiEquipmentCount || 0,
    distanceKm:booking.pricing.distanceKm,routeReady:true,
    confirmedQuote:{...booking.pricing,...booking.pricing.breakdown}});
}

function renderConfirmationView(booking, overrideTotal = null, notification = null) {
  applyConfirmedBookingToState(booking);
  try { window.PETRANS_BOOKING_PROOF?.remember(sessionStorage,booking); } catch {}
  const confRef = document.getElementById('conf-ref');
  const confRoute = document.getElementById('conf-route');
  const confDateTime = document.getElementById('conf-datetime');
  const confVehicle = document.getElementById('conf-vehicle');
  const confTotal = document.getElementById('conf-total');
  const confWaBtn = document.getElementById('conf-wa-btn');
  const confPayRow = document.getElementById('conf-payment-row');
  const confPayBadge = document.getElementById('conf-payment-badge');

  const meta = VEHICLE_META[booking.vehicleCategory || appState.vehicleCategory] || VEHICLE_META['V_CLASS'];
  const routeDisplay = (booking.serviceType || appState.serviceType) === 'TOUR'
    ? [booking.pickupAddress, tourLabel(booking.tourKey, booking.tourHours)].join(' → ')
    : `${booking.pickupAddress || appState.pickupAddress} → ${booking.dropoffAddress || appState.dropoffAddress}`;
  const totalAmount = overrideTotal != null ? overrideTotal : Number(booking.pricing?.grossTotal || 0);

  if (confRef) confRef.textContent = booking.reference;
  if (confRoute) confRoute.textContent = routeDisplay;
  updateConfirmationNotificationState(notification, booking.reference, booking.status);
  const confStatus=document.getElementById('conf-status-badge');
  if(confStatus)confStatus.textContent=booking.status==='CONFIRMED'
    ? localText('Confirmed','Bestätigt') : localText('Awaiting payment','Wartet auf Zahlung');
  if (confDateTime) {
    const dtParts = (booking.pickupDateTime || '').split('T');
    confDateTime.textContent = formatFixedDateTime(dtParts[0] || appState.pickupDate, (dtParts[1] || '').slice(0, 5) || appState.pickupTime);
    if (booking.returnDateTime) {
      const [date, time] = booking.returnDateTime.split('T');
      confDateTime.textContent += localText(' · Return ', ' · Rückfahrt ') + formatFixedDateTime(date,time.slice(0,5));
    }
  }
  if (confVehicle) confVehicle.textContent = window.PETRANS_I18N?.getLang() === 'de' ? window.PETRANS_I18N.FLEET_DE[booking.vehicleCategory]?.name || meta.name : meta.name;
  if (confTotal) confTotal.textContent = formatEuro(totalAmount);

  if (confPayRow && confPayBadge) {
    confPayRow.hidden=false;
    confPayRow.classList.remove('hidden');
    if (booking.paymentStatus === 'PAID' || booking.paymentStatus === 'PAID_TEST_MODE') {
      const i18n = window.PETRANS_I18N;
      confPayBadge.textContent = booking.paymentStatus === 'PAID'
        ? ((i18n && i18n.t('stripeLivePaidBadge')) || 'Paid Online (Stripe)')
        : ((i18n && i18n.t('stripePaidBadge')) || 'Paid Online (Stripe Test Mode)');
    } else {
      confPayBadge.textContent=booking.paymentMethod==='PAY_TO_DRIVER_CASH'
        ? localText('Cash due to driver','Barzahlung beim Fahrer')
        : localText('Card payment incomplete','Kartenzahlung nicht abgeschlossen');
    }
  }

  const waText = encodeURIComponent(window.PETRANS_I18N?.getLang() === 'de'
    ? `Hallo Omar, meine Buchung ${booking.reference} für ${routeDisplay} ist ${booking.status==='CONFIRMED'?'bestätigt':'bis zum Abschluss der Kartenzahlung gespeichert'}. Fahrzeug: ${window.PETRANS_I18N.FLEET_DE[booking.vehicleCategory]?.name || meta.name}. Gesamtpreis: ${formatEuro(totalAmount)}.`
    : `Hello Omar, my booking ${booking.reference} for ${routeDisplay} is ${booking.status==='CONFIRMED'?'confirmed':'saved until card payment is complete'}. Vehicle: ${meta.name}. Total: ${formatEuro(totalAmount)}.`);
  if (confWaBtn) confWaBtn.href = `https://wa.me/436601640064?text=${waText}`;
}

// Chat has no three-step draft. Recover only the server-verified booking, never
// the unrelated trip that happens to be open in the booking form.
function recoverChatCheckout(booking, notice, unlock) {
  const ref = booking.reference;
  const cash = {...booking, paymentMethod:'PAY_TO_DRIVER_CASH', distanceKm:booking.pricing.distanceKm,
    flightNumber:booking.flightNumber || '', bookingReference:ref, requestId:crypto.randomUUID()};
  const cashTotal = window.calculatePetransQuote(cash).grossTotal;
  cash.expectedCents = Math.round(cashTotal * 100);
  notice.textContent = localText('Payment incomplete. ', 'Zahlung nicht abgeschlossen. ') +
    [ref, booking.pickupAddress + ' → ' + booking.dropoffAddress, booking.pickupDateTime.replace('T',' '),
      booking.passengerCount + localText(' passengers',' Fahrgäste')].join(' · ');
  const error = document.createElement('p');
  const action = (label, useCash) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'block mt-3 btn-outline-gold px-4 min-h-[48px]';
    button.textContent = label;
    button.addEventListener('click',async () => {
      notice.querySelectorAll('button').forEach(b => b.disabled = true);
      error.textContent = '';
      try {
        const response = await fetch('/api/stripe/' + (useCash ? 'switch-to-cash' : 'create-checkout-session'), {
          method:'POST',signal:AbortSignal.timeout(25000),
          headers:{'Content-Type':'application/json','X-Booking-Token':sessionStorage.getItem('payment:' + ref)},
          body:JSON.stringify(useCash ? cash : {bookingReference:ref,expectedCents:Math.round(booking.pricing.grossTotal*100)})
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw Error();
        if (!useCash && !result.paid) {
          if (result.amountEur !== booking.pricing.grossTotal || !result.sessionId || new URL(result.url).protocol !== 'https:') throw Error();
          sessionStorage.setItem('stripeSession:' + ref,result.sessionId);
          redirectingToStripe = true;
          location.assign(result.url);
          return;
        }
        if (result.booking?.reference !== ref || (useCash
          ? result.booking.paymentMethod !== 'PAY_TO_DRIVER_CASH' || result.booking.pricing.grossTotal !== cashTotal
          : !['PAID','PAID_TEST_MODE'].includes(result.booking.paymentStatus))) throw Error();
        renderConfirmationView(result.booking,null,result.notification);
        clearStripeBookingSession(ref);
        history.replaceState({stage:4},'',location.pathname + '#step-4');
        unlock();
        await goToStep(4,false);
      } catch {
        error.textContent = localText('Payment status unclear. Do not book again. Contact PETRANS with your reference.',
          'Zahlungsstatus unklar. Bitte nicht erneut buchen. Kontaktieren Sie PETRANS mit Ihrer Referenz.');
      }
    });
    notice.append(button);
  };
  action(localText('Retry card payment','Kartenzahlung erneut versuchen') + ' · ' + formatEuro(booking.pricing.grossTotal),false);
  action(localText('Switch to cash (−5%)','Zur Barzahlung wechseln (−5 %)') + ' · ' + formatEuro(cashTotal),true);
  notice.append(error);
  notice.scrollIntoView({block:'center'});
}

async function handleStripeReturnParams(resumePending = false) {
  const params = new URLSearchParams(window.location.search);
  const receiptRef = params.get('receipt');
  const returned = params.get('stripe_return') === '1' || params.get('stripe_cancel') === '1' || Boolean(receiptRef) ||
    (resumePending && Boolean(sessionStorage.getItem('stripeBookingRef')));
  if (!returned || checkingPayment) return;
  const ref = receiptRef || params.get('ref') || sessionStorage.getItem('stripeBookingRef');
  const sessionId = params.get('session_id') || sessionStorage.getItem('stripeSession:' + ref) ||
    sessionStorage.getItem('receipt-session:' + ref);
  if (!ref) return;

  checkingPayment = true;
  const buttons = ['btn-step-next','mobile-sticky-continue-btn'].map(id => document.getElementById(id));
  buttons.forEach(button => { if (button) button.disabled = true; });
  const notice = document.createElement('div');
  notice.id = 'payment-status-notice';
  notice.setAttribute('role','alert');
  notice.className = 'p-4 mb-4 rounded-xl bg-midnight border border-gold text-snow text-base';
  notice.textContent = localText('Checking your payment…', 'Zahlungsstatus wird geprüft…');
  document.getElementById('step-pane-1').prepend(notice);
  notice.scrollIntoView({block:'center'});
  const unlock = () => {
    checkingPayment = false;
    notice.remove();
    buttons.forEach(button => { if (button) button.disabled = false; });
  };

  const data = sessionId ? await checkHostedCheckout(ref,sessionId).catch(() => null) : null;
  if (data?.status === 'paid' && ['PAID','PAID_TEST_MODE'].includes(data.booking?.paymentStatus)) {
    renderConfirmationView(data.booking, null, data.notification);
    // Keep only the public reference/session in the receipt URL/tab state.
    // Its private proof already has a 24h tab-only lifetime. Refresh always
    // checks the server again; cached HTML/storage cannot assert paid status.
    try { sessionStorage.setItem('receipt-session:' + ref,sessionId); } catch {}
    history.replaceState({stage:4},'',location.pathname + '?receipt=' + encodeURIComponent(ref) + '#step-4');
    clearStripeBookingSession(ref);
    unlock();
    return goToStep(4,false);
  }
  if (data?.success && data.booking?.paymentStatus === 'PENDING_ONLINE_PAYMENT' &&
      ['open','expired','unpaid'].includes(data.status)) {
    if (sessionStorage.getItem('chatCheckout:' + ref) === '1') {
      return recoverChatCheckout(data.booking,notice,unlock);
    }
    history.replaceState(history.state,'',location.pathname + location.hash);
    unlock();
    await goToStep(3,false);
    if (appState.currentStep === 3) bookingError(localText(
      'Payment was not completed. Retry secure Stripe Checkout or switch to Cash to Driver (−5%).',
      'Zahlung wurde nicht abgeschlossen. Versuchen Sie Stripe Checkout erneut oder wechseln Sie zur Barzahlung beim Fahrer (−5 %).'));
    return;
  }

  const refunded=['refunded','partially_refunded'].includes(data?.status);
  notice.textContent = refunded ? (data.status==='refunded' ? localText(
    'Stripe reports this payment as refunded. Do not pay again. Contact PETRANS at +43 660 1640064 to review your booking.',
    'Stripe meldet diese Zahlung als erstattet. Bitte nicht erneut zahlen. Kontaktieren Sie PETRANS unter +43 660 1640064, um Ihre Buchung zu prüfen.') : localText(
    'Stripe reports a partial refund. Do not pay again. Contact PETRANS at +43 660 1640064 to review the payment and booking.',
    'Stripe meldet eine Teilerstattung. Bitte nicht erneut zahlen. Kontaktieren Sie PETRANS unter +43 660 1640064, um Zahlung und Buchung zu prüfen.')) : localText(
    'Payment status unconfirmed. Do not pay again. Check the status or call PETRANS at +43 660 1640064.',
    'Zahlungsstatus unklar. Bitte nicht erneut zahlen. Status prüfen oder PETRANS unter +43 660 1640064 anrufen.');
  const recheck = document.createElement('button');
  recheck.type = 'button';
  recheck.className = 'block mt-3 btn-outline-gold px-4 min-h-[48px]';
  recheck.textContent = localText('Check payment status','Zahlungsstatus prüfen');
  recheck.addEventListener('click',() => { unlock(); handleStripeReturnParams(resumePending); },{once:true});
  notice.append(recheck);
  recheck.focus();
}

function resetBookingEngine() {
  clearStripeBookingSession();
  try {
    sessionStorage.removeItem('petrans_booking_state');
    localStorage.removeItem('petrans-booking-draft');
  } catch (e) {}
  // A fresh page also clears the previous Stripe return URL and in-memory booking.
  window.location.replace(window.location.pathname);
}

// Modern 2026 Spotlight Cards Cursor Tracker
function initSpotlightCards() {
  const cards = document.querySelectorAll('.spotlight-card');
  if (!cards.length) return;

  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    }, { passive: true });
  });
}

// Personal details come only from the currently verified account, never a prior booking.
function purgeLegacyCustomerCache(){
  try{
    const legacy=sessionStorage.getItem('petrans_saved_customer') || localStorage.getItem('petrans_saved_customer');
    sessionStorage.removeItem('petrans_saved_customer');localStorage.removeItem('petrans_saved_customer');
    if(legacy && !window.PETRANS_ACCOUNT_SESSION?.read(sessionStorage,localStorage))sessionStorage.removeItem('petrans-contact-draft');
  }catch{}
}
function clearAccountContact(){
  try{sessionStorage.removeItem('petrans-contact-draft');sessionStorage.removeItem('petrans-contact-owner');}catch{}
  for(const id of ['cust-name','cust-email','cust-phone','cust-company','cust-tax','cust-street']){
    const field=document.getElementById(id);if(field)field.value='';
  }
  const countryCode=document.getElementById('cust-phone-cc');if(countryCode)countryCode.value='+43';
  for(const key of ['fullName','email','phoneNumber','companyName','taxNumber','billingStreet'])appState.customer[key]='';
  document.getElementById('returning-customer-banner')?.classList.add('hidden');
}
function applyVerifiedProfile(profile){
  if(!/^[a-f0-9-]{36}$/i.test(profile?.id||'') || typeof profile.email!=='string')return;
  const prior=sessionStorage.getItem('petrans-contact-owner');
  if(prior && prior!==profile.id)clearAccountContact();
  const fields=[['cust-name',profile.fullName],['cust-email',profile.email],['cust-phone',profile.phoneNumber]];
  let filled=false;
  for(const [id,value] of fields){const input=document.getElementById(id);if(input && !input.value && value){input.value=value;filled=true;}}
  if(profile.phoneNumber?.startsWith('+') && document.getElementById('cust-phone')?.value===profile.phoneNumber){
    const cc=document.getElementById('cust-phone-cc');const prefix=[...cc.options].map(option=>option.value).filter(Boolean)
      .sort((a,b)=>b.length-a.length).find(value=>profile.phoneNumber.startsWith(value));
    if(prefix){cc.value=prefix;document.getElementById('cust-phone').value=profile.phoneNumber.slice(prefix.length).trim();}
    else cc.value='';
  }
  sessionStorage.setItem('petrans-contact-owner',profile.id);
  if(filled){
    const banner=document.getElementById('returning-customer-banner');banner?.classList.remove('hidden');
    const name=document.getElementById('returning-customer-name');if(name)name.textContent=profile.fullName
      ? localText('Welcome back, ','Willkommen zurück, ')+profile.fullName+'!'
      : localText('Your account is ready.','Ihr Konto ist bereit.');
    captureContactDraft();
  }
}
function clearSavedCustomerProfile(){clearAccountContact();}
function startCheckoutGoogle(){
  captureContactDraft();saveBookingDraft();
  const path=document.documentElement.lang==='de'?'/de/booking.html':'/booking.html';
  sessionStorage.setItem('petrans-account-checkout-return',JSON.stringify({path,createdAt:Date.now()}));
  location.assign(document.documentElement.lang==='de'?'/de/account.html?checkout=1':'/account.html?checkout=1');
}
function connectAccountProfile(){
  window.addEventListener('petrans-account-profile',event=>applyVerifiedProfile(event.detail));
  window.addEventListener('petrans-account-signed-out',clearAccountContact);
  window.PETRANS_BOOKING_ACCOUNT?.ready?.then(profile=>{if(profile)applyVerifiedProfile(profile);});
  document.getElementById('booking-google-sign-in')?.addEventListener('click',startCheckoutGoogle);
  window.addEventListener('pageshow',event=>{
    if(event.persisted && !window.PETRANS_ACCOUNT_SESSION?.read(sessionStorage,localStorage))clearAccountContact();
  });
}
async function resumeCheckoutAfterAuth(){
  let pending;try{pending=JSON.parse(sessionStorage.getItem('petrans-account-checkout-return'));}catch{}
  sessionStorage.removeItem('petrans-account-checkout-return');
  if(!pending || pending.path!==location.pathname || !Number.isFinite(pending.createdAt) ||
      Date.now()-pending.createdAt<0 || Date.now()-pending.createdAt>600000)return;
  await goToStep(2);
  if(appState.currentStep===2)await goToStep(3);
}

// Senior / Low Vision Accessibility Mode Toggle
  if (window.PETRANS_I18N && window.setSiteLanguage) {
    window.setSiteLanguage(window.PETRANS_I18N.getLang());
  }

function toggleAccessibilityMode() {
  const isElderly = document.documentElement.classList.toggle('elderly-mode');
  try {
    localStorage.setItem('petrans_accessibility', isElderly ? '1' : '0');
  } catch (e) {}
  updateAccessibilityToggleBtn(isElderly);
}

function updateAccessibilityToggleBtn(isActive) {
  const btns = document.querySelectorAll('.accessibility-btn');
  btns.forEach(btn => {
    const textEl = btn.querySelector('.accessibility-text') || btn.querySelector('span');
    if (textEl) {
      textEl.textContent = isActive ? 'Aa- Standard Text' : 'Aa+ Large Text';
    }
  });
}

function initAccessibilityMode() {
  try {
    const saved = localStorage.getItem('petrans_accessibility');
    if (saved === '1') {
      document.documentElement.classList.add('elderly-mode');
      updateAccessibilityToggleBtn(true);
    }
  } catch (e) {}
}

if (typeof document !== 'undefined') {
  appState.customer.language = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || 'en';
}


// Bottom Floating Action Bar & Mobile Drawer Controller for Unified Booking Engine
function setupFloatingBarAndDrawer() {
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const drawerCloseBtn = document.getElementById("drawer-close-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const mobileDrawerBackdrop = document.getElementById("mobile-drawer-backdrop");
  const menuIconOpen = document.getElementById("menu-icon-open");
  const menuIconClose = document.getElementById("menu-icon-close");

  function openDrawer() {
    if (mobileDrawer) mobileDrawer.classList.add("open");
    if (mobileDrawerBackdrop) mobileDrawerBackdrop.classList.add("open");
    if (menuIconOpen) menuIconOpen.classList.add("hidden");
    if (menuIconClose) menuIconClose.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    if (mobileDrawer) mobileDrawer.classList.remove("open");
    if (mobileDrawerBackdrop) mobileDrawerBackdrop.classList.remove("open");
    if (menuIconOpen) menuIconOpen.classList.remove("hidden");
    if (menuIconClose) menuIconClose.classList.add("hidden");
    document.body.style.overflow = "";
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", () => {
      const isOpen = mobileDrawer && mobileDrawer.classList.contains("open");
      if (isOpen) closeDrawer(); else openDrawer();
    });
  }
  if (drawerCloseBtn) drawerCloseBtn.addEventListener("click", closeDrawer);
  if (mobileDrawerBackdrop) mobileDrawerBackdrop.addEventListener("click", closeDrawer);

  const chatToggle = document.getElementById("ai-chat-toggle");
  const chatWindow = document.getElementById("ai-chat-window");
  const chatClose = document.getElementById("ai-chat-close");
  const chatInput = document.getElementById("ai-chat-input");
  if (chatToggle && chatWindow) {
    const shortcuts = chatToggle.parentElement;
    const root = document.getElementById('ai-chat-root');
    const header = document.querySelector('body > header');
    const phone = matchMedia('(max-width: 639px)');
    const compact = matchMedia('(max-width: 1023px)');
    const positionHelp = () => {
      if (phone.matches) document.querySelector('#mobile-sticky-header > div').append(shortcuts);
      else if (compact.matches) header.firstElementChild.lastElementChild.before(shortcuts);
      else root.prepend(shortcuts);
    };
    shortcuts.classList.add('booking-help');
    positionHelp();
    phone.addEventListener('change', positionHelp);
    compact.addEventListener('change', positionHelp);
    new ResizeObserver(() => {
      const mobileStickyHeader = document.getElementById('mobile-sticky-header');
      if (mobileStickyHeader) mobileStickyHeader.style.top = header.offsetHeight + 'px';
    }).observe(header);

    const showChat = open => {
      chatWindow.classList.toggle('hidden', !open);
      chatToggle.setAttribute('aria-expanded', String(open));
      (open ? chatInput : chatToggle)?.focus({preventScroll:true});
    };
    chatToggle.addEventListener('click', () => showChat(chatWindow.classList.contains('hidden')));
    chatClose?.addEventListener('click', () => showChat(false));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !chatWindow.classList.contains('hidden')) showChat(false);
    });
  }

  const chatSend = document.getElementById("ai-chat-send");
  if (chatSend && chatInput) {
    chatSend.addEventListener("click", () => sendAiMessage());
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") sendAiMessage();
    });
  }
}

const aiChatHistory = [];

function appendInlineFormattedText(container, text) {
  const tokenPattern = /(\/booking\.html[^\s)\]]*|https:\/\/wa\.me\/[^\s)\]]+|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.className = "text-snow font-semibold";
      strong.textContent = token.slice(2, -2);
      container.appendChild(strong);
    } else {
      const rawUrl = token.replace(/[.,!?;:)]+$/, "");
      const trailing = token.slice(rawUrl.length);
      const a = document.createElement("a");
      a.href = rawUrl;
      if (rawUrl.startsWith("/booking.html")) {
        a.className = "inline-flex items-center gap-1 mt-1 px-2.5 py-1 rounded-lg bg-gold text-midnight font-bold text-[11px] hover:bg-amber-300 transition no-underline";
        a.textContent = "Open Pre-Filled Booking";
      } else {
        a.className = "text-gold underline font-semibold hover:text-amber-300";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "WhatsApp Omar Farooq";
      }
      container.appendChild(a);
      if (trailing) {
        container.appendChild(document.createTextNode(trailing));
      }
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    container.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

function appendFormattedChatReply(container, text) {
  const lines = String(text || "").split(/\r?\n/);
  lines.forEach((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      const spacer = document.createElement("div");
      spacer.className = "h-1.5";
      container.appendChild(spacer);
      return;
    }
    if (/^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed)) return;

    const lineDiv = document.createElement("div");
    lineDiv.className = "leading-relaxed";

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const cells = trimmed.slice(1, -1).split("|").map(c => c.trim()).filter(Boolean);
      appendInlineFormattedText(lineDiv, cells.join(" — "));
    } else if (/^[-*•]\s+/.test(trimmed)) {
      lineDiv.className = "pl-2.5 border-l border-gold/40 my-0.5 leading-relaxed";
      appendInlineFormattedText(lineDiv, trimmed.replace(/^[-*•]\s+/, ""));
    } else {
      appendInlineFormattedText(lineDiv, trimmed);
    }
    container.appendChild(lineDiv);
  });
}

function deactivatePreviousInteractiveControls(msgContainer) {
  msgContainer.querySelectorAll(".ai-quick-replies button, .ai-card-action").forEach((btn) => {
    btn.disabled = true;
    btn.classList.add("opacity-50", "pointer-events-none");
  });
}

function renderAiRichElements(msgContainer, data) {
  if (data.bookingTransfer && window.PETRANS_LOCATIONS?.createChatTransferButton) {
    if (data.guidedBookingEnabled && window.PETRANS_LOCATIONS?.createChatBookingButton) {
      const trip = data.bookingTransfer;
      msgContainer.appendChild(window.PETRANS_LOCATIONS.createChatBookingButton({
        serviceType:trip.serviceType, pickupAddress:trip.pickup?.label, dropoffAddress:trip.dropoff?.label,
        vehicleCategory:trip.vehicle, passengerCount:trip.passengers, intermediateStopsCount:trip.intermediateStopsCount
      }));
    }
    const path = localText('/booking.html', '/de/booking.html');
    msgContainer.appendChild(window.PETRANS_LOCATIONS.createChatTransferButton(data.bookingTransfer, path));
  } else if (data.bookingAction === 'contact') {
    const link = document.createElement('a');
    link.href = 'tel:+436601640064';
    link.className = 'inline-flex items-center min-h-[44px] text-gold underline';
    link.textContent = localText('Call PETRANS', 'PETRANS anrufen');
    msgContainer.appendChild(link);
  } else if (data.guidedBookingEnabled && (data.bookingTour || data.bookingVehicle) &&
      window.PETRANS_LOCATIONS?.createChatBookingButton) {
    msgContainer.appendChild(window.PETRANS_LOCATIONS.createChatBookingButton({
      tourKey:data.bookingTour, tourHours:data.bookingTourHours,
      vehicleCategory:data.bookingVehicle, passengerCount:data.bookingPassengers
    }));
  }

  if (Array.isArray(data.cards) && data.cards.length > 0) {
    const cardsWrap = document.createElement("div");
    cardsWrap.className = "mr-4 space-y-2";
    data.cards.forEach((card) => {
      const cardEl = document.createElement("div");
      cardEl.className = "rounded-xl bg-surface border border-gold/30 overflow-hidden flex items-center gap-2.5 p-2 shadow-md";

      if (card.image) {
        const img = document.createElement("img");
        img.src = card.image;
        img.alt = card.title || "PETRANS option";
        img.className = card.type === "vehicle"
          ? "w-20 h-14 object-contain bg-midnight/70 rounded-lg p-1 shrink-0"
          : "w-20 h-14 object-cover rounded-lg shrink-0";
        img.addEventListener("load", () => {
          msgContainer.scrollTop = msgContainer.scrollHeight;
        });
        cardEl.appendChild(img);
      }

      const info = document.createElement("div");
      info.className = "min-w-0 flex-1";

      const title = document.createElement("div");
      title.className = "text-sm font-bold text-snow whitespace-normal break-words leading-snug";
      title.textContent = card.title || "";
      info.appendChild(title);

      if (card.subtitle) {
        const sub = document.createElement("div");
        sub.className = "text-xs text-slate-400 whitespace-normal break-words leading-snug";
        sub.textContent = card.subtitle;
        info.appendChild(sub);
      }

      const bottomRow = document.createElement("div");
      bottomRow.className = "flex items-center justify-between gap-2 mt-1";

      if (card.priceLabel) {
        const price = document.createElement("span");
        price.className = "text-[11px] font-bold text-gold font-mono";
        price.textContent = card.priceLabel;
        bottomRow.appendChild(price);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ai-card-action px-2.5 py-1 rounded-lg bg-gold text-midnight font-bold text-[10px] hover:bg-amber-300 transition shrink-0 cursor-pointer";
      btn.textContent = card.actionLabel || "Select";
      btn.addEventListener("click", () => sendAiMessage(card.actionValue || card.title));
      bottomRow.appendChild(btn);

      info.appendChild(bottomRow);
      cardEl.appendChild(info);
      cardsWrap.appendChild(cardEl);
    });
    msgContainer.appendChild(cardsWrap);
  }

  if (Array.isArray(data.quickReplies) && data.quickReplies.length > 0) {
    const qrWrap = document.createElement("div");
    qrWrap.className = "ai-quick-replies mr-4 flex flex-wrap gap-1.5";
    data.quickReplies.forEach((qr) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "px-2.5 py-1.5 rounded-full bg-midnight border border-gold/40 text-gold hover:bg-gold hover:text-midnight text-[11px] font-semibold transition cursor-pointer";
      btn.textContent = qr.label || qr.value;
      btn.addEventListener("click", () => sendAiMessage(qr.value || qr.label));
      qrWrap.appendChild(btn);
    });
    msgContainer.appendChild(qrWrap);
  }
}

async function sendAiMessage(customText) {
  const inputEl = document.getElementById("ai-chat-input");
  const message = customText || (inputEl ? inputEl.value.trim() : "");
  if (!message) return;

  const msgContainer = document.getElementById("ai-chat-messages");
  if (!msgContainer) return;

  deactivatePreviousInteractiveControls(msgContainer);

  const userDiv = document.createElement("div");
  userDiv.className = "bg-gold/15 border border-gold/30 p-2.5 rounded-xl text-snow ml-6 text-right text-xs";
  userDiv.textContent = message;
  msgContainer.appendChild(userDiv);

  if (!customText && inputEl) inputEl.value = "";
  msgContainer.scrollTop = msgContainer.scrollHeight;

  const typingDiv = document.createElement("div");
  typingDiv.className = "bg-surface/70 p-2.5 rounded-xl border border-slate-800 text-slate-400 mr-4 text-xs italic";
  typingDiv.textContent = (window.PETRANS_I18N && window.PETRANS_I18N.t("aiThinking")) || "Concierge is typing...";
  msgContainer.appendChild(typingDiv);
  msgContainer.scrollTop = msgContainer.scrollHeight;

  const fallbackLang = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || (appState && appState.customer && appState.customer.language) || "en";
  const currentLang = window.PETRANS_I18N
    ? window.PETRANS_I18N.detectChatLanguage(message, fallbackLang)
    : fallbackLang;
  const historyPayload = aiChatHistory.slice(-10);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ message, lang: currentLang, history: historyPayload })
    });

    const data = await res.json();
    typingDiv.remove();

    if (!data.reply) throw Error('Missing chat reply');
    const replyText = data.reply;
    aiChatHistory.push({ role: "user", content: message });
    aiChatHistory.push({ role: "assistant", content: replyText });
    if (aiChatHistory.length > 20) aiChatHistory.splice(0, aiChatHistory.length - 20);

    const botDiv = document.createElement("div");
    botDiv.className = "bg-surface p-3 rounded-xl border border-slate-800 text-slate-200 mr-4 text-xs leading-relaxed";
    appendFormattedChatReply(botDiv, replyText);
    msgContainer.appendChild(botDiv);
    renderAiRichElements(msgContainer, data);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  } catch (err) {
    typingDiv.remove();
    const errDiv = document.createElement("div");
    errDiv.className = "bg-red-500/10 p-2 rounded text-red-300 text-xs";
    errDiv.textContent = currentLang === 'de' ? 'KI-Concierge nicht erreichbar. Bitte rufen Sie +43 660 1640064 an.' : "Could not reach AI Concierge. Please contact +43 660 1640064 directly.";
    msgContainer.appendChild(errDiv);
  }
}

window.sendAiQuick = function(text) {
  sendAiMessage(text);
};
