(() => {
  const KEY='petrans-account-session';
  function session(storage,now=Date.now()){
    try{
      const value=JSON.parse(storage.getItem(KEY));
      if(Number.isFinite(value?.expiresAt) && value.expiresAt>now+10000 && value.expiresAt<=now+86400000 &&
        typeof value.accessToken==='string' && value.accessToken.length<=8192 &&
        /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value.accessToken))return value;
    }catch{}
    return null;
  }
  function create({storage,panel,choice,status,request,text,now=Date.now}){
    let verified=null;
    const expired=()=>Object.assign(Error('Account session required'),{code:'ACCOUNT_SESSION_REQUIRED'});
    return {
      async initialize(){
        // Guests do not depend on an extra account request.
        let existing;
        try{existing=storage.getItem(KEY);}catch{return;}
        if(!existing)return;
        panel.hidden=false;choice.disabled=true;choice.checked=false;
        status.textContent=text('Checking your account…','Ihr Konto wird geprüft…');
        try{
          const value=session(storage,now());if(!value)throw expired();
          const config=await request('/api/account/config');
          if(!config.configured)throw Error('Account unavailable');
          const data=await request('/api/account/session',{Authorization:'Bearer '+value.accessToken});
          if(!/^[a-f0-9-]{36}$/i.test(data.account?.id || '') || typeof data.account?.email!=='string')throw expired();
          verified={id:data.account.id,accessToken:value.accessToken};
          status.textContent=text('Signed in as ','Angemeldet als ')+data.account.email;
          choice.disabled=false;
        }catch{
          status.textContent=text('Saving to your account is unavailable. Sign in again, or continue as a guest.',
            'Das Speichern in Ihrem Konto ist nicht verfügbar. Melden Sie sich erneut an oder buchen Sie als Gast.');
        }
      },
      submission(){
        if(!choice.checked)return {headers:{},identityKey:''};
        const value=session(storage,now());
        if(choice.disabled || !verified || value?.accessToken!==verified.accessToken)throw expired();
        return {headers:{Authorization:'Bearer '+value.accessToken},identityKey:verified.id};
      }
    };
  }
  if(typeof module==='object' && module.exports){module.exports={session,create};return;}
  const de=document.documentElement.lang==='de',text=(en,german)=>de?german:en;
  window.PETRANS_BOOKING_ACCOUNT=create({storage:sessionStorage,
    panel:document.getElementById('booking-account'),choice:document.getElementById('booking-account-save'),
    status:document.getElementById('booking-account-status'),text,
    request:async(url,headers={})=>{
      const response=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Error('Account unavailable');
      return response.json();
    }});
  window.PETRANS_BOOKING_ACCOUNT.initialize();
})();
