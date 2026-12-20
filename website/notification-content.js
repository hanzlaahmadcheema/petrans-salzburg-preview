const {flightTrackingUrl,normalizeFlightNumber}=require('./flight-tracking');
const {isAirportPickup}=require('./validate-booking');

const e=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const euro=value=>'€'+Number(value||0).toFixed(2);
const label=(de,en,german)=>de?german:en;
const publicOrigin=()=>{
  try{const url=new URL(process.env.PETRANS_PUBLIC_URL);if(url.protocol==='https:')return url.origin;}catch{}
  return 'https://petranstaxisalzburg.com';
};
const logoUrl=()=>{
  try{const url=new URL(process.env.PETRANS_EMAIL_LOGO_URL);if(url.protocol==='https:')return url.href;}catch{}
  return 'https://raw.githubusercontent.com/hanzlaahmadcheema/petrans-salzburg-preview/4215b39/website/public/images/petrans-logo.png';
};
const mapUrl=address=>address ? 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address) : null;
const safePhone=phone=>{
  const digits=String(phone||'').replace(/\D/g,'');
  return digits.length>=7&&digits.length<=15?digits:null;
};
function pickupTime(booking,de){
  const instant=booking.pickupAtUtc||booking.pickupDateTime;
  if(!instant)return '—';
  const date=new Date(instant);
  if(!Number.isFinite(date.getTime()))return e(booking.pickupDateTime||'—');
  return new Intl.DateTimeFormat(de?'de-AT':'en-GB',{timeZone:'Europe/Vienna',
    dateStyle:'full',timeStyle:'short'}).format(date)+' (Salzburg)';
}
function fareRows(booking,de){
  const pricing=booking.pricing||{};
  const gross=Number(pricing.grossTotal||0);
  const discount=Number(pricing.discountAmount||0);
  const rows=[];
  if(discount>0){
    rows.push([label(de,'Fare before discounts','Fahrpreis vor Rabatten'),euro(gross+discount)]);
    rows.push([label(de,'Discounts','Rabatte'),'−'+euro(discount)]);
  }
  rows.push([label(de,'Total, VAT and tolls included','Gesamtpreis inkl. MwSt. und Maut'),euro(gross)]);
  return rows;
}
function payment(booking,de){
  if(booking.paymentMethod==='PAY_TO_DRIVER_CASH')return label(de,'Cash due to driver','Barzahlung beim Fahrer');
  if(booking.paymentStatus==='PAID_TEST_MODE')return label(de,'Paid online — TEST MODE','Online bezahlt — TESTMODUS');
  if(booking.paymentStatus==='PAID')return label(de,'Paid online','Online bezahlt');
  return label(de,'Card payment incomplete','Kartenzahlung nicht abgeschlossen');
}
function status(booking,de){
  if(booking.status==='CONFIRMED')return label(de,'Confirmed','Bestätigt');
  if(booking.status==='CANCELLED')return label(de,'Cancelled','Storniert');
  return label(de,'Awaiting card payment','Wartet auf Kartenzahlung');
}
function row(title,value){
  if(value===null||value===undefined||value==='')return '';
  return `<tr><td style="padding:11px 0;border-bottom:1px solid #e8ebef;vertical-align:top;word-break:break-word">
  <span style="display:block;color:#526075;font-size:12px;line-height:1.4">${e(title)}</span>
  <strong style="display:block;margin-top:3px;color:#152039;font-size:15px;line-height:1.45;font-weight:600;word-break:break-word">${e(value)}</strong></td></tr>`;
}
function button(text,url){
  if(!url)return '';
  return `<p style="margin:0 0 9px"><a href="${e(url)}" style="display:block;padding:15px 12px;border-radius:5px;background:#10203b;color:#fff;text-align:center;text-decoration:none;font-size:15px;line-height:1.3;font-weight:700;word-break:break-word">${e(text)}</a></p>`;
}
function shell({de,eyebrow,title,lead,reference,rows,actions='',footnote='',testMode=false}){
  const html=`<!doctype html><html lang="${de?'de':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | PETRANS</title></head>
<body style="margin:0;background:#edf0f3;color:#152039;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#edf0f3"><tr><td align="center" style="padding:8px 8px 20px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;background:#fff">
<tr><td style="background:#0b1425;padding:16px 18px;border-bottom:3px solid #c5a059">
<img src="${e(logoUrl())}" alt="PETRANS" width="48" height="48" style="display:inline-block;vertical-align:middle;width:48px;height:auto">
<span style="display:inline-block;vertical-align:middle;margin-left:9px;color:#fff;font:700 19px Georgia,serif;letter-spacing:1px">PETRANS</span>
<div style="color:#d4bd88;font-size:10px;letter-spacing:1px;margin-top:5px">TAXI &amp; TOUR SALZBURG</div></td></tr>
<tr><td style="padding:21px 18px 7px">
${testMode?'<p style="margin:0 0 15px;padding:9px;background:#fff2d9;color:#6e4300;font-weight:700;font-size:12px;line-height:1.4">CONTROLLED TEST BOOKING — DO NOT DISPATCH</p>':''}
<p style="margin:0;color:#8c6a31;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase">${e(eyebrow)}</p>
<h1 style="margin:7px 0 10px;font:700 25px/1.2 Arial,Helvetica,sans-serif;color:#10203b">${e(title)}</h1>
<p style="margin:0 0 16px;color:#34435a;font-size:15px;line-height:1.5">${e(lead)}</p>
<p style="margin:0;padding:12px;background:#f2f5f8;border-left:3px solid #c5a059;font-size:13px;line-height:1.5;word-break:break-word">
${de?'Buchungsreferenz':'Booking reference'}<br><strong style="font-size:17px;color:#10203b">${e(reference)}</strong></p></td></tr>
<tr><td style="padding:4px 18px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${rows.map(([a,b])=>row(a,b)).join('')}</table></td></tr>
${actions?`<tr><td style="padding:16px 18px 5px"><p style="margin:0 0 12px;color:#526075;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px">${de?'Aktionen':'Actions'}</p>${actions}</td></tr>`:''}
${footnote?`<tr><td style="padding:9px 18px 20px;color:#526075;font-size:13px;line-height:1.5;word-break:break-word">${e(footnote)}</td></tr>`:''}
<tr><td style="background:#0b1425;padding:18px;color:#c9d0dc;font-size:12px;line-height:1.6;word-break:break-word">
<strong style="color:#d4bd88">PETRANS Taxi &amp; Tour Salzburg</strong><br>
<a href="tel:+436601640064" style="color:#fff">+43 660 1640064</a><br>
<a href="mailto:info@petranstaxisalzburg.com" style="color:#fff">info@petranstaxisalzburg.com</a><br>
${de?'Private Fahrten und Touren in Salzburg':'Private transfers and tours in Salzburg'}</td></tr>
</table></td></tr></table></body></html>`;
  return html;
}
function sharedRows(booking,de){
  const passenger=Number(booking.passengerCount||0);
  const rows=[
    [label(de,'Status','Status'),status(booking,de)],
    [label(de,'Pickup','Abholung'),booking.pickupAddress],
    [label(de,'Destination','Ziel'),booking.dropoffAddress],
    [label(de,'Pickup date and local time','Abholdatum und Ortszeit'),pickupTime(booking,de)]
  ];
  if(booking.returnDateTime)rows.push([label(de,'Return pickup','Rückfahrt'),booking.returnDateTime.replace('T',' ')+' (Salzburg)']);
  if(booking.flightNumber)rows.push([label(de,'Flight number','Flugnummer'),normalizeFlightNumber(booking.flightNumber)||booking.flightNumber]);
  if(booking.flightArrivalDateTime)rows.push([label(de,'Expected flight arrival (local)','Erwartete Flugankunft (Ortszeit)'),
    booking.flightArrivalDateTime.replace('T',' ').slice(0,16)+' (Salzburg)']);
  rows.push([label(de,'Vehicle','Fahrzeug'),String(booking.vehicleCategory||'').replace(/_/g,' ')]);
  rows.push([label(de,'Passengers','Fahrgäste'),passenger]);
  rows.push([label(de,'Large / cabin bags','Große Koffer / Handgepäck'),`${booking.largeLuggageCount||0} / ${booking.cabinBagsCount||0}`]);
  rows.push(...fareRows(booking,de));
  rows.push([label(de,'Payment','Zahlung'),payment(booking,de)]);
  return rows;
}
function buildCustomerEmail(booking){
  const de=booking.customer?.preferredLanguage==='de';
  const confirmed=booking.status==='CONFIRMED';
  const title=confirmed?label(de,'Your booking is confirmed','Ihre Buchung ist bestätigt'):
    label(de,'Complete your payment','Schließen Sie Ihre Zahlung ab');
  const name=booking.customer?.fullName||label(de,'Guest','Gast');
  const lead=confirmed
    ?label(de,`Hello ${name}, your PETRANS journey is confirmed. Keep this reference for your driver.`,
      `Guten Tag ${name}, Ihre PETRANS Fahrt ist bestätigt. Bitte halten Sie diese Referenz bereit.`)
    :label(de,`Hello ${name}, your journey is reserved while card payment is completed.`,
      `Guten Tag ${name}, Ihre Fahrt ist bis zum Abschluss der Kartenzahlung vorgemerkt.`);
  const airport=isAirportPickup(booking.pickupAddress);
  const note=airport
    ?label(de,'Meet your driver in the arrivals hall with a name board. Allow up to 60 minutes from landing. Check your flight details with the driver; external flight tracking is a shortcut, not automatic monitoring.',
      'Ihr Fahrer erwartet Sie mit Namensschild in der Ankunftshalle. Ab der Landung sind bis zu 60 Minuten Wartezeit inklusive. Externe Flugverfolgung ist nur eine Verknüpfung, keine automatische Überwachung.')
    :label(de,'Your driver will meet you at the pickup address. Ten minutes of waiting are included.',
      'Ihr Fahrer erwartet Sie an der Abholadresse. Zehn Minuten Wartezeit sind inklusive.');
  const rows=sharedRows(booking,de);
  const actions=button(label(de,'View your account','Konto öffnen'),publicOrigin()+(de?'/de/account.html':'/account.html'))+
    button(label(de,'Contact PETRANS','PETRANS kontaktieren'),'https://wa.me/436601640064');
  const html=shell({de,eyebrow:label(de,'Journey details','Fahrtdetails'),title,lead,reference:booking.reference,rows,actions,
    footnote:note+' '+label(de,'Free cancellation up to 24 hours before pickup.','Kostenlose Stornierung bis 24 Stunden vor Abholung.'),
    testMode:booking.testMode});
  const text=[title,lead,`${label(de,'Reference','Referenz')}: ${booking.reference}`,
    ...rows.map(([a,b])=>`${a}: ${b}`),note,
    label(de,'Account','Konto')+': '+publicOrigin()+(de?'/de/account.html':'/account.html'),
    'PETRANS +43 660 1640064 · info@petranstaxisalzburg.com'].join('\n');
  return {subject:`${title} · ${booking.reference} | PETRANS`,html,text};
}
function ownerActions(booking,boardUrl){
  const phone=safePhone(booking.customer?.phoneNumber);
  const flight=flightTrackingUrl(booking.flightNumber);
  return [
    boardUrl&&['Open meeting board',boardUrl],
    boardUrl&&['Download meeting board',boardUrl+'&format=print'],
    flight&&['Track flight',flight],
    booking.pickupAddress&&['Navigate to pickup',mapUrl(booking.pickupAddress)],
    booking.dropoffAddress&&['Navigate to destination',mapUrl(booking.dropoffAddress)],
    phone&&['Call passenger','tel:+'+phone],
    phone&&['WhatsApp passenger','https://wa.me/'+phone]
  ].filter(Boolean);
}
function buildOwnerAlert(booking,boardUrl=null){
  const de=booking.customer?.preferredLanguage==='de';
  const rows=[
    [label(de,'Passenger','Fahrgast'),booking.customer?.fullName],
    [label(de,'Email','E-Mail'),booking.customer?.email],
    [label(de,'Phone','Telefon'),booking.customer?.phoneNumber],
    ...sharedRows(booking,de),
    [label(de,'Child seats: baby / child / booster','Kindersitze: Baby / Kind / Sitzerhöhung'),
      `${booking.babySeatsCount||0} / ${booking.childSeatsCount||0} / ${booking.boosterSeatsCount||0}`],
    [label(de,'Ski equipment','Skiausrüstung'),booking.skiEquipmentCount||0],
    [label(de,'Intermediate stops','Zwischenstopps'),booking.intermediateStopsCount||0],
    [label(de,'Customer instructions','Kundenhinweise'),booking.specialRequests||'—']
  ];
  if(booking.flightNumber)rows.push([label(de,'Flight tracking','Flugverfolgung'),
    `${normalizeFlightNumber(booking.flightNumber)} — ${booking.pickupDateTime?.slice(0,10)||''}`]);
  const actions=ownerActions(booking,boardUrl);
  const title=label(de,'New confirmed booking','Neue bestätigte Buchung');
  const html=shell({de,eyebrow:label(de,'Operator notice','Fahrerinformation'),title,
    lead:label(de,'All details and shortcuts needed to fulfil this journey are below.',
      'Alle Angaben und Aktionen für diese Fahrt finden Sie unten.'),
    reference:booking.reference,rows,actions:actions.map(([name,url])=>button(name,url)).join(''),
    testMode:booking.testMode,footnote:label(de,'External flight tracking is a shortcut; verify the flight and arrival date before departure.',
      'Externe Flugverfolgung ist eine Verknüpfung; prüfen Sie Flug und Ankunftsdatum vor Abfahrt.')});
  const text=[booking.testMode?'CONTROLLED TEST BOOKING — DO NOT DISPATCH':null,title,
    `Reference: ${booking.reference}`,...rows.map(([a,b])=>`${a}: ${b}`),
    ...actions.map(([name,url])=>`${name}: ${url}`)].filter(Boolean).join('\n');
  const whatsAppText=[booking.testMode?'⚠️ CONTROLLED TEST — DO NOT DISPATCH':'🚘 PETRANS · NEW CONFIRMED BOOKING',
    `Ref: ${booking.reference}`,`Passenger: ${booking.customer?.fullName||'—'}`,
    `Contact: ${booking.customer?.phoneNumber||'—'} · ${booking.customer?.email||'—'}`,
    `Pickup: ${booking.pickupAddress}`,`Destination: ${booking.dropoffAddress}`,
    `Time: ${pickupTime(booking,false)}`,
    booking.flightNumber?`Flight: ${normalizeFlightNumber(booking.flightNumber)}`:'',
    booking.flightArrivalDateTime?`Expected arrival: ${booking.flightArrivalDateTime.replace('T',' ').slice(0,16)} (Salzburg)`:'',
    `Vehicle: ${String(booking.vehicleCategory||'').replace(/_/g,' ')} · ${booking.passengerCount} pax`,
    `Bags: ${booking.largeLuggageCount||0} large · ${booking.cabinBagsCount||0} cabin`,
    `Seats: baby ${booking.babySeatsCount||0} · child ${booking.childSeatsCount||0} · booster ${booking.boosterSeatsCount||0}`,
    `Ski gear: ${booking.skiEquipmentCount||0}`,
    booking.intermediateStopsCount?`Intermediate stops: ${booking.intermediateStopsCount}`:'',
    booking.serviceType==='TOUR'?`Water: ${booking.waterPreference||'STILL'}`:'',
    `Contact preference: ${booking.customer?.commChannel||'WHATSAPP_EMAIL'}`,
    `Fare: ${euro(booking.pricing?.grossTotal)} · ${payment(booking,false)}`,
    booking.specialRequests?`Notes: ${booking.specialRequests}`:'',
    ...actions.map(([name,url])=>`${name}: ${url}`)].filter(Boolean).join('\n');
  return {recipientPhone:'+436601640064',recipientEmail:'info@petranstaxisalzburg.com',subject:`${title} · ${booking.reference} | PETRANS`,
    html,text,whatsAppText};
}
function buildLifecycleEmail(booking,eventType){
  const de=booking.customer?.preferredLanguage==='de';
  const titles={
    payment_confirmed:label(de,'Payment received','Zahlung eingegangen'),
    owner_accepted:label(de,'Booking confirmed','Buchung bestätigt'),
    owner_cancelled:label(de,'Booking cancelled','Buchung storniert')
  };
  const title=titles[eventType];
  if(!title)throw Error('Unsupported notification event');
  const lead=eventType==='payment_confirmed'
    ?label(de,'Your online payment has been verified and your booking is confirmed.',
      'Ihre Online-Zahlung wurde geprüft und Ihre Buchung ist bestätigt.')
    :eventType==='owner_cancelled'
      ?label(de,'This booking has been cancelled. Contact PETRANS if you need help.',
        'Diese Buchung wurde storniert. Kontaktieren Sie PETRANS, wenn Sie Hilfe benötigen.')
      :label(de,'Your journey is confirmed.','Ihre Fahrt ist bestätigt.');
  const rows=sharedRows(booking,de);
  return {subject:`${title} · ${booking.reference} | PETRANS`,
    html:shell({de,eyebrow:label(de,'Booking update','Buchungsaktualisierung'),title,lead,reference:booking.reference,rows,
      actions:button(label(de,'Contact PETRANS','PETRANS kontaktieren'),'https://wa.me/436601640064'),testMode:booking.testMode}),
    text:[title,lead,`Reference: ${booking.reference}`,...rows.map(([a,b])=>`${a}: ${b}`),
      'PETRANS +43 660 1640064 · info@petranstaxisalzburg.com'].join('\n')};
}
module.exports={buildCustomerEmail,buildOwnerAlert,buildLifecycleEmail,ownerActions};
