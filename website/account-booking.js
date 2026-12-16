const {requireAccount}=require('./account-auth');

module.exports=async function accountForBooking(req, authenticate=requireAccount){
  if(!req.get('authorization'))return null;
  if(process.env.PETRANS_ACCOUNTS_ENABLED!=='true' || process.env.PETRANS_BOOKING_STORE!=='supabase'){
    throw Object.assign(Error('Account booking unavailable.'),{statusCode:503,code:'ACCOUNT_UNAVAILABLE'});
  }
  try{return await authenticate(req);}catch(error){
    if(error.statusCode===401)throw Object.assign(Error('Sign in again to continue.'),{statusCode:401,code:'ACCOUNT_SESSION_REQUIRED'});
    throw error;
  }
};
