// PETRANS Taxi & Tour Salzburg — Bilingual Runtime Layer (EN / DE) & SEO Route Switcher
// Zero Unicode emojis policy compliant.

(function (global) {
  'use strict';

  function getLang() {
    if (typeof window !== 'undefined' && window.location && window.location.pathname.startsWith('/de')) {
      return 'de';
    }
    if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'de') {
      return 'de';
    }
    return 'en';
  }

  function bookingUrl() {
    return getLang() === 'de' ? '/de/booking.html' : '/booking.html';
  }

  function switchLanguageUrl(targetLang) {
    const clean = targetLang === 'de' ? 'de' : 'en';
    try {
      localStorage.setItem('petrans_lang', clean);
    } catch (e) {}

    let p = (window.location && window.location.pathname) || '/';
    const search = (window.location && window.location.search) || '';
    const hash = (window.location && window.location.hash) || '';

    if (clean === 'de') {
      if (p === '/' || p === '/index.html') return `/de/${search}${hash}`;
      if (p.startsWith('/de/') || p === '/de') return `${p}${search}${hash}`;
      return `/de${p}${search}${hash}`;
    } else {
      if (p === '/de' || p === '/de/' || p === '/de/index.html') return `/${search}${hash}`;
      if (p.startsWith('/de/')) return `${p.slice(3)}${search}${hash}`;
      return `${p}${search}${hash}`;
    }
  }

  const STRINGS = {
    en: {
      searchingAddr: 'Searching addresses...',
      searchUnavailable: 'Address search is unavailable. Use a shortcut or pin the location on the map.',
      noSuggestMatch: 'No exact match found. Keep typing or use <strong>Pin on map</strong>.',
      pinMapModalErr: 'Map could not be loaded right now. Please type your address or select a quick destination.',
      pinModalDefaultTitle: 'Pin Location on Map',
      pinModalSub: 'Tap anywhere on the map or drag the pin to set exact spot',
      myLocation: 'My Location',
      closeMap: 'Close Map',
      selectedCoords: 'Selected Coordinates',
      useThisLocation: 'Use This Location',
      findingAddress: 'Finding address...',
      pinReverseUnavailable: 'We could not find a readable address for this pin. The selected map coordinates will be used for routing.',
      pinPickupTitle: 'Pin Pickup Location',
      pinDropoffTitle: 'Pin Destination Location',
      pickupWord: 'Pickup',
      dropoffWord: 'Drop-off',
      errInvalidPickup: 'Please enter a valid pickup location.',
      errInvalidDropoff: 'Please enter a valid destination.',
      errPastDate: 'Pickup date cannot be in the past.',
      expiredDraftDate: 'Your saved pickup or return time has passed. Choose a new future date and time before continuing.',
      errSelectDate: 'Please select a pickup date.',
      errNameLen: 'Please enter your full name (at least 2 characters).',
      errInvalidEmail: 'Please enter a valid email address.',
      errInvalidPhone: 'Please enter a valid mobile number (at least 7 digits).',
      stepNames: { 1: 'Your Trip', 2: 'Choose Vehicle', 3: 'Details & Review', 4: 'Confirmation' },
      stepOf3: (n) => `Step ${n} of 3`,
      confirmed: 'Pending owner confirmation',
      confirmBooking: 'Confirm Booking',
      continueBtn: 'Continue',
      payOnlineBtn: 'Pay Online (Stripe)',
      stripePaidBadge: 'Paid Online (Stripe Test Mode)',
      stripeLivePaidBadge: 'Paid Online (Stripe)',
      stripeCanceledMsg: 'Online payment was canceled. You can retry Stripe or choose Cash to Driver (-5%).',
      stripePayBtn: (amt) => `Pay €${amt} & Confirm`,
      stripeProcessing: 'Processing payment...',
      locSecPickup: 'Popular Pickup Locations',
      locSecTransfer: 'Popular Destinations',
      locSecTour: 'Tour Destinations',
      locSecSearch: 'Matching Addresses',
      locBadgePickup: 'Pickup',
      locBadgeTransfer: 'Transfer',
      locBadgeTour: 'Tour',
      charsLeft: (n) => `${n} characters left`,
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      selectDate: 'Select Date',
      approxPrefix: 'approx. ',
      aboutWord: 'about',
      paxWord: 'Passengers',
      largeWord: 'Large',
      cabinWord: 'Cabin',
      baseDistance: (km) => `Base Distance (${km} km)`,
      stopsLabel: (n) => `Intermediate Stops (${n})`,
      seatsLabel: (n) => `Child / Booster Seats (${n})`,
      skiLabel: (n) => `Ski / Snowboard Gear (${n})`,
      freeWord: 'Free',
      vatIncluded: 'Tolls, Vignette & 20% VAT',
      includedWord: 'Included',
      cashDiscLabel: 'Cash Payment Discount (5%)',
      returnDiscLabel: 'Return Discount (5%)',
      oneWayShort: 'One-Way',
      returnShort: 'Return (-5%)',
      tourShort: 'Day Tour',
      oneWayLong: 'One-Way Transfer',
      returnLong: 'Return Journey (-5%)',
      tourLong: '8-Hour Private Day Tour',
      mandFloorPrefix: 'Mandatory Base Floor: €',
      fixedFareWord: 'Fixed Fare',
      aiThinking: 'Concierge is typing...',
      aiErrFallback: 'We experienced a brief network interruption. Please WhatsApp us directly at +43 660 1640064.',
      bookHeroBtn: 'Book Transfer',
      tourHeroBtn: 'Book This Tour'
    },
    de: {
      searchingAddr: 'Adressen werden gesucht...',
      searchUnavailable: 'Die Adresssuche ist nicht verfügbar. Nutzen Sie die Schnellwahl oder markieren Sie den Ort auf der Karte.',
      noSuggestMatch: 'Kein genauer Treffer. Bitte weiterschreiben oder <strong>Auf Karte markieren</strong> nutzen.',
      pinMapModalErr: 'Karte konnte nicht geladen werden. Bitte Adresse eingeben oder Schnellziel wählen.',
      pinModalDefaultTitle: 'Standort auf der Karte markieren',
      pinModalSub: 'Tippen Sie auf die Karte oder ziehen Sie die Stecknadel auf den genauen Punkt',
      myLocation: 'Mein Standort',
      closeMap: 'Karte schließen',
      selectedCoords: 'Gewählte Koordinaten',
      useThisLocation: 'Diesen Ort verwenden',
      findingAddress: 'Adresse wird gesucht...',
      pinReverseUnavailable: 'Für diese Markierung wurde keine lesbare Adresse gefunden. Die ausgewählten Kartenkoordinaten werden für die Route verwendet.',
      pinPickupTitle: 'Abholort auf Karte wählen',
      pinDropoffTitle: 'Zielort auf Karte wählen',
      pickupWord: 'Abholung',
      dropoffWord: 'Zielort',
      errInvalidPickup: 'Bitte geben Sie einen gültigen Abholort ein.',
      errInvalidDropoff: 'Bitte geben Sie ein gültiges Reiseziel ein.',
      errPastDate: 'Das Abholdatum darf nicht in der Vergangenheit liegen.',
      expiredDraftDate: 'Die gespeicherte Abhol- oder Rückfahrzeit ist vergangen. Bitte wählen Sie vor dem Fortfahren ein neues zukünftiges Datum und eine neue Uhrzeit.',
      errSelectDate: 'Bitte wählen Sie ein Abholdatum aus.',
      errNameLen: 'Bitte geben Sie Ihren vollständigen Namen ein (mind. 2 Zeichen).',
      errInvalidEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      errInvalidPhone: 'Bitte geben Sie eine gültige Mobilnummer ein (mind. 7 Ziffern).',
      stepNames: { 1: 'Ihre Fahrt', 2: 'Fahrzeug wählen', 3: 'Details & Übersicht', 4: 'Bestätigung' },
      stepOf3: (n) => `Schritt ${n} von 3`,
      confirmed: 'Bestätigung ausstehend',
      confirmBooking: 'Buchung anfragen',
      continueBtn: 'Weiter',
      charsLeft: (n) => `${n} Zeichen übrig`,
      months: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
      selectDate: 'Datum wählen',
      approxPrefix: 'ca. ',
      aboutWord: 'etwa',
      paxWord: 'Fahrgäste',
      largeWord: 'Große Koffer',
      cabinWord: 'Handgepäck',
      baseDistance: (km) => `Grundstrecke (${km} km)`,
      stopsLabel: (n) => `Zwischenstopps (${n})`,
      seatsLabel: (n) => `Kinder- / Sitzerhöhung (${n})`,
      skiLabel: (n) => `Ski- / Snowboardgepäck (${n})`,
      freeWord: 'Kostenlos',
      vatIncluded: 'Maut, Vignette & 20% MwSt.',
      includedWord: 'Inklusive',
      cashDiscLabel: 'Barzahlungsrabatt (5%)',
      returnDiscLabel: 'Rückfahrt-Rabatt (5%)',
      oneWayShort: 'Einfache Fahrt',
      returnShort: 'Hin & Rück (-5%)',
      tourShort: 'Tagestour',
      oneWayLong: 'Einfache Fahrt',
      returnLong: 'Hin- & Rückfahrt (-5%)',
      tourLong: '8-Stunden Private Tagestour',
      mandFloorPrefix: 'Mindestpreis: €',
      fixedFareWord: 'Festpreis',
      aiThinking: 'Concierge schreibt...',
      aiErrFallback: 'Kurze Netzwerkunterbrechung. Bitte kontaktieren Sie uns direkt per WhatsApp unter +43 660 1640064.',
      bookHeroBtn: 'Transfer buchen',
      tourHeroBtn: 'Tour buchen',
      payOnlineBtn: 'Online bezahlen (Stripe)',
      stripePaidBadge: 'Online bezahlt (Stripe Testmodus)',
      stripeLivePaidBadge: 'Online bezahlt (Stripe)',
      stripeCanceledMsg: 'Die Online-Zahlung wurde abgebrochen. Sie können erneut per Stripe zahlen oder bar beim Fahrer zahlen (-5 %).',
      stripePayBtn: (amt) => `€${amt} bezahlen & buchen`,
      stripeProcessing: 'Zahlung wird verarbeitet...',
      locSecPickup: 'Beliebte Abholorte',
      locSecTransfer: 'Beliebte Transferziele',
      locSecTour: 'Tourenziele & Ausflüge',
      locSecSearch: 'Passende Adressen',
      locBadgePickup: 'Abholort',
      locBadgeTransfer: 'Transfer',
      locBadgeTour: 'Tour'
    }
  };

  const FLEET_DE = {
    'V_CLASS': {
      name: 'Mercedes-Benz V-Class',
      badge: 'Luxus-Van',
      subtitle: 'Obsidianschwarz Metallic • €2.80 / km',
      pax: 'Max. 6 Fahrgäste',
      luggage: '6 große Koffer',
      indicator: '01 / 04 • Mercedes-Benz V-Class (€2.80/km)',
      am3: 'Gratis Kindersitze',
      am4: 'Gratis Skiausrüstung',
      am5: 'High-Speed WLAN',
      am6: 'Mineralwasser'
    },
    'VITO': {
      name: 'Mercedes-Benz Vito (oder ähnlicher Van)',
      badge: 'Premium-Van',
      subtitle: 'Obsidianschwarz Metallic • €2.60 / km',
      pax: 'Max. 8 Fahrgäste',
      luggage: '8 große Koffer',
      indicator: '02 / 04 • Mercedes-Benz Vito (oder ähnlich) (€2.60/km)',
      am3: '4MATIC Allradantrieb',
      am4: 'Gratis Skiausrüstung',
      am5: 'USB-Schnellladung',
      am6: 'Gruppenreisen'
    },
    'E_CLASS': {
      name: 'Mercedes-Benz E-Class',
      badge: 'Premium-Limousine',
      subtitle: 'Obsidianschwarz Metallic • €2.50 / km',
      pax: 'Max. 3 Fahrgäste',
      luggage: '2 große Koffer + 2 Handgepäck',
      indicator: '03 / 04 • Mercedes-Benz E-Class (€2.50/km)',
      am3: 'Gratis Kindersitze',
      am4: 'Gratis Skiausrüstung',
      am5: 'High-Speed WLAN',
      am6: 'Mineralwasser'
    },
    'RENAULT': {
      name: 'Renault (oder ähnlicher Van)',
      badge: 'Standard-Van',
      subtitle: 'Geräumiger 8-Sitzer Gruppen-Van • €2.50 / km',
      pax: 'Max. 8 Fahrgäste',
      luggage: '8 große Koffer',
      indicator: '04 / 05 • Renault (oder ähnlich) (€2.50/km)',
      am3: 'Gratis Kindersitze',
      am4: 'Gratis Skiausrüstung',
      am5: 'High-Speed WLAN',
      am6: 'Bis zu 8 Gäste'
    },
    'SPRINTER': {
      name: 'Sprinter (oder ähnlicher Kleinbus)',
      badge: 'Gruppen-Minibus',
      subtitle: 'Geräumiger 12-Sitzer Gruppen-Minibus • €3.50 / km',
      pax: 'Max. 12 Fahrgäste',
      luggage: '12 große Koffer',
      indicator: '05 / 05 • Sprinter (oder ähnlich) (€3.50/km)',
      am3: 'Gratis Kindersitze',
      am4: 'Gratis Skiausrüstung',
      am5: 'High-Speed WLAN',
      am6: 'Bis zu 12 Gäste'
    }
  };

  function t(key, ...args) {
    const lang = getLang();
    const pack = STRINGS[lang] || STRINGS.en;
    const val = pack[key] !== undefined ? pack[key] : STRINGS.en[key];
    return typeof val === 'function' ? val(...args) : val;
  }

  global.PETRANS_I18N = {
    getLang,
    bookingUrl,
    switchLanguageUrl,
    FLEET_DE,
    t
  };

  // Unified global header language switcher (EN <-> DE page routing)
  global.setSiteLanguage = function (targetLang) {
    const clean = targetLang === 'de' ? 'de' : 'en';
    const current = getLang();
    if (clean !== current) {
      window.location.href = switchLanguageUrl(clean);
      return;
    }
    try {
      localStorage.setItem('petrans_lang', clean);
    } catch (e) {}
    document.querySelectorAll('.lang-toggle-btn').forEach((btn) => {
      const active = btn.getAttribute('data-lang-btn') === clean;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        btn.classList.add('bg-gold', 'text-midnight', 'font-bold');
        btn.classList.remove('text-slate-300', 'font-semibold');
      } else {
        btn.classList.remove('bg-gold', 'text-midnight', 'font-bold');
        btn.classList.add('text-slate-300', 'font-semibold');
      }
    });
  };
})(window);
