(() => {
  const KEY='petrans-account-session', SIGNOUT='petrans-account-signout';
  const jwt=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  function read(storage,shared,now=Date.now()){
    try{
      const value=JSON.parse(storage.getItem(KEY));
      const signedOutAt=Number(shared.getItem(SIGNOUT)) || 0;
      if(value && jwt.test(value.accessToken || '') && value.accessToken.length<=8192 &&
          Number.isFinite(value.expiresAt) && value.expiresAt>now+10000 && value.expiresAt<=now+86400000 &&
          Number.isFinite(value.signedInAt) && value.signedInAt>signedOutAt && value.signedInAt<=now+60000)return value;
    }catch{}
    return null;
  }
  function clear(storage,shared,now=Date.now()){
    for(const key of [KEY,'petrans-account-pkce','petrans-account-checkout-return','petrans_saved_customer',
      'petrans-contact-draft','petrans-contact-owner'])try{storage.removeItem(key);}catch{}
    try{shared.setItem(SIGNOUT,String(now));}catch{}
  }
  function publish(storage,value){storage.setItem(KEY,JSON.stringify(value));}
  const api={read,clear,publish,KEY,SIGNOUT};
  if(typeof module==='object'&&module.exports){module.exports=api;return;}
  window.PETRANS_ACCOUNT_SESSION=api;
})();
