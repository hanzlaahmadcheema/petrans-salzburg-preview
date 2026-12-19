const {createHmac,timingSafeEqual}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {isAirportPickup}=require('./validate-booking');
const {flightTrackingUrl}=require('./flight-tracking');

process.env.FONTCONFIG_FILE=path.join(__dirname,'brand/fonts.conf');
// Public images are excluded from the Vercel function bundle; this copy is traced with the server.
const logo=fs.readFileSync(path.join(__dirname,'brand/petrans-logo.png')).toString('base64');
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eligible=booking=>Boolean(booking?.id&&booking?.reference&&isAirportPickup(booking.pickupAddress)&&
  typeof booking.customer?.fullName==='string'&&booking.customer.fullName.trim());
const secret=()=>process.env.WELCOME_BOARD_SIGNING_SECRET;

function expiryFor(booking){
  const pickup=Date.parse(booking.pickupAtUtc||booking.pickupDateTime||'');
  if(!Number.isFinite(pickup))return null;
  // The board is usable through the pickup and expires the following day.
  return Math.floor((pickup+24*60*60*1000)/1000);
}

function signature(booking,expires){
  return createHmac('sha256',secret()).update(`${booking.id}\n${booking.reference}\n${booking.customer.fullName}\n${expires}`).digest('hex');
}

