const auth = require('./account-auth');
const storage = require('./account-store');
const referencePattern = /^PET-\d{6}-\d{3,}$/;
const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const invalid = () => Object.assign(Error('Check the account details.'),{statusCode:422});

function decodeCursor(value) {
  if (value === undefined) return null;
  if (typeof value !== 'string' || value.length > 512 || !/^[a-zA-Z0-9_-]+$/.test(value)) throw invalid();
  let cursor;
  try { cursor=JSON.parse(Buffer.from(value,'base64url').toString('utf8')); } catch { throw invalid(); }
  if (!cursor || typeof cursor.createdAt !== 'string' || !Number.isFinite(Date.parse(cursor.createdAt)) ||
      typeof cursor.reference !== 'string' || !referencePattern.test(cursor.reference)) throw invalid();
  return {createdAt:cursor.createdAt,reference:cursor.reference};
}

module.exports = function registerAccountRoutes(app, {rateLimit, authenticate=auth.requireAccount, store=storage}) {
  if (typeof rateLimit !== 'function') throw Error('Account rate limiter required');
  app.get('/api/account/config',async(req,res)=>{
    res.set('Cache-Control','no-store');
    if (!await rateLimit('account-config:' + req.ip,30)) return res.status(429).json({success:false});
    const storageConfigured=process.env.PETRANS_BOOKING_STORE==='supabase' &&
      process.env.SUPABASE_SECRET_KEY?.trim().startsWith('sb_secret_');
    const config=process.env.PETRANS_ACCOUNTS_ENABLED === 'true' && storageConfigured && auth.authConfiguration();
    res.json(config ? {success:true,configured:true,url:config.origin,publishableKey:config.key}
      : {success:true,configured:false});
  });
  const guarded = (operation, sessionOnly=false) => async (req,res) => {
    res.set('Cache-Control','no-store');
    if (!await rateLimit('account:' + req.ip,30)) return res.status(429).json({success:false,error:'Please try again shortly.'});
    try {
      if (!sessionOnly && process.env.PETRANS_ACCOUNTS_ENABLED !== 'true') {
        return res.status(503).json({success:false,error:'Account services are temporarily unavailable. You can still book as a guest.'});
      }
      return await operation(req,res,await authenticate(req));
    } catch (error) {
      const status = [401,404,422].includes(error.statusCode) ? error.statusCode : 503;
      res.status(status).json({success:false,error:status===401?'Sign in again to continue.':
        status===404?'Booking could not be linked. Check your receipt and account email.':
        status===422?'Check the account details.':'Account services are temporarily unavailable. Please retry.'});
    }
  };
  app.get('/api/account/session',guarded(async(req,res,account)=>res.json({success:true,account}),true));
  app.post('/api/account/profile',guarded(async(req,res,account)=>{
    const fields=req.body;
    if (!fields || typeof fields !== 'object' || Array.isArray(fields) ||
        Object.keys(fields).some(key=>!['fullName','phoneNumber'].includes(key))) throw invalid();
    if (fields.fullName !== undefined && (typeof fields.fullName !== 'string' || fields.fullName.trim().length < 2 ||
        fields.fullName.length > 120 || /[\r\n\0]/.test(fields.fullName))) throw invalid();
    if (fields.phoneNumber !== undefined && (typeof fields.phoneNumber !== 'string' || fields.phoneNumber.length>32 ||
        !/^\+?[\d\s().-]+$/.test(fields.phoneNumber) || !/^\d{7,15}$/.test(fields.phoneNumber.replace(/\D/g,'')))) throw invalid();
    const profile=await store.profile(account,fields);
    if (profile?.id !== account.id || profile.email?.toLowerCase() !== account.email.toLowerCase()) throw Error('Profile mismatch');
    res.json({success:true,profile:{id:profile.id,email:profile.email,
      fullName:profile.fullName || account.suggestedName || '',
      phoneNumber:profile.phoneNumber || account.suggestedPhone || '',
      avatarUrl:account.avatarUrl || ''}});
  }));
  app.get('/api/account/bookings',guarded(async(req,res,account)=>{
    if (Object.keys(req.query || {}).some(key=>key!=='cursor')) throw invalid();
    const rows=await store.bookings(account,decodeCursor(req.query?.cursor));
    if (!Array.isArray(rows) || rows.length>21) throw Error('Invalid booking page');
    const bookings=rows.slice(0,20).map(row=>{
      if (!referencePattern.test(row?.reference || '') || !Number.isSafeInteger(row.totalCents) || row.totalCents<0 ||
          !Number.isFinite(Date.parse(row.createdAt))) throw Error('Invalid booking page');
      return Object.fromEntries(['reference','createdAt','status','paymentStatus','totalCents','currency',
        'pickup','destination','pickupAtUtc','returnAtUtc','vehicleCategory'].map(key=>[key,row[key]]));
    });
    const last=bookings.at(-1);
    res.json({success:true,bookings,nextCursor:rows.length>20 && last
      ? Buffer.from(JSON.stringify({createdAt:last.createdAt,reference:last.reference})).toString('base64url'):null});
  }));
  app.post('/api/account/link-booking',guarded(async(req,res,account)=>{
    if (!req.body || Object.keys(req.body).some(key=>key!=='reference') || !referencePattern.test(req.body.reference || '') ||
        !uuidPattern.test(req.get('X-Booking-Token') || '')) throw invalid();
    await store.profile(account);
    if (await store.link(account,req.body.reference,req.get('X-Booking-Token')) !== true) throw Object.assign(Error('Not linked'),{statusCode:404});
    res.json({success:true,reference:req.body.reference});
  }));
};
