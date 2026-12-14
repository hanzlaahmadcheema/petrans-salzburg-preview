// Form inputs are Vienna wall times. A clock change can leave zero or two UTC matches.
const ViennaTime = (() => {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  function wallTime(date) {
    return formatter.format(date).replace(' ', 'T');
  }
  function toUtc(local) {
    if (typeof local !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00$/.test(local)) return null;
    const naive = Date.parse(local + 'Z');
    if (!Number.isFinite(naive)) return null;
    // Sample IANA offsets on either side so a DST fold cannot silently select one occurrence.
    const offsets = new Set();
    for (const instant of [naive - 86400000, naive + 86400000]) {
      offsets.add(Date.parse(wallTime(instant) + 'Z') - instant);
    }
    const matches = Array.from(offsets, offset => naive - offset)
      .filter(candidate => wallTime(candidate) === local);
    return matches.length === 1 ? new Date(matches[0]).toISOString() : null;
  }
  return { wallTime, toUtc };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = ViennaTime;
