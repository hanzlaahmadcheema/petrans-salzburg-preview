const { PETRANS_PRICING, calculatePetransQuote } = require('./pricing-config');

const ViennaTime = require('./public/vienna-time');
const {normalizeFlightNumber}=require('./flight-tracking');

function requireValid(condition, message = 'Check your booking details.') {
  if (!condition) throw Object.assign(Error(message), { statusCode:422 });
}

function isAirportPickup(address) {
  return /\b(airport|flughafen|szg|muc)\b/i.test(address || '');
}

async function validateRequest(data) {
  requireValid(data && ['ONE_WAY','RETURN','TOUR'].includes(data.serviceType));
  requireValid(['STRIPE_ONLINE','PAY_TO_DRIVER_CASH'].includes(data.paymentMethod));
  requireValid(typeof data.requestId === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.requestId));
  const customer = data.customer;
  const text = (value, max, min = 2) => typeof value === 'string' && value.trim().length >= min &&
    value.length <= max && !/[\r\n\0]/.test(value);
  requireValid(text(customer?.fullName,120) && text(customer.email,254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email));
  requireValid(text(customer.phoneNumber,32) && /^\+?[\d\s().-]+$/.test(customer.phoneNumber) &&
    /^\d{7,15}$/.test(customer.phoneNumber.replace(/\D/g,'')));
  requireValid(typeof (data.specialRequests ?? '') === 'string' && (data.specialRequests ?? '').length <= 500);
  requireValid(['WHATSAPP_EMAIL','EMAIL_ONLY','PHONE_SMS'].includes(customer.commChannel ?? 'WHATSAPP_EMAIL'));
  requireValid(['en','de'].includes(customer.preferredLanguage ?? customer.language ?? 'en'));
  requireValid(customer.isCompanyInvoice === undefined || typeof customer.isCompanyInvoice === 'boolean');
  if (customer.isCompanyInvoice) {
    requireValid(text(customer.companyName,150,1) && text(customer.taxNumber ?? '',48,0) && text(customer.billingStreet,300,1));
  }
  const cap = PETRANS_PRICING.CAPACITIES[data.vehicleCategory];
  requireValid(cap && Number.isInteger(data.passengerCount) && data.passengerCount >= 1 && data.passengerCount <= cap.maxPassengers);
  for (const [key,max] of Object.entries({largeLuggageCount:cap.maxLargeLuggage,cabinBagsCount:cap.maxCabinBags,
    intermediateStopsCount:5,babySeatsCount:4,childSeatsCount:4,boosterSeatsCount:4,skiEquipmentCount:8})) {
    const n = data[key] ?? 0;
    requireValid(Number.isInteger(n) && n >= 0 && n <= max);
  }
  const pickupAtUtc = ViennaTime.toUtc(data.pickupDateTime);
  const returnAtUtc = data.serviceType === 'RETURN' ? ViennaTime.toUtc(data.returnDateTime) : null;
  requireValid(pickupAtUtc && Date.parse(pickupAtUtc) > Date.now());
  if (data.serviceType === 'RETURN') requireValid(returnAtUtc && returnAtUtc > pickupAtUtc);
  requireValid(text(data.pickupAddress,300) && text(data.dropoffAddress,300));
  requireValid(text(data.flightNumber,16,0));
  if (isAirportPickup(data.pickupAddress)) requireValid(Boolean(normalizeFlightNumber(data.flightNumber)),
    'Enter a valid flight number, such as OS 915.');
  const flightArrivalDateTime=data.flightArrivalDateTime||null;
  if(flightArrivalDateTime){
    requireValid(isAirportPickup(data.pickupAddress) && typeof flightArrivalDateTime==='string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00$/.test(flightArrivalDateTime) &&
      Boolean(ViennaTime.toUtc(flightArrivalDateTime)), 'Enter a valid local flight arrival date and time.');
  }
  const validLocation = loc => Number.isFinite(loc?.lat) && Math.abs(loc.lat) <= 90 &&
    Number.isFinite(loc?.lng) && Math.abs(loc.lng) <= 180;
  requireValid(validLocation(data.pickupLoc));
  if (data.serviceType === 'TOUR') {
    requireValid(typeof data.tourKey === 'string' && Object.hasOwn(PETRANS_PRICING.TOUR_RATES,data.tourKey));
    requireValid(data.passengerCount <= 8 && !data.intermediateStopsCount);
    requireValid(['STILL','SPARKLING'].includes(data.waterPreference ?? 'STILL'));
    requireValid(data.tourKey === 'salzburg-city' ? Number.isInteger(data.tourHours) && data.tourHours >= 3 && data.tourHours <= 24 : data.tourHours === 8);
  } else {
    const a = data.pickupLoc, b = data.dropoffLoc;
    requireValid(validLocation(b));
    requireValid(data.pickupAddress.trim() !== data.dropoffAddress.trim() &&
      (Math.abs(a.lat-b.lat) >= 0.0005 || Math.abs(a.lng-b.lng) >= 0.0005));
    const route = [a,b].map(loc=>loc.lng + ',' + loc.lat).join(';');
    let metres;
    try {
      const response = await fetch('https://router.project-osrm.org/route/v1/driving/' + route + '?overview=false', {signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw Error('Route unavailable');
      metres = (await response.json()).routes?.[0]?.distance;
    } catch {
      throw Object.assign(Error('Route verification temporarily unavailable.'), {statusCode:503,code:'ROUTE_UNAVAILABLE'});
    }
    requireValid(Number.isFinite(metres) && metres > 0 && data.distanceKm === Math.max(1, Math.round(metres / 100) / 10));
  }
  const quote = calculatePetransQuote(data);
  requireValid(Number.isSafeInteger(data.expectedCents) && data.expectedCents === Math.round(quote.grossTotal * 100));
  return {pickupAtUtc, returnAtUtc};
}
module.exports = validateRequest;
module.exports.isAirportPickup = isAirportPickup;

// Quotes may omit customer and trip details, but never infer a distance or destination.
module.exports.previewQuote = function previewQuote(input) {
  const {serviceType, vehicleCategory, paymentMethod, distanceKm, tourKey, tourHours,
    intermediateStopsCount = 0} = input || {};
  requireValid(['ONE_WAY','RETURN','TOUR','HOURLY'].includes(serviceType));
  requireValid(typeof vehicleCategory === 'string' && Object.hasOwn(PETRANS_PRICING.VEHICLE_RATES, vehicleCategory));
  requireValid(paymentMethod === undefined || ['PAY_TO_DRIVER_CASH','STRIPE_ONLINE','CASH'].includes(paymentMethod));
  requireValid(Number.isInteger(intermediateStopsCount) && intermediateStopsCount >= 0 && intermediateStopsCount <= 5);
  const args = {serviceType,vehicleCategory,paymentMethod,intermediateStopsCount};
  if (serviceType === 'TOUR') {
    requireValid(!intermediateStopsCount && typeof tourKey === 'string' && Object.hasOwn(PETRANS_PRICING.TOUR_RATES,tourKey));
    args.tourKey = tourKey;
    args.tourHours = tourHours ?? input.hours ?? (tourKey === 'salzburg-city' ? undefined : 8);
    requireValid(Number.isInteger(args.tourHours) && args.tourHours >= 3 && args.tourHours <= 24);
    args.distanceKm = PETRANS_PRICING.TOUR_RATES[tourKey].distanceKm;
  } else if (serviceType === 'HOURLY') {
    args.hourlyHours = input.hourlyHours ?? input.hours ?? input.durationHours;
    requireValid(!intermediateStopsCount && Number.isSafeInteger(args.hourlyHours) && args.hourlyHours >= 4);
  } else {
    requireValid(Number.isFinite(distanceKm) && distanceKm > 0);
    args.distanceKm = distanceKm;
  }
  const quote = calculatePetransQuote(args);
  requireValid(Number.isSafeInteger(Math.round(quote.grossTotal * 100)));
  return quote;
};
