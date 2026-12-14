// Only the Express process holds this key. All four RPCs execute as the caller.
async function rpc(name, args) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key?.startsWith('sb_secret_')) throw Error('Missing Supabase booking storage configuration');
  const endpoint = new URL('/rest/v1/rpc/' + name, url);
  if (endpoint.protocol !== 'https:') throw Error('Invalid Supabase booking storage configuration');
  const response = await fetch(endpoint, {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
    headers:{apikey:key, 'Content-Type':'application/json'}, body:JSON.stringify(args)
  });
  if (!response.ok) throw Error('Supabase booking storage unavailable');
  return response.json();
}

module.exports = {
  insert(booking, requestId) {
    return rpc('petrans_book',{booking:{...booking, requestId}});
  },
  find(reference) {
    if (typeof reference !== 'string' || !/^[a-z0-9-]{1,128}$/i.test(reference)) return null;
    return rpc('petrans_booking',{booking_reference:reference});
  },
  update(previous, changes) {
    return rpc('petrans_update_booking',{previous, changes});
  },
  list() {
    return rpc('petrans_recent_bookings',{});
  }
};
