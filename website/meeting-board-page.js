const {flightTrackingUrl}=require('./flight-tracking');

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const mapUrl=address=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address||'');

function boardHtml(booking,baseUrl,nonce){
  const de=booking.customer?.preferredLanguage==='de';
  const label=(en,german)=>de?german:en;
  const name=escapeHtml(booking.customer.fullName);
  const pngUrl=escapeHtml(baseUrl+'&format=png');
  const printUrl=escapeHtml(baseUrl+'&format=print');
  const flightUrl=flightTrackingUrl(booking.flightNumber);
  const shortcut=(text,url)=>url?`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`:'';
  const operations=`<section class="operations" id="trip-details" hidden aria-label="${label('Pickup details','Abholdetails')}">
    <h2>${label('Trip details','Fahrtdetails')}</h2><dl>
    <dt>${label('Reference','Referenz')}</dt><dd>${escapeHtml(booking.reference)}</dd>
    <dt>${label('Pickup','Abholung')}</dt><dd>${escapeHtml(booking.pickupAddress)}</dd>
    <dt>${label('Destination','Ziel')}</dt><dd>${escapeHtml(booking.dropoffAddress)}</dd>
    <dt>${label('Local pickup time','Abholzeit')}</dt><dd>${escapeHtml(booking.pickupDateTime||'—')} (Salzburg)</dd>
    ${booking.flightNumber?`<dt>${label('Flight','Flug')}</dt><dd>${escapeHtml(booking.flightNumber)}</dd>`:''}
    ${booking.flightArrivalDateTime?`<dt>${label('Expected arrival','Erwartete Ankunft')}</dt><dd>${escapeHtml(booking.flightArrivalDateTime.replace('T',' ').slice(0,16))} (Salzburg)</dd>`:''}
    </dl><nav aria-label="${label('Operator shortcuts','Fahreraktionen')}">
    ${shortcut(label('Navigate to pickup','Zur Abholung navigieren'),mapUrl(booking.pickupAddress))}
    ${shortcut(label('Navigate to destination','Zum Ziel navigieren'),mapUrl(booking.dropoffAddress))}
    ${shortcut(label('Track flight','Flug verfolgen'),flightUrl)}</nav>
    ${flightUrl?`<p>${label('External flight history is a shortcut, not automatic monitoring. Check the arrival date.','Die externe Flugübersicht ist eine Verknüpfung, keine automatische Überwachung. Prüfen Sie das Ankunftsdatum.')}</p>`:''}
  </section>`;
  return `<!doctype html><html lang="${de?'de':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${label('Welcome board','Willkommenstafel')} | PETRANS</title>
  <style>
  *{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#071423;color:#fff;font-family:Arial,Helvetica,sans-serif}button,a,input{font:inherit}button,a{touch-action:manipulation}
  .toolbar{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;padding:8px;background:#101f31;border-bottom:1px solid #31435a}
  .toolbar button,.toolbar a,.edit-form button{min-height:48px;border:1px solid #697b91;border-radius:5px;background:#15283e;color:#fff;padding:10px 13px;text-decoration:none;font-size:14px;font-weight:700;cursor:pointer}
  .toolbar button:hover,.toolbar a:hover,.edit-form button:hover{background:#263d58}.toolbar button[aria-pressed="true"]{border-color:#d5b879;color:#f2d99e}
  .toolbar .primary{background:#b5904c;border-color:#b5904c;color:#071423}.toolbar .size-controls{display:flex;gap:4px}.toolbar .size-controls button{min-width:48px}
  .toolbar .tools{position:relative}.toolbar .tools summary{display:flex;align-items:center;justify-content:center;min-height:48px;border:1px solid #697b91;border-radius:5px;background:#15283e;color:#fff;padding:10px 13px;font-size:14px;font-weight:700;cursor:pointer;list-style:none}.toolbar .tools summary::-webkit-details-marker{display:none}.tool-list{display:flex;gap:8px;flex-wrap:wrap;padding:8px 0}
  button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #f2d99e;outline-offset:2px}
  .edit-form{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;padding:10px;background:#15283e}.edit-form[hidden],.operations[hidden]{display:none}.edit-form input{max-width:90vw;min-width:210px;min-height:48px;border:1px solid #8699ae;border-radius:5px;padding:10px;color:#071423}
  .stage{position:relative;display:flex;height:calc(100dvh - 65px);min-height:0;flex-direction:column;align-items:center;padding:clamp(16px,3vh,38px) 4vw 5vh;background:#071423;color:#fff;overflow:hidden}
  .stage:before{content:"";position:absolute;top:0;left:0;right:0;height:5px;background:#c5a059}.identity{display:flex;align-items:center;gap:12px;flex:none;color:#e9d7b2;font:700 clamp(18px,3vw,32px) Georgia,serif;letter-spacing:.08em}
  .identity img{width:clamp(52px,9vh,100px);height:clamp(52px,9vh,100px);object-fit:contain}.welcome{flex:none;color:#d3b16c;font-size:clamp(13px,2.4vw,20px);font-weight:700;letter-spacing:.28em;margin:clamp(14px,3vh,34px) 0 0}
  .name-wrap{display:flex;flex:1;align-items:center;justify-content:center;width:100%;min-height:0;padding:2vh 0}.name{width:100%;max-height:100%;text-align:center;text-transform:uppercase;font-weight:800;line-height:1.05;overflow-wrap:normal;word-break:normal;white-space:normal}.name.force-break{overflow-wrap:anywhere}
  .exit{display:none;position:absolute;right:12px;top:12px;z-index:3;min-height:48px;border:1px solid #d3b16c;border-radius:5px;background:#101f31;color:#fff;padding:10px 14px}
  .stage:fullscreen{min-height:100dvh;padding-top:5vh}.stage:fullscreen .exit{display:block}.status{margin:0;padding:10px 14px;background:#101f31;color:#cbd5e1;text-align:center;font-size:13px;line-height:1.4}
  .operations{padding:20px max(16px,calc((100vw - 840px)/2));background:#101f31}.operations h2{margin:0 0 16px;font-size:20px}.operations dl{display:grid;grid-template-columns:minmax(85px,140px) minmax(0,1fr);gap:10px 12px;margin:0 0 18px;font-size:14px;line-height:1.45}.operations dt{color:#d3b16c}.operations dd{margin:0;overflow-wrap:anywhere}
  .operations nav{display:flex;gap:8px;flex-wrap:wrap}.operations a{display:inline-flex;align-items:center;min-height:48px;padding:10px 13px;border:1px solid #697b91;border-radius:5px;color:#fff;text-decoration:none}.operations p{font-size:13px;color:#cbd5e1;line-height:1.5}
  body.light .stage{background:#f5f3ee;color:#071423}body.light .stage:before{background:#a5803b}body.light .identity{color:#26374d}body.light .welcome{color:#8b662b}
  @media(max-width:480px){.toolbar{justify-content:stretch}.toolbar>.primary,.toolbar>#trip-info,.toolbar>.tools{flex:1 1 calc(50% - 8px);text-align:center}.toolbar .tools{flex-basis:100%}.toolbar .tool-list button,.toolbar .tool-list a{flex:1 1 calc(50% - 8px);text-align:center}.toolbar .size-controls{flex:1 1 calc(50% - 8px)}.toolbar .size-controls button{flex:1}.stage{height:calc(100dvh - 115px);padding-left:3vw;padding-right:3vw}.operations dl{grid-template-columns:1fr;gap:3px}.operations dd{margin-bottom:10px}}
  @media print{@page{size:landscape;margin:0}html,body{background:#071423!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.toolbar,.edit-form,.status,.operations,.exit{display:none!important}.stage{height:100vh;min-height:100vh;break-after:avoid}}
  </style></head><body><header class="toolbar" aria-label="${label('Board controls','Tafelsteuerung')}">
  <button type="button" id="fullscreen" class="primary">${label('Full screen','Vollbild')}</button>
  <button type="button" id="trip-info" aria-expanded="false" aria-controls="trip-details">${label('Trip info','Fahrtinfo')}</button>
  <details class="tools"><summary>${label('Display & downloads','Anzeige & Downloads')}</summary><div class="tool-list">
  <button type="button" id="edit">${label('Edit name','Name bearbeiten')}</button><span class="size-controls"><button type="button" id="smaller" aria-label="${label('Decrease name size','Name verkleinern')}">A−</button><button type="button" id="larger" aria-label="${label('Increase name size','Name vergrößern')}">A+</button></span>
  <button type="button" id="theme" aria-pressed="false">${label('Light theme','Helles Design')}</button><button type="button" id="orientation">${label('Landscape','Querformat')}</button>
  <button type="button" id="print">${label('Print','Drucken')}</button>
  <a href="/">${label('Home','Startseite')}</a><a href="https://wa.me/436601640064" target="_blank" rel="noopener noreferrer">${label('Contact PETRANS','PETRANS kontaktieren')}</a>
  <a id="png" href="${pngUrl}" download="petrans-welcome-board.png">${label('Download PNG','PNG herunterladen')}</a><a id="print-png" href="${printUrl}" download="petrans-welcome-board-print.png">${label('Print-quality PNG','Druck-PNG')}</a></div></details></header>
  <form class="edit-form" id="edit-form" hidden><input id="display-name" maxlength="120" aria-label="${label('Display name','Anzeigename')}" value="${name}" required><button type="submit">${label('Save','Speichern')}</button><button type="button" id="cancel-edit">${label('Cancel','Abbrechen')}</button></form>
  <main><section class="stage" id="board" aria-label="${label('PETRANS welcome board','PETRANS Willkommenstafel')}"><button type="button" class="exit" id="exit">${label('Exit full screen','Vollbild beenden')}</button>
  <div class="identity"><img id="logo" src="/images/petrans-logo.png" alt=""><span>PETRANS</span></div><p class="welcome">${label('WELCOME','WILLKOMMEN')}</p><div class="name-wrap"><div class="name" id="passenger-name">${name}</div></div></section>
  <p class="status" id="status" role="status" aria-live="polite">${label('Turn the device sideways for the widest display.','Drehen Sie das Gerät für eine breitere Anzeige.')}</p>${operations}</main>
  <script nonce="${nonce}">
  (()=>{const board=document.getElementById('board'),name=document.getElementById('passenger-name'),status=document.getElementById('status'),form=document.getElementById('edit-form'),input=document.getElementById('display-name');
  const original=name.textContent;let multiplier=1,edited=false,wake=null,desired='landscape';
  function fit(){const wrap=name.parentElement;name.classList.remove('force-break');let size=Math.min(220,Math.max(36,innerWidth*.18,innerHeight*.21))*multiplier;name.style.fontSize=size+'px';while(size>22&&(name.scrollWidth>wrap.clientWidth||name.scrollHeight>wrap.clientHeight)){size-=3;name.style.fontSize=size+'px'}if(name.scrollWidth>wrap.clientWidth)name.classList.add('force-break')}
  addEventListener('resize',fit);document.fonts?.ready.then(fit);fit();
  document.getElementById('smaller').onclick=()=>{multiplier=Math.max(.6,multiplier-.2);fit()};document.getElementById('larger').onclick=()=>{multiplier=Math.min(3,multiplier+.2);fit()};
  document.getElementById('edit').onclick=()=>{form.hidden=false;input.focus();input.select()};document.getElementById('cancel-edit').onclick=()=>{form.hidden=true;input.value=name.textContent};
  form.onsubmit=event=>{event.preventDefault();const next=input.value.trim().replace(/\\s+/g,' ').slice(0,120);if(!next)return;name.textContent=next;edited=next!==original;form.hidden=true;fit()};
  document.getElementById('theme').onclick=event=>{const light=document.body.classList.toggle('light');event.currentTarget.setAttribute('aria-pressed',String(light));event.currentTarget.textContent=light?'${label('Dark theme','Dunkles Design')}':'${label('Light theme','Helles Design')}'};
  document.getElementById('trip-info').onclick=event=>{const details=document.getElementById('trip-details');details.hidden=!details.hidden;event.currentTarget.setAttribute('aria-expanded',String(!details.hidden))};
  document.getElementById('print').onclick=()=>print();
  async function keepAwake(){if(!document.fullscreenElement||!navigator.wakeLock)return;try{wake=await navigator.wakeLock.request('screen')}catch{status.textContent='${label('Screen wake lock is unavailable.','Bildschirm-Wachhalten ist nicht verfügbar.')}'} }
  async function lockOrientation(){if(!document.fullscreenElement||!screen.orientation?.lock)return;try{await screen.orientation.lock(desired)}catch{status.textContent='${label('Orientation lock is unavailable; rotate your device manually.','Ausrichtungssperre nicht verfügbar; drehen Sie das Gerät manuell.')}'} }
  document.getElementById('orientation').onclick=async event=>{desired=desired==='landscape'?'portrait':'landscape';event.currentTarget.textContent=desired==='landscape'?'${label('Landscape','Querformat')}':'${label('Portrait','Hochformat')}';await lockOrientation();fit()};
  document.getElementById('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await board.requestFullscreen()}catch{status.textContent='${label('Full screen is unavailable in this browser.','Vollbild ist in diesem Browser nicht verfügbar.')}'} };
  document.getElementById('exit').onclick=()=>document.exitFullscreen().catch(()=>{});
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){keepAwake();lockOrientation()}else{wake?.release().catch(()=>{});wake=null;screen.orientation?.unlock?.()}fit()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')keepAwake()});
  function lines(text,max){const result=[];for(const word of text.toUpperCase().split(/\\s+/)){if(result.length&&result[result.length-1].length+word.length+1<=max)result[result.length-1]+=' '+word;else result.push(word)}return result.flatMap(line=>line.length>max?line.match(new RegExp('.{1,'+max+'}','gu')):line).slice(0,5)}
  async function downloadEdited(anchor,size){const canvas=document.createElement('canvas');canvas.width=size;canvas.height=Math.round(size*9/16);const ctx=canvas.getContext('2d');ctx.scale(size/1920,size/1920);ctx.fillStyle=document.body.classList.contains('light')?'#f5f3ee':'#071423';ctx.fillRect(0,0,1920,1080);ctx.fillStyle='#c5a059';ctx.fillRect(0,0,1920,12);try{await document.getElementById('logo').decode();ctx.drawImage(document.getElementById('logo'),870,65,180,180)}catch{}
  ctx.textAlign='center';ctx.fillStyle=document.body.classList.contains('light')?'#26374d':'#e9d7b2';ctx.font='700 57px Georgia';ctx.fillText('PETRANS',960,295);ctx.fillStyle='#c5a059';ctx.font='700 29px Arial';ctx.fillText('${label('WELCOME','WILLKOMMEN')}',960,388);const all=lines(name.textContent,24),gap=all.length>2?130:165;let font=all.length>2?145:230;ctx.font='800 '+font+'px Arial';while(font>45&&all.some(line=>ctx.measureText(line).width>1740)){font-=5;ctx.font='800 '+font+'px Arial'}ctx.fillStyle=document.body.classList.contains('light')?'#071423':'#fff';all.forEach((line,index)=>ctx.fillText(line,960,610-(all.length-1)*gap/2+index*gap));
  canvas.toBlob(blob=>{if(!blob){status.textContent='${label('Image download failed.','Bilddownload fehlgeschlagen.')}';return}const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=anchor.download;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')}
  for(const [id,size] of [['png',1920],['print-png',3840]])document.getElementById(id).addEventListener('click',event=>{if(!edited)return;event.preventDefault();downloadEdited(event.currentTarget,size)});
  })();
  </script></body></html>`;
}

module.exports=boardHtml;
