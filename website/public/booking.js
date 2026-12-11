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
  const pInput = document.getElementById('step1-pickup');
  if (pInput) pInput.value = address;
  appState.pickupAddress = address;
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
  distanceKm: 73.0,
  durationText: '1h 15m',
  tourKey: 'hallstatt',
  tourHours: 8,
  intermediateStops: 0,
  pickupDate: '',
  pickupTime: '10:00',
  flightNumber: '',
  returnDate: '',
  returnTime: '10:00',
  vehicleCategory: 'V_CLASS',
  passengerCount: 4,
  largeLuggageCount: 4,
  cabinBagsCount: 2,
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
  setupBookingEventListeners();
  setupCustomLocationFields();
  initDateDefaults();
  restoreBookingDraft();
  restoreSessionState();
  hydrateBookingFromUrl();
  checkCapacityWarning();
  initSpotlightCards();
  checkAndApplySavedCustomer();
  setupCustomerLookup();
  appState.customer.language = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || 'en';
  setupFloatingBarAndDrawer();
  recalculateCustomRoute();
  updateAllSummaries();
  handleStripeReturnParams();
});

// Default dates
function initDateDefaults() {
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('step1-date');
  if (dateInput && !dateInput.value) {
    dateInput.value = today;
    dateInput.min = today;
    appState.pickupDate = today;
  }
  const returnInput = document.getElementById('step1-return-date');
  if (returnInput && !returnInput.value) {
    returnInput.value = today;
    returnInput.min = today;
    appState.returnDate = today;
  }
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
        if (parsed.distanceKm) appState.distanceKm = parsed.distanceKm;
        if (parsed.serviceType) appState.serviceType = parsed.serviceType;
      }
    }
  } catch (e) {
    console.warn('Session restoration skipped:', e);
  }
}