function access(booking){
  if(!eligible(booking)||!secret()||secret().length<32)return null;
  const expires=expiryFor(booking);
  if(!expires||expires*1000<=Date.now())return null;
  const origin=process.env.PETRANS_PUBLIC_URL;
  if(!origin||!/^https:\/\//.test(origin))return null;
  const url=new URL(`/api/owner/welcome-board/${encodeURIComponent(booking.reference)}`,origin);
  url.searchParams.set('expires',String(expires));
  url.searchParams.set('token',signature(booking,expires));
  return url.toString();
}

function authorized(booking,expires,token,now=Date.now()){
  if(!eligible(booking)||!secret()||secret().length<32||
    !/^\d{10}$/.test(String(expires))||!Number.isSafeInteger(Number(expires))||
    Number(expires)!==expiryFor(booking)||Number(expires)*1000<=now||
    !/^[a-f0-9]{64}$/.test(String(token)))return false;
  const expected=Buffer.from(signature(booking,expires),'hex');
  return timingSafeEqual(expected,Buffer.from(token,'hex'));
}

function nameLines(name){
  const words=String(name).trim().replace(/\s+/g,' ').split(' ');
  if(words.join(' ').length<=24)return [words.join(' ')];
  const maxLines=Math.min(4,Math.max(2,Math.ceil(words.join(' ').length/26)));
  const target=Math.ceil(words.join(' ').length/maxLines);
  const pieces=words.flatMap(word=>{
    const characters=Array.from(word);
    if(characters.length<=target)return [word];
    const parts=[];
    for(let index=0;index<characters.length;index+=target)parts.push(characters.slice(index,index+target).join(''));
    return parts;
  });
  const lines=[];
  for(const piece of pieces){
    const last=lines.length-1;
    if(last<0 || (lines[last].length+piece.length+1>target && lines.length<maxLines))lines.push(piece);
    else lines[last]+=' '+piece;
  }
  return lines;
}

function boardSvg(name,{width=1920,height=1080}={}){
  const lines=nameLines(name).map(escapeHtml);
  const units=line=>Array.from(line).reduce((sum,char)=>sum+(/[MW@%#]/.test(char)?1:/[ilI1.,'’]/.test(char)?.4:/\s/.test(char)?.35:.75),0);
  const longest=Math.max(...lines.map(units));
  const size=Math.max(45,Math.min(240,Math.floor(1500/Math.max(longest,1))));
  const start=lines.length===1?635:lines.length===2?550:lines.length===3?495:455;
  const gap=Math.min(175,Math.floor(size*1.35));
  const text=lines.map((line,index)=>`<text x="960" y="${start+index*gap}" text-anchor="middle" font-family="Noto Sans Display" font-size="${size}" font-weight="700" fill="#fff">${line}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1920 1080" width="${width}" height="${height}"><rect width="1920" height="1080" fill="#0b0f19"/><rect x="26" y="26" width="1868" height="1028" rx="22" fill="none" stroke="#c5a059" stroke-width="5"/><image x="782" y="52" width="356" height="276" xlink:href="data:image/png;base64,${logo}"/><path d="M 460 371 H 1460" stroke="#c5a059" stroke-width="4"/>${text}<path d="M 460 851 H 1460" stroke="#c5a059" stroke-width="4"/></svg>`;
}

function boardHtml(booking,baseUrl,nonce){
  const name=booking.customer.fullName;
  const safeName=escapeHtml(name);
  const pngUrl=escapeHtml(baseUrl+'&format=png');
  const printUrl=escapeHtml(baseUrl+'&format=print');
  const length=Array.from(name).length;
  const nameSize=length>85?'clamp(32px,min(5vw,10vh),72px)'
    :length>45?'clamp(36px,min(6.5vw,11vh),115px)'
    :length>24?'clamp(42px,min(8vw,13vh),145px)'
    :'clamp(42px,min(9vw,16vh),180px)';
  const flightUrl=flightTrackingUrl(booking.flightNumber);
  const mapUrl=address=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address||'');
  const shortcut=(label,url)=>url?`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:'';
  const operations=`<section class="operations" aria-label="Pickup details"><h2>Pickup details</h2>
    <dl><dt>Reference</dt><dd>${escapeHtml(booking.reference)}</dd><dt>Pickup</dt><dd>${escapeHtml(booking.pickupAddress)}</dd>
    <dt>Destination</dt><dd>${escapeHtml(booking.dropoffAddress)}</dd><dt>Local pickup time</dt><dd>${escapeHtml(booking.pickupDateTime||'—')} (Salzburg)</dd>
    ${booking.flightNumber?`<dt>Flight</dt><dd>${escapeHtml(booking.flightNumber)} · ${escapeHtml(booking.pickupDateTime?.slice(0,10)||'')}</dd>`:''}
    ${booking.flightArrivalDateTime?`<dt>Expected arrival</dt><dd>${escapeHtml(booking.flightArrivalDateTime.replace('T',' ').slice(0,16))} (Salzburg)</dd>`:''}</dl>
    <nav aria-label="Operator shortcuts">${shortcut('Navigate to pickup',mapUrl(booking.pickupAddress))}${shortcut('Navigate to destination',mapUrl(booking.dropoffAddress))}${shortcut('Track flight',flightUrl)}</nav>
    ${flightUrl?'<p>Flight tracking opens an external flight history page. Confirm the arrival date there; PETRANS does not monitor it automatically.</p>':''}</section>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Welcome board | PETRANS</title><style>
  *{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#0b0f19;color:#fff;font-family:Arial,sans-serif}main{min-height:100dvh;display:flex;flex-direction:column}.toolbar{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;padding:12px;background:#161f30}.toolbar button,.toolbar a{min-height:48px;border:1px solid #c5a059;border-radius:8px;background:#161f30;color:#fff;padding:12px 18px;font:600 16px Arial,sans-serif;text-decoration:none;cursor:pointer}.toolbar button:focus-visible,.toolbar a:focus-visible,.operations a:focus-visible{outline:3px solid #fff;outline-offset:2px}.board{flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;border:3px solid #c5a059;margin:12px;min-height:65vh}.board-content{text-align:center;width:95%;max-width:1500px}.board img{display:block;width:clamp(120px,15vw,230px);max-height:21vh;object-fit:contain;margin:0 auto 2vh}.name{font-weight:800;line-height:1.08;overflow-wrap:anywhere;text-wrap:balance}.rule{height:3px;background:#c5a059;margin:3vh auto;max-width:52%}.hint{color:#d4af63;text-align:center;margin:0 12px 12px;font-size:14px}.operations{background:#161f30;padding:20px max(20px,calc((100vw - 900px)/2));color:#fff}.operations h2{font-size:18px;margin:0 0 12px}.operations dl{display:grid;grid-template-columns:minmax(100px,160px) 1fr;gap:8px 14px;margin:0 0 16px;font-size:14px}.operations dt{color:#c9ad77}.operations dd{margin:0;overflow-wrap:anywhere}.operations nav{display:flex;gap:10px;flex-wrap:wrap}.operations a{display:inline-block;color:#fff;border:1px solid #c5a059;padding:12px;border-radius:6px;text-decoration:none;min-height:44px}.operations p{color:#cbd5e1;font-size:12px;line-height:1.5}@media(orientation:landscape){.board img{width:clamp(110px,13vw,210px);max-height:20vh}}.board:fullscreen{margin:0;border:0;min-height:100dvh}
  :fullscreen #exit-fullscreen{display:block}#exit-fullscreen{display:none;position:absolute;top:16px;right:16px;z-index:2;min-height:48px;border:1px solid #c5a059;border-radius:8px;background:#161f30;color:#fff;padding:12px 18px;font:600 16px Arial,sans-serif}
  </style><main><div class="toolbar"><button id="fullscreen" type="button">Full screen</button><a href="${pngUrl}" download="petrans-welcome-board.png">Download PNG</a><a href="${printUrl}" download="petrans-welcome-board-print.png">Download print quality</a></div><section class="board" id="board" aria-label="PETRANS welcome board"><button id="exit-fullscreen" type="button">Exit full screen</button><div class="board-content"><img src="/images/petrans-logo.png" alt="PETRANS Taxi and Tour Salzburg"><div class="rule"></div><div class="name" style="font-size:${nameSize}">${safeName}</div></div></section><p class="hint" id="board-status" role="status" aria-live="polite">Turn your device sideways for the largest display.</p>${operations}</main><script nonce="${nonce}">
  let wake=null;async function keepAwake(){if(!('wakeLock'in navigator)||!document.fullscreenElement)return;try{wake=await navigator.wakeLock.request('screen')}catch{}}document.getElementById('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.getElementById('board').requestFullscreen()}catch{document.getElementById('board-status').textContent='Full screen is unavailable here. Try your browser full screen control.'}});document.getElementById('exit-fullscreen').addEventListener('click',()=>document.exitFullscreen().catch(()=>{}));document.addEventListener('fullscreenchange',()=>{document.getElementById('fullscreen').textContent=document.fullscreenElement?'Exit full screen':'Full screen';if(document.fullscreenElement)keepAwake();else{wake?.release().catch(()=>{});wake=null}});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')keepAwake()});
  </script></html>`;
}

module.exports={eligible,access,authorized,boardSvg,boardHtml};
