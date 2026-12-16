// Private receipt proof stays in this tab, never in a URL or localStorage.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PETRANS_BOOKING_PROOF=api;
})(typeof window==='object'?window:globalThis,()=>{
  const validReference=value=>typeof value==='string'&&/^PET-\d{6}-\d{3,}$/.test(value);
  const validToken=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
  function remember(storage,booking,now=Date.now()){
    if(!validReference(booking?.reference)||!validToken(booking?.id))return false;
    try{storage.setItem('booking-proof:'+booking.reference,JSON.stringify({id:booking.id,expiresAt:now+86400000}));return true;}catch{return false;}
  }
  function read(storage,reference,now=Date.now()){
    if(!validReference(reference))return null;
    try{
      const raw=storage.getItem('booking-proof:'+reference);if(!raw)return null;
      const proof=JSON.parse(raw);
      if(!validToken(proof.id)||!Number.isFinite(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt>now+86400000){storage.removeItem('booking-proof:'+reference);return null;}
      return proof.id;
    }catch{return null;}
  }
  return {remember,read};
});
