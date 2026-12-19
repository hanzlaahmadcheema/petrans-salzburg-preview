// Service-only account RPCs. Supabase credentials never leave this process.
async function rpc(name, args) {
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  const url = new URL(process.env.SUPABASE_URL);
  if (url.protocol !== 'https:' || url.username || url.password || !key?.startsWith('sb_secret_')) throw Error('Account storage unavailable');
  const response = await fetch(new URL('/rest/v1/rpc/' + name,url), {
    method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
    headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(args)
  });
  if (!response.ok) throw Error('Account storage unavailable');
  return response.json();
}

module.exports = {
  insertBooking(booking,requestId,account){
    return rpc('petrans_account_book',{booking:{...booking,requestId},verified_user_id:account.id,
      verified_email:account.email,verified_at:account.emailConfirmedAt});
  },
  profile(account, fields = {}) {
    return rpc('petrans_account_profile', {verified_user_id:account.id,
      verified_email:account.email,verified_at:account.emailConfirmedAt,
      supplied_name:fields.fullName ?? null,supplied_phone:fields.phoneNumber ?? null});
  },
  bookings(account, cursor) {
    return rpc('petrans_account_bookings',{verified_user_id:account.id,
      before_time:cursor?.createdAt ?? null,before_reference:cursor?.reference ?? null,page_size:21});
  },
  link(account, reference, token) {
    return rpc('petrans_link_guest_booking',{verified_user_id:account.id,
      target_reference:reference,private_booking_token:token});
  }
};
