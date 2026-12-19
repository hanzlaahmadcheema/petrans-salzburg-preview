// Flightradar24 publishes a flight-number history URL. It may show no data for
// a particular date; this is a shortcut for the operator, not live monitoring.
function normalizeFlightNumber(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.toUpperCase().replace(/[\s-]/g, '');
  return /^(?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(normalized) ? normalized : null;
}

function flightTrackingUrl(value) {
  const number = normalizeFlightNumber(value);
  return number ? `https://www.flightradar24.com/data/flights/${number.toLowerCase()}` : null;
}

module.exports = {normalizeFlightNumber, flightTrackingUrl};
