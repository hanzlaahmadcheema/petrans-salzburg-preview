(() => {
  const accountSession=typeof module==='object'&&module.exports?require('./account-session'):window.PETRANS_ACCOUNT_SESSION;
  function session(storage,now=Date.now(),shared={getItem:()=>null}){return accountSession.read(storage,shared,now);}
  function create({storage,shared={getItem:()=>null},panel,choice,status,request,text,now=Date.now}){
    let verified=null,generation=0;
    const expired=()=>Object.assign(Error('Account session required'),{code:'ACCOUNT_SESSION_REQUIRED'});
    return {
      async initialize(){
        const sequence=++generation;
        const value=session(storage,now(),shared);
        if(!value){verified=null;panel.hidden=true;choice.disabled=true;choice.checked=false;return null;}
        panel.hidden=false;choice.disabled=true;
        status.textContent=text('Checking your account…','Ihr Konto wird geprüft…');
        try{
          const config=await request('/api/account/config');
          if(!config.configured)throw Error('Account unavailable');
          const data=await request('/api/account/session',{Authorization:'Bearer '+value.accessToken});
          if(!/^[a-f0-9-]{36}$/i.test(data.account?.id || '') || typeof data.account?.email!=='string')throw expired();
          const profile=await request('/api/account/profile',{Authorization:'Bearer '+value.accessToken},{});
          if(sequence!==generation || session(storage,now(),shared)?.accessToken!==value.accessToken)return null;
          if(profile.profile?.id!==data.account.id || profile.profile.email?.toLowerCase()!==data.account.email.toLowerCase())throw expired();
          const previous=verified?.id;
          verified={id:data.account.id,accessToken:value.accessToken};
          choice.disabled=false;if(previous!==verified.id)choice.checked=true;
          status.textContent=text('Signed in as ','Angemeldet als ')+data.account.email;
          return {id:verified.id,...profile.profile};
        }catch{
          if(sequence!==generation)return null;
          verified=null;choice.disabled=true;choice.checked=false;
          status.textContent=text('Saving to your account is unavailable. Sign in again, or continue as a guest.',
            'Das Speichern in Ihrem Konto ist nicht verfügbar. Melden Sie sich erneut an oder buchen Sie als Gast.');
          return null;
        }
      },
      signOut(){generation++;verified=null;panel.hidden=true;choice.disabled=true;choice.checked=false;},
      submission(){
        if(!choice.checked)return {headers:{},identityKey:''};
        const value=session(storage,now(),shared);
        if(choice.disabled || !verified || value?.accessToken!==verified.accessToken)throw expired();
        return {headers:{Authorization:'Bearer '+value.accessToken},identityKey:verified.id};
      }
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={session,create};return;}
  const de=document.documentElement.lang==='de',text=(en,german)=>de?german:en;
  const client=create({storage:sessionStorage,shared:localStorage,
    panel:document.getElementById('booking-account'),choice:document.getElementById('booking-account-save'),
    status:document.getElementById('booking-account-status'),text,
    request:async(url,headers={},body)=>{
      const response=await fetch(url,{method:body===undefined?'GET':'POST',headers:{...headers,...(body===undefined?{}:{'Content-Type':'application/json'})},
        ...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Error('Account unavailable');return response.json();
    }});
  window.PETRANS_BOOKING_ACCOUNT=client;
  const guest=()=>{client.signOut();
    if(!accountSession.read(sessionStorage,localStorage))sessionStorage.removeItem(accountSession.KEY);
    document.getElementById('booking-google-cta')?.classList.remove('hidden');
    window.dispatchEvent(new Event('petrans-account-signed-out'));};
  const initialize=async()=>{
    const profile=await client.initialize();
    if(profile){document.getElementById('booking-google-cta')?.classList.add('hidden');
      window.dispatchEvent(new CustomEvent('petrans-account-profile',{detail:profile}));}
    else if(!accountSession.read(sessionStorage,localStorage))guest();
    else document.getElementById('booking-google-cta')?.classList.remove('hidden');
    return profile;
  };
  client.ready=initialize();
  window.addEventListener('storage',event=>{if(event.key===accountSession.SIGNOUT)guest();});
  window.addEventListener('pageshow',event=>{if(event.persisted)void initialize();});
})();
