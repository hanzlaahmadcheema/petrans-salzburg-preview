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
  const size=Math.max(48,Math.min(250,Math.floor(1650/Math.max(longest,1))));
  const gap=Math.min(170,Math.floor(size*1.18));
  const start=610-(lines.length-1)*gap/2;
  const text=lines.map((line,index)=>`<text x="960" y="${start+index*gap}" text-anchor="middle" font-family="Noto Sans Display" font-size="${size}" font-weight="800" fill="#fff">${line}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1920 1080" width="${width}" height="${height}"><rect width="1920" height="1080" fill="#071423"/><rect width="1920" height="12" fill="#c5a059"/><image x="870" y="65" width="180" height="180" xlink:href="data:image/png;base64,${logo}"/><text x="960" y="295" text-anchor="middle" font-family="Noto Sans Display" font-size="57" font-weight="700" letter-spacing="10" fill="#e8d1a2">PETRANS</text><text x="960" y="388" text-anchor="middle" font-family="Noto Sans Display" font-size="29" letter-spacing="12" fill="#c5a059">WELCOME</text>${text}</svg>`;
}

const boardHtml=require('./meeting-board-page');

module.exports={eligible,access,authorized,boardSvg,boardHtml};
