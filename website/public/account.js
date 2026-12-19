(() => {
  const SESSION='petrans-account-session', PKCE='petrans-account-pkce';
  const jwtPattern=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  const base64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  async function oauthRequest(config,origin,path,storage,cryptoApi=crypto) {
    const endpoint=new URL(config.url);
    if (endpoint.protocol!=='https:' || endpoint.origin!==config.url || !config.publishableKey?.startsWith('sb_publishable_') ||
        !['/account.html','/de/account.html'].includes(path)) throw Error('Invalid account configuration');
    const verifier=base64url(cryptoApi.getRandomValues(new Uint8Array(32)));
    const state=base64url(cryptoApi.getRandomValues(new Uint8Array(24)));
    const challenge=base64url(await cryptoApi.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
    storage.setItem(PKCE,JSON.stringify({verifier,state,createdAt:Date.now()}));
    const redirect=new URL(path,origin);redirect.searchParams.set('oauth_state',state);
    const url=new URL('/auth/v1/authorize',endpoint);
    for(const [key,value]of Object.entries({provider:'google',scopes:'email profile',redirect_to:redirect.href,
      code_challenge:challenge,code_challenge_method:'s256'})) url.searchParams.set(key,value);
    return url.href;
  }
  function sessionValue(data,now=Date.now()) {
    if(typeof data?.access_token!=='string' || data.access_token.length>8192 || !jwtPattern.test(data.access_token) ||
        !Number.isFinite(data.expires_in) || data.expires_in<30 || data.expires_in>86400) throw Error('Invalid session');
    return {accessToken:data.access_token,expiresAt:now+data.expires_in*1000,signedInAt:now};
  }
  function consumeVerifier(storage,state,now=Date.now()) {
    const raw=storage.getItem(PKCE);storage.removeItem(PKCE);
    const pending=raw?JSON.parse(raw):null;
    if(!pending || pending.state!==state || !Number.isFinite(pending.createdAt) || now-pending.createdAt<0 ||
        now-pending.createdAt>600000 || !/^[A-Za-z0-9_-]{43}$/.test(pending.verifier)) throw Error('Sign in again');
    return pending.verifier;
  }
  function paymentLabel(status,text){
    const labels={PAID:['Paid','Bezahlt'],PAID_TEST_MODE:['Paid in test mode','Im Testmodus bezahlt'],
      REFUNDED:['Refunded','Erstattet'],REFUNDED_TEST_MODE:['Refunded in test mode','Im Testmodus erstattet'],
      PARTIALLY_REFUNDED:['Partially refunded','Teilweise erstattet'],
      PARTIALLY_REFUNDED_TEST_MODE:['Partially refunded in test mode','Im Testmodus teilweise erstattet']};
    return text(...(labels[status] || ['Not paid','Nicht bezahlt']));
  }
  if(typeof module==='object' && module.exports){module.exports={oauthRequest,sessionValue,consumeVerifier,paymentLabel};return;}

  const de=document.documentElement.lang==='de';
  const text=(en,german)=>de?german:en;
  const $=id=>document.getElementById(id);
  const accountSession=window.PETRANS_ACCOUNT_SESSION;
  let config=null, nextCursor=null;
  const unavailable=()=>text('Account access is unavailable right now. You can book as a guest or call PETRANS.',
    'Der Kontozugang ist derzeit nicht verfügbar. Sie können als Gast buchen oder PETRANS anrufen.');
  function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
  function token(){
    const value=accountSession.read(sessionStorage,localStorage);
    if(value)return value.accessToken;
    sessionStorage.removeItem(SESSION);return null;
  }
  function clearPrivateView(){
    sessionStorage.removeItem(SESSION);$('signed-in').hidden=true;$('signed-out').hidden=false;
    $('account-email').textContent='';$('bookings').replaceChildren();$('full-name').value='';$('phone-number').value='';
    $('account-name').textContent='';$('account-phone').textContent='';$('account-avatar').hidden=true;
    $('account-avatar').removeAttribute('src');$('account-initials').textContent='';
    $('booking-reference').value='';
    $('load-more').hidden=true;nextCursor=null;
  }
  async function request(url,options={}){
    const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(10000)});
    const data=await response.json();
    if(!response.ok || data.success===false)throw Object.assign(Error('Account request failed'),{status:response.status});
    return data;
  }
  async function api(path,body,headers={}){
    const access=token();if(!access)throw Object.assign(Error('Sign in again'),{status:401});
    return request(path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+access,
      ...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
  }
  function failed(error){
    if(error.status===401){accountSession.clear(sessionStorage,localStorage);clearPrivateView();status(text('Your session expired. Please sign in again.','Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an.'),true);}
    else status(unavailable(),true);
  }
  function renderBooking(row){
    const card=document.createElement('article');card.className='booking';
    const heading=document.createElement('h3');heading.textContent=row.reference;card.append(heading);
    const fields=[
      [text('Route','Strecke'),row.pickup+' → '+row.destination],
      [text('Pickup','Abholung'),row.pickupAtUtc?new Intl.DateTimeFormat(de?'de-AT':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Vienna'}).format(new Date(row.pickupAtUtc)):text('Contact PETRANS','Bitte kontaktieren Sie PETRANS')],
      [text('Total','Gesamtpreis'),new Intl.NumberFormat(de?'de-AT':'en-IE',{style:'currency',currency:'EUR'}).format(row.totalCents/100)],
      [text('Status','Status'),row.status==='CONFIRMED'?text('Confirmed','Bestätigt'):
        row.status==='PENDING_PAYMENT'?text('Awaiting card payment','Wartet auf Kartenzahlung'):
          row.status==='CANCELLED'?text('Cancelled','Storniert'):text('Check with PETRANS','Bitte bei PETRANS nachfragen')],
      [text('Payment','Zahlung'),row.paymentMethod==='PAY_TO_DRIVER_CASH'
        ?text('Cash due to driver','Barzahlung beim Fahrer'):paymentLabel(row.paymentStatus,text)]
    ];
    const list=document.createElement('dl');
    for(const [label,value]of fields){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;list.append(dt,dd);}
    card.append(list);$('bookings').append(card);
  }
  async function loadBookings(append=false){
    $('load-more').disabled=true;
    if(!append)$('bookings').textContent=text('Loading your bookings…','Ihre Buchungen werden geladen…');
    try{
      const data=await api('/api/account/bookings'+(append&&nextCursor?'?cursor='+encodeURIComponent(nextCursor):''));
      if(!append)$('bookings').replaceChildren();
      for(const row of data.bookings)renderBooking(row);
      if(!append&&!data.bookings.length){const p=document.createElement('p');p.textContent=text('No bookings are linked to this account yet.','Mit diesem Konto sind noch keine Buchungen verknüpft.');$('bookings').append(p);}
      nextCursor=data.nextCursor;$('load-more').hidden=!nextCursor;
    }catch(error){
      if(!append)$('bookings').textContent=text('Bookings could not be loaded. Please retry.','Buchungen konnten nicht geladen werden. Bitte erneut versuchen.');
      throw error;
    }finally{$('load-more').disabled=false;}
  }
  async function showAccount(){
    const session=await api('/api/account/session');
    $('account-email').textContent=session.account.email;$('signed-out').hidden=true;$('signed-in').hidden=false;
    const data=await api('/api/account/profile',{});
    $('full-name').value=data.profile.fullName || '';$('phone-number').value=data.profile.phoneNumber || '';
    const name=data.profile.fullName || text('Your profile','Ihr Profil');
    $('account-name').textContent=name;
    $('account-phone').textContent=data.profile.phoneNumber || text('Add a phone number for your driver.','Fügen Sie eine Telefonnummer für Ihren Fahrer hinzu.');
    $('account-initials').textContent=(name.match(/\p{L}+/gu)||[]).slice(0,2).map(part=>part[0].toUpperCase()).join('') || 'P';
    if(data.profile.avatarUrl){$('account-avatar').src=data.profile.avatarUrl;$('account-avatar').hidden=false;}
    else {$('account-avatar').hidden=true;$('account-avatar').removeAttribute('src');}
    try{await loadBookings();status(text('Account loaded.','Ihr Konto wurde geladen.'));}
    catch(error){failed(error);}
  }
  $('google-sign-in').addEventListener('click',async()=>{
    $('google-sign-in').disabled=true;status(text('Opening secure Google sign-in…','Sichere Google-Anmeldung wird geöffnet…'));
    try{location.assign(await oauthRequest(config,location.origin,location.pathname,sessionStorage));}
    catch{status(unavailable(),true);$('google-sign-in').disabled=false;}
  });
  $('profile-form').addEventListener('submit',async event=>{
    event.preventDefault();$('save-profile').disabled=true;status(text('Saving…','Wird gespeichert…'));
    try{
      const fields={fullName:$('full-name').value.trim()};
      if($('phone-number').value.trim())fields.phoneNumber=$('phone-number').value.trim();
      const data=await api('/api/account/profile',fields);
      $('account-name').textContent=data.profile.fullName;
      $('account-phone').textContent=data.profile.phoneNumber || text('Add a phone number for your driver.','Fügen Sie eine Telefonnummer für Ihren Fahrer hinzu.');
      $('full-name').value=data.profile.fullName;$('phone-number').value=data.profile.phoneNumber || '';
      $('account-initials').textContent=(data.profile.fullName.match(/\p{L}+/gu)||[]).slice(0,2).map(part=>part[0].toUpperCase()).join('') || 'P';
      status(text('Details saved.','Kontaktdaten gespeichert.'));
    }
    catch(error){if(error.status===422)status(text('Enter your full name and a valid international phone number.','Bitte geben Sie Ihren vollständigen Namen und eine gültige internationale Telefonnummer ein.'),true);else failed(error);}
    finally{$('save-profile').disabled=false;}
  });
  $('load-more').addEventListener('click',()=>loadBookings(true).catch(failed));
  $('link-booking-form').addEventListener('submit',async event=>{
    event.preventDefault();$('link-booking').disabled=true;
    const reference=$('booking-reference').value.trim().toUpperCase();
    try{
      const proof=window.PETRANS_BOOKING_PROOF?.read(sessionStorage,reference);
      if(!proof){status(text('This tab has no valid receipt proof for that booking. Open your original booking tab or contact PETRANS.',
        'Dieser Tab enthält keinen gültigen Nachweis für diese Buchung. Öffnen Sie den ursprünglichen Buchungstab oder kontaktieren Sie PETRANS.'),true);return;}
      status(text('Linking booking…','Buchung wird verknüpft…'));
      await api('/api/account/link-booking',{reference},{'X-Booking-Token':proof});
      try{sessionStorage.removeItem('booking-proof:'+reference);}catch{}
      $('booking-reference').value='';
      status(text('Booking linked to your account.','Die Buchung wurde mit Ihrem Konto verknüpft.'));
      try{await loadBookings();}catch{status(text('Booking linked. History could not refresh; reload to check it.',
        'Die Buchung wurde verknüpft. Die Übersicht konnte nicht aktualisiert werden; bitte laden Sie die Seite neu.'),true);}
    }catch(error){
      if(error.status===404)status(text('The booking could not be linked. Check that your account email matches the receipt.',
        'Die Buchung konnte nicht verknüpft werden. Prüfen Sie, ob die Konto-E-Mail mit der Buchung übereinstimmt.'),true);
      else failed(error);
    }finally{$('link-booking').disabled=false;}
  });
  $('sign-out').addEventListener('click',async()=>{
    const access=token();accountSession.clear(sessionStorage,localStorage);clearPrivateView();
    status(text('Signed out of this browser.','In diesem Browser abgemeldet.'));
    if(access&&config)try{const r=await fetch(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.publishableKey,Authorization:'Bearer '+access},redirect:'error',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Not revoked');}
    catch{status(text('Signed out of this browser. Remote session sign-out could not be verified.','In diesem Browser abgemeldet. Die Abmeldung der Serversitzung konnte nicht bestätigt werden.'),true);}
  });
  (async()=>{
    const params=new URLSearchParams(location.search);const code=params.get('code'),state=params.get('oauth_state'),providerError=params.has('error');
    const checkout=params.get('checkout')==='1';
    if(checkout)$('signed-out').hidden=true;
    if(code||state||providerError||location.hash)history.replaceState({},'',location.pathname);
    try{
      const settings=await request('/api/account/config');
      if(!settings.configured){clearPrivateView();$('google-sign-in').hidden=true;status(unavailable());return;}
      config=settings;$('google-sign-in').disabled=false;
      if(checkout && !token()){
        let pending;try{pending=JSON.parse(sessionStorage.getItem('petrans-account-checkout-return'));}catch{}
        if(pending?.path===(de?'/de/booking.html':'/booking.html') &&
          Number.isFinite(pending.createdAt) && Date.now()-pending.createdAt<600000){
          status(text('Opening Google sign-in…','Google-Anmeldung wird geöffnet…'));
          location.replace(await oauthRequest(config,location.origin,location.pathname,sessionStorage));return;
        }
        $('signed-out').hidden=false;
      }
      if(providerError){sessionStorage.removeItem(PKCE);status(text('Sign-in was not completed. Please try again.','Die Anmeldung wurde nicht abgeschlossen. Bitte versuchen Sie es erneut.'),true);return;}
      if(code){
        const verifier=consumeVerifier(sessionStorage,state);
        if(!/^[a-f0-9-]{36}$/i.test(code))throw Error('Invalid callback');
        const data=await request(config.url+'/auth/v1/token?grant_type=pkce',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({auth_code:code,code_verifier:verifier})});
        const value=sessionValue(data);
        const signedOutAt=Number(localStorage.getItem(accountSession.SIGNOUT))||0;
        value.signedInAt=Math.max(value.signedInAt,signedOutAt+1);
        accountSession.publish(sessionStorage,value);
      }
      if(token()){
        let pending;try{pending=JSON.parse(sessionStorage.getItem('petrans-account-checkout-return'));}catch{}
        if(pending && pending.path===(de?'/de/booking.html':'/booking.html') &&
          Number.isFinite(pending.createdAt) && Date.now()-pending.createdAt<600000){
          location.replace(pending.path+'#step-3');return;
        }
        await showAccount();
      }else status(text('Sign in securely or continue as a guest.','Melden Sie sich sicher an oder fahren Sie als Gast fort.'));
    }catch(error){failed(error);}
  })();
  window.addEventListener('storage',event=>{if(event.key===accountSession.SIGNOUT){clearPrivateView();status(text('Signed out of this browser.','In diesem Browser abgemeldet.'));}});
  window.addEventListener('pageshow',event=>{if(event.persisted&&!token()){clearPrivateView();status(text('Sign in securely or continue as a guest.','Melden Sie sich sicher an oder fahren Sie als Gast fort.'));}});
  $('account-avatar').addEventListener('error',()=>{$('account-avatar').hidden=true;$('account-avatar').removeAttribute('src');});
})();
