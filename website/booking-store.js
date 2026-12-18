// Legacy store retained for migration and isolated single-process QA.
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const file = path.join(process.env.PETRANS_DATA_DIR || path.join(__dirname, 'data'), 'bookings.json');
const remote = !!(url || token || process.env.VERCEL || process.env.NODE_ENV === 'production');

async function redis(...args) {
  if (!token || !url?.startsWith('https://')) throw Error('Missing booking storage configuration');
  const response = await fetch(url, {
    method:'POST', headers:{ Authorization:'Bearer ' + token, 'Content-Type':'application/json' },
    body:JSON.stringify(args), signal:AbortSignal.timeout(5000)
  });
  const data = await response.json();
  if (!response.ok || data.error) throw Error('Booking storage unavailable');
  return data.result;
}

function read() {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : [];
}

function write(rows) {
  fs.mkdirSync(path.dirname(file), { recursive:true, mode:0o700 });
  fs.writeFileSync(file + '.tmp', JSON.stringify(rows), { mode:0o600, flush:true });
  fs.renameSync(file + '.tmp', file);
}

const sequences = new Map();
async function nextReference() {
  const month = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Vienna',year:'numeric',month:'2-digit'}).format(new Date()).replace('-', '');
  const prefix = 'PET-' + month + '-';
  let n;
  if (remote) {
    n = await redis('INCR', 'counter:' + month);
  } else {
    n = sequences.get(prefix) || 0;
    for (const b of read()) if (b.reference.startsWith(prefix)) n = Math.max(n, Number(b.reference.slice(prefix.length)) || 0);
    sequences.set(prefix, ++n);
  }
  return prefix + String(n).padStart(3,'0');
}

async function find(reference) {
  if (!/^PET-\d{6}-\d{3,}$/.test(reference)) return null;
  if (!remote) return read().find(row => row.reference === reference);
  return JSON.parse(await redis('GET','booking:' + reference));
}

async function insert(booking, requestId) {
  booking = {...booking, reference:await nextReference(), requestId:requestId || booking.id};
  if (remote) {
    const ref = await redis('EVAL', `
      local ref = redis.call('GET', KEYS[1])
      if ref then return ref end
      if not redis.call('SET',KEYS[2],ARGV[2],'NX') then return redis.error_reply('reference collision') end
      redis.call('SET',KEYS[1],ARGV[1])
      redis.call('LPUSH',KEYS[3],ARGV[1])
      return ARGV[1]`, 3, 'request:' + booking.requestId, 'booking:' + booking.reference, 'recent', booking.reference, JSON.stringify(booking));
    return ref === booking.reference ? booking : find(ref);
  }
  const rows = read();
  const existing = rows.find(row => row.requestId === booking.requestId);
  if (existing) return existing;
  write([booking, ...rows]);
  return booking;
}

// Compare and swap prevents a concurrent redirect or webhook overwriting a payment.
async function update(before, changes) {
  const after = {...before, ...changes};
  if (remote) {
    return !!await redis('EVAL', `
      if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
      redis.call('SET',KEYS[1],ARGV[2])
      return 1`, 1, 'booking:' + before.reference, JSON.stringify(before), JSON.stringify(after));
  }
  const rows = read();
  const i = rows.findIndex(row => row.id === before.id);
  if (i < 0 || JSON.stringify(rows[i]) !== JSON.stringify(before)) return false;
  rows[i] = after;
  write(rows);
  return true;
}

async function list() {
  if (!remote) return read().slice(0,100);
  const refs = await redis('LRANGE','recent',0,99);
  if (!refs.length) return [];
  return (await redis('MGET',...refs.map(ref=>'booking:' + ref))).filter(Boolean).map(row=>JSON.parse(row));
}

async function ping() {
  if (remote) {
    if (await redis('PING') !== 'PONG') throw Error('Booking storage unavailable');
  } else {
    read();
  }
  return true;
}

const backend = process.env.PETRANS_BOOKING_STORE || 'legacy';
if (!['legacy','supabase'].includes(backend)) throw Error('Invalid booking store');
const supabaseStore = backend === 'supabase' ? require('./supabase-booking-store') : null;
module.exports = supabaseStore || { nextReference, insert, find, update, list, ping };