// URL Parameter Hydration with Affirmative Preselection
function hydrateBookingFromUrl() {
  const params = new URLSearchParams(window.location.search);
  let preselectedNote = '';

  // 1. Service param
  const serviceParam = params.get('service');
  if (serviceParam) {
    const sKey = serviceParam.toUpperCase().replace('-', '_');
    if (['ONE_WAY', 'RETURN', 'TOUR', 'HOURLY'].includes(sKey)) {
      appState.serviceType = sKey;
      if (sKey === 'HOURLY') {
        appState.tourHours = parseInt(params.get('hours')) || 4;
        preselectedNote = `Hourly As-Directed Driver: ${appState.tourHours} Hours Pre-selected.`;
      }
      const optBtn = document.querySelector(`.service-opt-btn[data-val="${sKey}"]`);
      if (optBtn) optBtn.click();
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
  const vehParam = params.get('vehicle');
  if (vehParam) {
    const key = vehParam.toUpperCase().replace('-', '_');
    if (VEHICLE_META[key]) {
      appState.vehicleCategory = key;
      const meta = VEHICLE_META[key];
      preselectedNote = `Vehicle Pre-selected: ${meta.name}. You can change this at any time.`;
      if (key === 'E_CLASS' && appState.passengerCount > 3) {
        appState.passengerCount = 3;
        if (appState.largeLuggageCount > 2) appState.largeLuggageCount = 2;
      }
    }
  }

  // 3. Tour param
  const tourParam = params.get('tour');
  if (tourParam && TOURS_DB[tourParam.toLowerCase()]) {
    appState.serviceType = 'TOUR';
    appState.tourKey = tourParam.toLowerCase();
    const tour = TOURS_DB[appState.tourKey];
    preselectedNote = `Tour Pre-selected: ${tour.title} (€${tour.price.toFixed(2)}). You can customize your schedule or change services at any time.`;
    const optBtn = document.querySelector('.service-opt-btn[data-val="TOUR"]');
    if (optBtn) optBtn.click();
    const tourSelect = document.getElementById('step1-tour-select');
    if (tourSelect) tourSelect.value = appState.tourKey;
    const transferFields = document.getElementById('step1-transfer-fields');
    const tourFields = document.getElementById('step1-tour-fields');
    const returnBox = document.getElementById('step1-return-box');
    if (transferFields) transferFields.classList.add('hidden');
    if (tourFields) tourFields.classList.remove('hidden');
    if (returnBox) returnBox.classList.add('hidden');
  }

  // 4. Pickup and Dropoff (with optional coordinates from Hero Bar)
  const pickupParam = params.get('pickup') || params.get('origin');
  const dropoffParam = params.get('dropoff') || params.get('dest');
  const plat = parseFloat(params.get('plat'));
  const plng = parseFloat(params.get('plng'));
  const dlat = parseFloat(params.get('dlat'));
  const dlng = parseFloat(params.get('dlng'));
  const kmParam = parseFloat(params.get('km'));
  if (pickupParam) {
    appState.pickupAddress = pickupParam;
    const knownP = window.PETRANS_LOCATIONS?.matchKnownPlace(pickupParam);
    appState.pickupLoc = !isNaN(plat) && !isNaN(plng)
      ? { label: pickupParam, lat: plat, lng: plng, source: 'prefill' }
      : (knownP || { label: pickupParam, lat: null, lng: null, source: 'typed' });
    const pInput = document.getElementById('step1-pickup');
    if (pInput) pInput.value = pickupParam;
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
  if (!isNaN(paxParam) && paxParam >= 1 && paxParam <= 8) {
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

  if (preselectedNote) {
    showPreselectionBanner(preselectedNote);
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

  // Fallback if pricing-config.js is not loaded
  const MIN_FARE = 45.0; // Mandatory base floor
  const VEHICLE_RATES = {
    'E_CLASS': 2.50,
    'V_CLASS': 2.60,
    'VITO':    2.60
  };

  const ratePerKm = VEHICLE_RATES[vehicleCategory] || 2.60;
  let baseFare = 0;
  let stopsFee = (stopsCount || 0) * 20.0;
  let overtimeFee = 0;
  let discountAmount = 0;
  let grossTotal = 0;

  if (serviceType === 'TOUR') {
    if (tourKey === 'salzburg-city') {
      const cityHours = Math.max(3, parseFloat(tourHours) || 3);
      baseFare = cityHours * 70.0;
      grossTotal = baseFare;
    } else {
      const tour = TOURS_DB[tourKey] || TOURS_DB['hallstatt'];
      baseFare = tour.price;
      if (tourHours > 8) {
        overtimeFee = (tourHours - 8) * 50.0;
      }
      grossTotal = baseFare + overtimeFee;
    }
  } else {
    const raw = distanceKm * ratePerKm;
    if (raw < MIN_FARE) {
      baseFare = MIN_FARE;
    } else if (distanceKm > 150) {
      baseFare = (150 * ratePerKm) + ((distanceKm - 150) * 2.20);
    } else {
      baseFare = raw;
    }

    const oneWay = baseFare + stopsFee;

    if (serviceType === 'RETURN') {
      const returnLeg = oneWay * 0.95; // 5% return discount
      discountAmount = oneWay - returnLeg;
      grossTotal = oneWay + returnLeg;
    } else {
      grossTotal = oneWay;
    }
  }

  grossTotal = Math.round(grossTotal * 100) / 100;
  const netTotal = Math.round((grossTotal / 1.20) * 100) / 100;
  const vatAmount = Math.round((grossTotal - netTotal) * 100) / 100;

  return {
    grossTotal,
    netTotal,
    vatAmount,
    baseFare: Math.round(baseFare * 100) / 100,
    stopsFee,
    overtimeFee,
    discountAmount: Math.round(discountAmount * 100) / 100,
    ratePerKm
  };
}

// Event Listeners for Stepper
function setupBookingEventListeners() {
  // Stepper Service Type Buttons (Stage 1)
  document.querySelectorAll('.service-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.service-opt-btn').forEach(b => {
        b.classList.remove('active', 'border-gold', 'bg-gold/15', 'text-gold');
        b.classList.add('border-slate-700', 'bg-midnight', 'text-slate-300');
      });
      btn.classList.add('active', 'border-gold', 'bg-gold/15', 'text-gold');
      btn.classList.remove('border-slate-700', 'bg-midnight', 'text-slate-300');

      const val = btn.getAttribute('data-val');
      appState.serviceType = val;

      const transferFields = document.getElementById('step1-transfer-fields');
      const tourFields = document.getElementById('step1-tour-fields');
      const returnBox = document.getElementById('step1-return-box');

      if (val === 'TOUR') {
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
      updateAllSummaries();
    });
  }

  // Date & Time change listeners
  const step1Date = document.getElementById('step1-date');
  const step1Time = document.getElementById('step1-time');
  const step1Flight = document.getElementById('step1-flight');
  if (step1Date) {
    step1Date.addEventListener('change', (e) => {
      appState.pickupDate = e.target.value;
      updateAllSummaries();
    });
  }
  if (step1Time) {
    step1Time.addEventListener('change', (e) => {
      appState.pickupTime = e.target.value;
      updateAllSummaries();
    });
  }
  if (step1Flight) {
    step1Flight.addEventListener('input', (e) => {
      appState.flightNumber = e.target.value.trim();
      updateAllSummaries();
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
    syncNotesCount();
  }

  // Vehicle Selection Cards in Stage 2
  document.querySelectorAll('.vehicle-card').forEach(card => {
    card.addEventListener('click', () => {
      const veh = card.getAttribute('data-veh');
      appState.vehicleCategory = veh;
      syncVehicleCardSelection();
      checkCapacityWarning();
      updateAllSummaries();
    });
  });

  // Hospitality Options in Stage 3
  document.querySelectorAll('.water-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.water-opt-btn').forEach(b => {
        b.classList.remove('active', 'border-gold', 'bg-gold/15', 'text-gold');
        b.classList.add('border-slate-700', 'bg-midnight', 'text-slate-300');
      });
      btn.classList.add('active', 'border-gold', 'bg-gold/15', 'text-gold');
      btn.classList.remove('border-slate-700', 'bg-midnight', 'text-slate-300');
      appState.hospitality.water = btn.getAttribute('data-water');
      saveBookingDraft();
    });
  });

  // Payment Option Cards
  document.querySelectorAll('.payment-option-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.payment-option-card').forEach(c => {
        c.classList.remove('active', 'border-gold', 'bg-gold/10', 'border-emerald-500/70', 'bg-emerald-500/10', 'shadow-sm', 'shadow-emerald-950/40');
        c.classList.add('border-slate-700', 'bg-midnight');
      });
      const radio = card.querySelector('input[type="radio"]');
      const isCash = radio && radio.value === 'PAY_TO_DRIVER_CASH';
      card.classList.add('active', ...(isCash ? ['border-emerald-500/70', 'bg-emerald-500/10', 'shadow-sm', 'shadow-emerald-950/40'] : ['border-gold', 'bg-gold/10']));
      card.classList.remove('border-slate-700', 'bg-midnight');
      if (radio) {
        radio.checked = true;
        appState.paymentMethod = radio.value;
        if (radio.value === 'PAY_TO_DRIVER_CASH') {
          hideStripePaymentPanel();
        }
        updateStep3CtaLabel();
        updateAllSummaries();
      }
    });
  });

  const stripeConfirmBtn = document.getElementById('btn-stripe-confirm');
  if (stripeConfirmBtn) {
    stripeConfirmBtn.addEventListener('click', confirmEmbeddedStripePayment);
  }
  const stripeSwitchCashBtn = document.getElementById('btn-stripe-switch-cash');
  if (stripeSwitchCashBtn) {
    stripeSwitchCashBtn.addEventListener('click', () => {
      const cashCard = document.querySelector('input[name="payment-method"][value="PAY_TO_DRIVER_CASH"]')?.closest('.payment-option-card');
      if (cashCard) cashCard.click();
      hideStripePaymentPanel();
    });
  }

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
      if (check) {
        check.setAttribute('icon', 'lucide:check-circle');
        check.className = 'text-gold veh-check';
      }
    } else {
      card.classList.remove('active', 'border-gold', 'bg-gold/10');
      card.classList.add('border-slate-700', 'bg-midnight');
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
  if (step < 1 || step > 4) return;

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
  if (step >= 2 && appState.currentStep === 1) {
    if (appState.serviceType !== 'TOUR') {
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

      // Geocode free-text locations that were not picked from suggestions/map
      const nextBtn = document.getElementById('btn-step-next');
      if (nextBtn) nextBtn.disabled = true;
      try {
        if (window.PETRANS_LOCATIONS) {
          if (!appState.pickupLoc || appState.pickupLoc.label !== pickup || appState.pickupLoc.lat == null) {
            const gPick = await window.PETRANS_LOCATIONS.geocodeTopResult(pickup);
            if (gPick) appState.pickupLoc = gPick;
          }
          if (!appState.dropoffLoc || appState.dropoffLoc.label !== dropoff || appState.dropoffLoc.lat == null) {
            const gDrop = await window.PETRANS_LOCATIONS.geocodeTopResult(dropoff);
            if (gDrop) appState.dropoffLoc = gDrop;
          }
          await recalculateCustomRoute();
        }
      } finally {
        if (nextBtn) nextBtn.disabled = false;
      }

      const info = resolveRouteInfo(pickup, dropoff);
      if (info && (!appState.pickupLoc?.lat || !appState.dropoffLoc?.lat)) {
        appState.distanceKm = info.distance;
        appState.durationText = info.duration;
      }
    }

    const date = document.getElementById('step1-date')?.value;
    if (!date) {
      showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errSelectDate') : 'Please select a pickup date.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    if (date < today) {
      showStep1Err(window.PETRANS_I18N ? window.PETRANS_I18N.t('errPastDate') : 'Pickup date cannot be in the past.');
      return;
    }
    appState.pickupDate = date;
    appState.pickupTime = document.getElementById('step1-time')?.value || '10:00';
    appState.flightNumber = document.getElementById('step1-flight')?.value.trim() || '';
    if (appState.serviceType === 'RETURN') {
      appState.returnDate = document.getElementById('step1-return-date')?.value || '';
      appState.returnTime = document.getElementById('step1-return-time')?.value || '10:00';
    }
  }

  // Validation before leaving Step 2 -> Step 3
  if (step === 3) {
    updateHospitalityVisibility();
    checkAndApplySavedCustomer();
    if (appState.currentStep === 2) {
      if (appState.vehicleCategory === 'E_CLASS' && (appState.passengerCount > 3 || appState.largeLuggageCount > 2)) {
        alert('Mercedes-Benz E-Class is capped at max 3 passengers and 2 large suitcases. Please adjust party size or choose V-Class / Vito / Renault.');
        return;
      }
      if (appState.vehicleCategory === 'V_CLASS' && (appState.passengerCount > 6 || appState.largeLuggageCount > 6)) {
        alert('Mercedes-Benz V-Class is capped at max 6 passengers and 6 large suitcases. Please choose Vito or Renault for up to 8 guests.');
        return;
      }
    }
  }

  const previousStep = appState.currentStep;

  for (let i = 1; i <= 4; i++) {
    const pane = document.getElementById(`step-pane-${i}`);
    if (pane) {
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
    const s = parseInt(ind.getAttribute('data-step'), 10);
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
    window.history.pushState({ stage: step }, '', '#step-' + step);
  }
  appState.currentStep = step;
  saveBookingDraft();
  updateAllSummaries();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateAndSubmitStep3() {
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
  if (errBox) errBox.classList.add('hidden');

  const name = document.getElementById('cust-name')?.value.trim();
  const email = document.getElementById('cust-email')?.value.trim();
  const cc = document.getElementById('cust-phone-cc')?.value || '';
  const phoneRaw = document.getElementById('cust-phone')?.value.trim() || '';
  const fullPhone = phoneRaw.startsWith('+') ? phoneRaw : `${cc} ${phoneRaw}`.trim();
  const digits = fullPhone.replace(/\D/g, '');

  if (!name || name.length < 2) {
    showErr(window.PETRANS_I18N ? window.PETRANS_I18N.t('errNameLen') : 'Please enter your full name (at least 2 characters).');
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    showErr(window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidEmail') : 'Please enter a valid email address.');
    return;
  }
  if (digits.length < 7) {
    showErr(window.PETRANS_I18N ? window.PETRANS_I18N.t('errInvalidPhone') : 'Please enter a valid mobile number (at least 7 digits).');
    return;
  }

  appState.customer.fullName = name;
  appState.customer.email = email;
  appState.customer.phoneNumber = fullPhone;
  const commRadio = document.querySelector('input[name="comm-channel"]:checked');
  if (commRadio) appState.customer.commChannel = commRadio.value;
  appState.customer.specialRequests = document.getElementById('cust-notes')?.value || '';
  appState.customer.companyName = document.getElementById('cust-company')?.value || '';
  appState.customer.taxNumber = document.getElementById('cust-tax')?.value || '';
  appState.customer.billingStreet = document.getElementById('cust-street')?.value || '';

  try {
    const customerProfile = {
      fullName: name,
      email,
      phoneNumber: fullPhone,
      preferredLanguage: appState.customer.language,
      companyName: appState.customer.companyName,
      taxNumber: appState.customer.taxNumber,
      billingStreet: appState.customer.billingStreet
    };
    localStorage.setItem('petrans_saved_customer', JSON.stringify(customerProfile));
    fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customerProfile)
    }).catch(() => {});
  } catch (e) {}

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
  if (appState.currentStep === 5) {
    updateStep5Summary();
  }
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

function saveBookingDraft() {
  try {
    localStorage.setItem('petrans-booking-draft', JSON.stringify(appState));
    sessionStorage.setItem('petrans_booking_state', JSON.stringify(appState));
  } catch (e) {}
}

function restoreBookingDraft() {
  try {
    const raw = localStorage.getItem('petrans-booking-draft');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    Object.assign(appState, saved, { currentStep: 1 });
    const pIn = document.getElementById('step1-pickup');
    const dIn = document.getElementById('step1-dropoff');
    const dtIn = document.getElementById('step1-date');
    const tmIn = document.getElementById('step1-time');
    if (pIn && appState.pickupAddress) pIn.value = appState.pickupAddress;
    if (dIn && appState.dropoffAddress) dIn.value = appState.dropoffAddress;
    if (dtIn && appState.pickupDate) dtIn.value = appState.pickupDate;
    if (tmIn && appState.pickupTime) tmIn.value = appState.pickupTime;
    const paxEl = document.getElementById('step2-pax-count');
    const lugEl = document.getElementById('step2-luggage-count');
    const cabEl = document.getElementById('step2-cabin-count');
    if (paxEl) paxEl.textContent = appState.passengerCount;
    if (lugEl) lugEl.textContent = appState.largeLuggageCount;
    if (cabEl) cabEl.textContent = appState.cabinBagsCount;
    syncVehicleCardSelection();
  } catch (e) {}
}

function setupCustomLocationFields() {
  if (!window.PETRANS_LOCATIONS) return;
  const pIn = document.getElementById('step1-pickup');
  const pList = document.getElementById('pickup-suggestions');
  const dIn = document.getElementById('step1-dropoff');
  const dList = document.getElementById('dropoff-suggestions');

  if (pIn && pList) {
    window.PETRANS_LOCATIONS.attachLocationAutocomplete(pIn, pList, (loc) => {
      appState.pickupAddress = loc.label;
      appState.pickupLoc = loc;
      recalculateCustomRoute();
    });
  }
  if (dIn && dList) {
    window.PETRANS_LOCATIONS.attachLocationAutocomplete(dIn, dList, (loc) => {
      appState.dropoffAddress = loc.label;
      appState.dropoffLoc = loc;
      recalculateCustomRoute();
    });
  }
}

async function recalculateCustomRoute() {
  if (appState.serviceType === 'TOUR') {
    updateAllSummaries();
    return;
  }
  if (window.PETRANS_LOCATIONS && appState.pickupLoc?.lat != null && appState.dropoffLoc?.lat != null) {
    const routed = await window.PETRANS_LOCATIONS.routeBetween(appState.pickupLoc, appState.dropoffLoc);
    if (routed) {
      appState.distanceKm = routed.distanceKm;
      appState.durationText = routed.durationText;
      appState.routeGeom = routed.geometry;
      appState.routeApprox = routed.approx;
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
    dropoffLoc: appState.dropoffLoc,
    routeGeom: appState.routeGeom,
    onConfirm: (loc) => {
      appState.pickupLoc = loc;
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

function buildBreakdownHtml(quote) {
  const t = window.PETRANS_I18N ? window.PETRANS_I18N.t : null;
  const lines = [];
  const baseLabel = appState.serviceType === 'TOUR'
    ? (TOURS_DB[appState.tourKey]?.title || (t ? t('tourLong') : 'Private Day Tour'))
    : (t ? t('baseDistance', appState.distanceKm) : `Base Distance (${appState.distanceKm} km)`);
  lines.push(`<div class="flex justify-between"><span>${baseLabel}</span><span class="font-mono text-snow">€${quote.baseFare.toFixed(2)}</span></div>`);
  if (appState.intermediateStops > 0) {
    lines.push(`<div class="flex justify-between"><span>${t ? t('stopsLabel', appState.intermediateStops) : `Intermediate Stops (${appState.intermediateStops})`}</span><span class="font-mono text-snow">€${quote.stopsFee.toFixed(2)}</span></div>`);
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
    const discLabel = appState.paymentMethod === 'PAY_TO_DRIVER_CASH'
      ? (t ? t('cashDiscLabel') : 'Cash Payment Discount (5%)')
      : (t ? t('returnDiscLabel') : 'Return Discount (5%)');
    lines.push(`<div class="flex justify-between text-emerald-400 font-semibold"><span>${discLabel}</span><span class="font-mono">-€${quote.discountAmount.toFixed(2)}</span></div>`);
  }
  return lines.join('');
}

function updateAllSummaries() {
  const quote = calculateClientPrice(
    appState.serviceType,
    appState.distanceKm,
    appState.intermediateStops,
    appState.vehicleCategory,
    appState.tourKey,
    appState.tourHours,
    appState.paymentMethod
  );
  appState.currentQuote = quote;

  const t = window.PETRANS_I18N ? window.PETRANS_I18N.t : null;
  const isDe = !!(window.PETRANS_I18N && window.PETRANS_I18N.getLang() === 'de');
  const deMeta = isDe ? window.PETRANS_I18N.FLEET_DE[appState.vehicleCategory] : null;
  const meta = VEHICLE_META[appState.vehicleCategory] || VEHICLE_META['V_CLASS'];
  const routeDisplay = appState.serviceType === 'TOUR'
    ? (TOURS_DB[appState.tourKey]?.title || (t ? t('tourLong') : '8-Hour Day Tour'))
    : `${appState.pickupAddress} → ${appState.dropoffAddress}`;
  const dateDisplay = formatFixedDateTime(appState.pickupDate, appState.pickupTime);
  const paxDisplay = `${appState.passengerCount} ${t ? t('paxWord') : 'Passengers'} • ${appState.largeLuggageCount} ${t ? t('largeWord') : 'Large'} • ${appState.cabinBagsCount} ${t ? t('cabinWord') : 'Cabin'}`;
  const breakdownHtml = buildBreakdownHtml(quote);
  const totalStr = `€${quote.grossTotal.toFixed(2)}`;

  // Step 1 Mini-Estimate
  const estLine = document.getElementById('step1-estimate-line');
  const estPrice = document.getElementById('step1-estimate-price');
  if (estLine) {
    const prefix = appState.routeApprox ? (t ? t('approxPrefix') : 'approx. ') : '';
    const aboutW = t ? t('aboutWord') : 'about';
    estLine.textContent = `${appState.dropoffAddress} • ${prefix}${appState.distanceKm} km · ${aboutW} ${appState.durationText}`;
  }
  if (estPrice) estPrice.textContent = totalStr;

  // Step 2 Per-Vehicle Live Prices
  document.querySelectorAll('[data-veh-price]').forEach((el) => {
    const cat = el.getAttribute('data-veh-price');
    const vQuote = calculateClientPrice(
      appState.serviceType,
      appState.distanceKm,
      appState.intermediateStops,
      cat,
      appState.tourKey,
      appState.tourHours,
      appState.paymentMethod
    );
    el.textContent = `€${vQuote.grossTotal.toFixed(2)}`;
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
  setTxt('sum-service-badge', appState.serviceType === 'TOUR' ? (t ? t('tourLong') : '8-Hour Private Day Tour') : appState.serviceType === 'RETURN' ? (t ? t('returnLong') : 'Return Journey (-5%)') : (t ? t('oneWayLong') : 'One-Way Driver Transfer'));
  setTxt('sum-vehicle-name', deMeta ? deMeta.name : meta.name);
  setTxt('sum-route', routeDisplay);
  setTxt('sum-datetime', dateDisplay);
  setTxt('sum-capacity', paxDisplay);
  setHtml('sum-breakdown-lines', breakdownHtml);
  setTxt('sum-gross-total', totalStr);

  const sumFlightRow = document.getElementById('sum-flight-row');
  const sumFlight = document.getElementById('sum-flight');
  if (appState.flightNumber) {
    if (sumFlightRow) sumFlightRow.classList.remove('hidden');
    if (sumFlight) sumFlight.textContent = appState.flightNumber;
  } else if (sumFlightRow) {
    sumFlightRow.classList.add('hidden');
  }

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
  }
  if (chevron) {
    chevron.setAttribute('icon', fields && !fields.classList.contains('hidden') ? 'lucide:chevron-up' : 'lucide:chevron-down');
  }
}

let stripeInstance = null;
let stripeElements = null;
let stripePaymentBookingRef = null;
let stripePaymentClientSecret = null;

function hideStripePaymentPanel() {
  const panel = document.getElementById('stripe-payment-panel');
  const nextBtn = document.getElementById('btn-step-next');
  const mobStickyBtn = document.getElementById('mobile-sticky-btn-label')?.closest('button');
  if (panel) panel.classList.add('hidden');
  if (nextBtn) nextBtn.classList.remove('hidden');
  if (mobStickyBtn) mobStickyBtn.classList.remove('hidden');
}

async function initEmbeddedStripePayment(bookingRef, grossTotal) {
  const panel = document.getElementById('stripe-payment-panel');
  const errBox = document.getElementById('stripe-payment-error');
  const errText = document.getElementById('stripe-payment-error-text');
  const badge = document.getElementById('stripe-amount-badge');
  const confirmBtnText = document.getElementById('btn-stripe-confirm-text');
  const nextBtn = document.getElementById('btn-step-next');
  const mobStickyBtn = document.getElementById('mobile-sticky-btn-label')?.closest('button');

  if (errBox) errBox.classList.add('hidden');
  if (badge) badge.textContent = `€${Number(grossTotal).toFixed(2)}`;
  if (confirmBtnText) {
    const i18n = window.PETRANS_I18N;
    confirmBtnText.textContent = (i18n && i18n.t('stripePayBtn', Number(grossTotal).toFixed(2))) || `Pay €${Number(grossTotal).toFixed(2)} & Confirm`;
  }

  const cfgRes = await fetch('/api/stripe/config');
  const cfg = await cfgRes.json();
  if (!cfg.configured || !cfg.publishableKey || typeof window.Stripe !== 'function') {
    // Fallback to simulated checkout if Stripe.js or publishable key unavailable
    const lang = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || 'en';
    const csRes = await fetch('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingReference: bookingRef, lang })
    });
    const csData = await csRes.json();
    if (csData.success && csData.url) {
      window.location.href = csData.url;
      return;
    }
    throw new Error(csData.error || 'Stripe configuration unavailable.');
  }

  const piRes = await fetch('/api/stripe/create-payment-intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bookingReference: bookingRef,
      tourKey: appState.tourKey,
      tourHours: appState.tourHours
    })
  });
  const piData = await piRes.json();
  if (!piData.success || !piData.clientSecret) {
    throw new Error(piData.error || 'Could not initialize Stripe payment.');
  }

  stripePaymentBookingRef = bookingRef;
  stripePaymentClientSecret = piData.clientSecret;

  const lang = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || 'en';
  if (!stripeInstance) {
    stripeInstance = window.Stripe(cfg.publishableKey, { locale: lang === 'de' ? 'de' : 'en' });
  }

  const mountEl = document.getElementById('stripe-payment-element');
  if (mountEl) mountEl.innerHTML = '';

  stripeElements = stripeInstance.elements({
    clientSecret: piData.clientSecret,
    appearance: {
      theme: 'night',
      variables: {
        colorPrimary: '#C5A059',
        colorBackground: '#0B0F19',
        colorText: '#F8FAFC',
        colorDanger: '#FB7185',
        borderRadius: '10px'
      }
    }
  });

  const paymentElement = stripeElements.create('payment', {
    defaultValues: {
      billingDetails: {
        name: appState.customer.fullName || '',
        email: appState.customer.email || '',
        phone: appState.customer.phoneNumber || ''
      }
    }
  });
  paymentElement.mount('#stripe-payment-element');

  if (panel) {
    panel.classList.remove('hidden');
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (nextBtn) nextBtn.classList.add('hidden');
  if (mobStickyBtn) mobStickyBtn.classList.add('hidden');
}

async function confirmEmbeddedStripePayment() {
  if (!stripeInstance || !stripeElements) return;
  const btn = document.getElementById('btn-stripe-confirm');
  const btnText = document.getElementById('btn-stripe-confirm-text');
  const errBox = document.getElementById('stripe-payment-error');
  const errText = document.getElementById('stripe-payment-error-text');
  const i18n = window.PETRANS_I18N;
  const origLabel = btnText ? btnText.textContent : '';

  if (errBox) errBox.classList.add('hidden');
  if (btn) btn.disabled = true;
  if (btnText) btnText.textContent = (i18n && i18n.t('stripeProcessing')) || 'Processing payment...';

  const isDe = (i18n && i18n.getLang() === 'de');
  const returnUrl = `${window.location.origin}${isDe ? '/de/booking.html' : '/booking.html'}?stripe_return=1&ref=${encodeURIComponent(stripePaymentBookingRef || '')}`;

  const { error } = await stripeInstance.confirmPayment({
    elements: stripeElements,
    confirmParams: {
      return_url: returnUrl,
      payment_method_data: {
        billing_details: {
          name: appState.customer.fullName || 'Guest',
          email: appState.customer.email || '',
          phone: appState.customer.phoneNumber || ''
        }
      }
    }
  });

  // If confirmPayment returns without redirecting, an error occurred (e.g. card declined)
  if (error) {
    if (errText) errText.textContent = error.message || 'Card payment could not be completed. Please try another card or switch to Cash.';
    if (errBox) errBox.classList.remove('hidden');
    if (btn) btn.disabled = false;
    if (btnText) btnText.textContent = origLabel;
  }
}

// Stage 6: Booking Submission & Status Confirmation
async function submitBooking() {
  const quote = calculateClientPrice(
    appState.serviceType,
    appState.distanceKm,
    appState.intermediateStops,
    appState.vehicleCategory,
    appState.tourKey,
    appState.tourHours,
    appState.paymentMethod
  );

  const payload = {
    serviceType: appState.serviceType,
    pickupAddress: appState.pickupAddress,
    dropoffAddress: appState.dropoffAddress,
    distanceKm: appState.distanceKm,
    intermediateStopsCount: appState.intermediateStops,
    tourKey: appState.tourKey,
    tourHours: appState.tourHours,
    pickupDateTime: `${appState.pickupDate}T${appState.pickupTime}:00`,
    flightNumber: appState.flightNumber,
    returnDateTime: appState.serviceType === 'RETURN' ? `${appState.returnDate}T${appState.returnTime}:00` : null,
    vehicleCategory: appState.vehicleCategory,
    passengerCount: appState.passengerCount,
    largeLuggageCount: appState.largeLuggageCount,
    cabinBagsCount: appState.cabinBagsCount,
    childSeatsCount: (appState.childSeats.baby || 0) + (appState.childSeats.child || 0),
    boosterSeatsCount: appState.childSeats.booster || 0,
    skiEquipmentCount: appState.skiEquipment || 0,
    specialRequests: appState.customer.specialRequests,
    customer: appState.customer,
    paymentMethod: appState.paymentMethod
  };

  try {
    if (appState.paymentMethod === 'STRIPE_ONLINE') {
      let bookingRef = stripePaymentBookingRef;
      if (!bookingRef) {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!data.success || !data.booking) {
          alert(`Booking Submission Alert: ${data.error || 'Could not register booking.'}`);
          return;
        }
        bookingRef = data.booking.reference;
      }
      await initEmbeddedStripePayment(bookingRef, quote.grossTotal);
      return;
    }

    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success) {
      renderConfirmationView(data.booking, quote.grossTotal);
      goToStep(4);
    } else {
      alert(`Booking Submission Alert: ${data.error}`);
    }
  } catch (err) {
    alert(`Could not submit reservation. Please contact dispatch via WhatsApp at +43 660 1640064. Error: ${err.message}`);
  }
}

function renderConfirmationView(booking, overrideTotal = null) {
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
    ? (TOURS_DB[appState.tourKey]?.title || booking.pricing?.appliedRules?.[0] || '8-Hour Private Day Tour')
    : `${booking.pickupAddress || appState.pickupAddress} → ${booking.dropoffAddress || appState.dropoffAddress}`;
  const totalAmount = overrideTotal != null ? overrideTotal : Number(booking.pricing?.grossTotal || 0);

  if (confRef) confRef.textContent = booking.reference;
  if (confRoute) confRoute.textContent = routeDisplay;
  if (confDateTime) {
    const dtParts = (booking.pickupDateTime || '').split('T');
    confDateTime.textContent = formatFixedDateTime(dtParts[0] || appState.pickupDate, (dtParts[1] || '').slice(0, 5) || appState.pickupTime);
  }
  if (confVehicle) confVehicle.textContent = meta.name;
  if (confTotal) confTotal.textContent = `€${totalAmount.toFixed(2)}`;

  if (confPayRow && confPayBadge) {
    if (booking.paymentStatus === 'PAID' || booking.paymentStatus === 'PAID_TEST_MODE') {
      confPayRow.classList.remove('hidden');
      const i18n = window.PETRANS_I18N;
      confPayBadge.textContent = booking.paymentStatus === 'PAID'
        ? ((i18n && i18n.t('stripeLivePaidBadge')) || 'Paid Online (Stripe)')
        : ((i18n && i18n.t('stripePaidBadge')) || 'Paid Online (Stripe Test Mode)');
    } else {
      confPayRow.classList.add('hidden');
    }
  }

  const waText = encodeURIComponent(
    `Hello Omer, I have submitted booking request ${booking.reference} for ${routeDisplay}. Vehicle: ${meta.name}. Total: €${totalAmount.toFixed(2)}.`
  );
  if (confWaBtn) confWaBtn.href = `https://wa.me/436601640064?text=${waText}`;
}

async function handleStripeReturnParams() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  const piId = params.get('payment_intent');

  if (params.get('stripe_return') === '1' && (piId || ref)) {
    try {
      const res = await fetch(`/api/stripe/payment-intent-status?payment_intent=${encodeURIComponent(piId || '')}&ref=${encodeURIComponent(ref || '')}`);
      const data = await res.json();
      if (data.success && data.intentStatus === 'succeeded' && data.booking) {
        renderConfirmationView(data.booking);
        goToStep(4, false);
        return;
      }
      goToStep(3, false);
      const errBox = document.getElementById('step3-error');
      const errText = document.getElementById('step3-error-text');
      if (errBox && errText) {
        errText.textContent = data.lastPaymentError || ((window.PETRANS_I18N && window.PETRANS_I18N.t('stripeCanceledMsg')) || 'Payment could not be completed. Please retry or switch to Cash.');
        errBox.classList.remove('hidden');
      }
    } catch (e) {}
    return;
  }

  if (params.get('stripe_success') === '1' && ref) {
    try {
      const sid = params.get('session_id') || '';
      const res = await fetch(`/api/stripe/session-status?ref=${encodeURIComponent(ref)}&session_id=${encodeURIComponent(sid)}`);
      const data = await res.json();
      if (data.success && data.booking) {
        renderConfirmationView(data.booking);
        goToStep(4, false);
      }
    } catch (e) {}
  } else if (params.get('stripe_canceled') === '1') {
    goToStep(3, false);
    const errBox = document.getElementById('step3-error');
    const errText = document.getElementById('step3-error-text');
    if (errBox && errText) {
      errText.textContent = (window.PETRANS_I18N && window.PETRANS_I18N.t('stripeCanceledMsg')) || 'Online payment was canceled. You can retry Stripe or choose Cash to Driver (-5%).';
      errBox.classList.remove('hidden');
    }
  }
}

function resetBookingEngine() {
  appState.currentStep = 1;
  try {
    sessionStorage.removeItem('petrans_booking_state');
    localStorage.removeItem('petrans-booking-draft');
  } catch (e) {}
  goToStep(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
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

// Returning Customer Auto-Persistence and Autofill
function checkAndApplySavedCustomer() {
  try {
    const raw = localStorage.getItem('petrans_saved_customer');
    if (!raw) return;
    const profile = JSON.parse(raw);
    if (!profile || typeof profile !== 'object') return;

    const nameInput = document.getElementById('cust-name');
    const emailInput = document.getElementById('cust-email');
    const phoneInput = document.getElementById('cust-phone');
    const langSelect = document.getElementById('cust-lang');
    const companyInput = document.getElementById('cust-company');
    const taxInput = document.getElementById('cust-tax');
    const streetInput = document.getElementById('cust-street');

    if (nameInput && !nameInput.value && profile.fullName) nameInput.value = profile.fullName;
    if (emailInput && !emailInput.value && profile.email) emailInput.value = profile.email;
    if (phoneInput && !phoneInput.value && profile.phoneNumber) phoneInput.value = profile.phoneNumber;
    if (langSelect && profile.preferredLanguage) langSelect.value = profile.preferredLanguage;
    if (companyInput && !companyInput.value && profile.companyName) companyInput.value = profile.companyName;
    if (taxInput && !taxInput.value && profile.taxNumber) taxInput.value = profile.taxNumber;
    if (streetInput && !streetInput.value && profile.billingStreet) streetInput.value = profile.billingStreet;

    const banner = document.getElementById('returning-customer-banner');
    const nameSpan = document.getElementById('returning-customer-name');
    if (banner) {
      banner.classList.remove('hidden');
      if (nameSpan && profile.fullName) {
        nameSpan.textContent = `Welcome back, ${profile.fullName}!`;
      }
    }
  } catch (e) {
    console.warn('Customer profile autofill skipped:', e);
  }
}

function clearSavedCustomerProfile() {
  try {
    localStorage.removeItem('petrans_saved_customer');
    const ids = ['cust-name', 'cust-email', 'cust-phone', 'cust-company', 'cust-tax', 'cust-street'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const banner = document.getElementById('returning-customer-banner');
    if (banner) banner.classList.add('hidden');
  } catch (e) {}
}

function setupCustomerLookup() {
  const emailInput = document.getElementById('cust-email');
  const phoneInput = document.getElementById('cust-phone');

  const handleLookup = async (query) => {
    if (!query || query.length < 5) return;
    try {
      const res = await fetch(`/api/customers/lookup?query=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data && data.found && data.customer) {
        const c = data.customer;
        const nameInput = document.getElementById('cust-name');
        const langSelect = document.getElementById('cust-lang');
        const companyInput = document.getElementById('cust-company');
        const taxInput = document.getElementById('cust-tax');
        const streetInput = document.getElementById('cust-street');

        if (nameInput && !nameInput.value && c.fullName) nameInput.value = c.fullName;
        if (langSelect && c.preferredLanguage) langSelect.value = c.preferredLanguage;
        if (companyInput && !companyInput.value && c.companyName) companyInput.value = c.companyName;
        if (taxInput && !taxInput.value && c.taxNumber) taxInput.value = c.taxNumber;
        if (streetInput && !streetInput.value && c.billingStreet) streetInput.value = c.billingStreet;

        const banner = document.getElementById('returning-customer-banner');
        const nameSpan = document.getElementById('returning-customer-name');
        if (banner) {
          banner.classList.remove('hidden');
          if (nameSpan) nameSpan.textContent = `Welcome back, ${c.fullName || 'Valued Client'}!`;
        }
        localStorage.setItem('petrans_saved_customer', JSON.stringify(c));
      }
    } catch (e) {}
  };

  if (emailInput) {
    emailInput.addEventListener('blur', () => handleLookup(emailInput.value));
  }
  if (phoneInput) {
    phoneInput.addEventListener('blur', () => handleLookup(phoneInput.value));
  }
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

  if (chatToggle && chatWindow) {
    chatToggle.addEventListener("click", () => chatWindow.classList.toggle("hidden"));
  }
  if (chatClose && chatWindow) {
    chatClose.addEventListener("click", () => chatWindow.classList.add("hidden"));
  }

  const chatSend = document.getElementById("ai-chat-send");
  const chatInput = document.getElementById("ai-chat-input");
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
        a.textContent = "WhatsApp Omer Farooq";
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
      title.className = "text-xs font-bold text-snow truncate";
      title.textContent = card.title || "";
      info.appendChild(title);

      if (card.subtitle) {
        const sub = document.createElement("div");
        sub.className = "text-[10px] text-slate-400 truncate";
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

  if (data.bookingConfirmation) {
    const bc = data.bookingConfirmation;
    const confCard = document.createElement("div");
    confCard.className = "mr-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-3 space-y-1.5 text-xs";

    const hdr = document.createElement("div");
    hdr.className = "flex items-center justify-between gap-2 border-b border-emerald-500/20 pb-1.5";
    const badge = document.createElement("span");
    badge.className = "text-emerald-400 font-bold uppercase tracking-wider text-[10px]";
    badge.textContent = `Booking ${bc.status || "CONFIRMED"}`;
    const ref = document.createElement("span");
    ref.className = "font-mono font-bold text-gold text-[11px]";
    ref.textContent = bc.reference || "";
    hdr.appendChild(badge);
    hdr.appendChild(ref);
    confCard.appendChild(hdr);

    const rows = [
      ["Guest", bc.customerName],
      ["Route", `${bc.pickupAddress} -> ${bc.dropoffAddress}`],
      ["Vehicle", `${bc.vehicleCategory} (${bc.passengerCount} pax)`],
      ["Date/Time", bc.pickupDateTime],
      ["Fixed Fare", `EUR ${Number(bc.totalEur || 0).toFixed(2)}`]
    ];
    rows.forEach(([k, v]) => {
      if (!v) return;
      const r = document.createElement("div");
      r.className = "flex justify-between gap-2 text-[11px]";
      const kl = document.createElement("span");
      kl.className = "text-slate-400";
      kl.textContent = k;
      const vl = document.createElement("span");
      vl.className = k === "Fixed Fare" ? "text-gold font-bold font-mono text-right" : "text-snow font-medium text-right";
      vl.textContent = String(v);
      r.appendChild(kl);
      r.appendChild(vl);
      confCard.appendChild(r);
    });
    msgContainer.appendChild(confCard);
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

  const currentLang = (window.PETRANS_I18N && window.PETRANS_I18N.getLang()) || (appState && appState.customer && appState.customer.language) || "en";
  const historyPayload = aiChatHistory.slice(-10);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, lang: currentLang, history: historyPayload })
    });

    const data = await res.json();
    typingDiv.remove();

    const replyText = data.reply || "Thank you for reaching PETRANS. Omer Farooq will assist you promptly.";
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
    errDiv.textContent = "Could not reach AI Concierge. Please contact +43 660 1640064 directly.";
    msgContainer.appendChild(errDiv);
  }
}

window.sendAiQuick = function(text) {
  sendAiMessage(text);
};
