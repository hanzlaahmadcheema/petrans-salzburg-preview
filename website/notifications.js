/**
 * PETRANS Taxi & Tour Salzburg — Transactional Notification & Dispatch Engine
 * 
 * Handles automated dual-channel dispatch:
 * 1. Customer Confirmation Request Email (Branded HTML + Plaintext)
 * 2. Owner Operational Alert (WhatsApp Dispatch Manifest + Email)
 * 3. Durable per-booking delivery state, plus a local QA outbox file
 */

const fs = require('fs');
const { createHash } = require('node:crypto');
const path = require('path');
const ViennaTime = require('./public/vienna-time');
const {isAirportPickup:airportPickup}=require('./validate-booking');
const claimNotification=require('./notification-lease');

const NOTIFICATIONS_FILE = path.join(process.env.PETRANS_DATA_DIR || path.join(__dirname, 'data'), 'notifications.json');

// Ensure notifications store file exists
function loadOutbox() {
  try {
    if (fs.existsSync(NOTIFICATIONS_FILE)) {
      const rows = JSON.parse(fs.readFileSync(NOTIFICATIONS_FILE, 'utf8'));
      if (!Array.isArray(rows)) throw Error('Invalid outbox');
      return rows;
    }
  } catch (err) {
    console.warn('[Notifications] Could not read outbox.');
    throw Error('Notification outbox unavailable');
  }
  return [];
}

function saveOutbox(outbox) {
  try {
    const dir = path.dirname(NOTIFICATIONS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(NOTIFICATIONS_FILE + '.tmp', JSON.stringify(outbox.slice(0, 200), null, 2), {mode:0o600,flush:true});
    fs.renameSync(NOTIFICATIONS_FILE + '.tmp', NOTIFICATIONS_FILE);
  } catch (err) {
    console.error('[Notifications] Failed to persist outbox.');
    throw Error('Notification outbox unavailable');
  }
}

/**
 * Generate luxury responsive HTML customer confirmation email
 */
function buildCustomerEmail(booking) {
  const isDe = booking.customer?.preferredLanguage === 'de';
  const isTour = booking.serviceType === 'TOUR';
  const routeText = `${booking.pickupAddress} → ${booking.dropoffAddress}` +
    (isTour ? ` · ${booking.tourHours} h` : '') +
    (booking.returnDateTime ? ` · ${isDe ? 'Rückfahrt' : 'Return'} ${booking.returnDateTime.replace('T',' ').slice(0,16)}` : '');

  const grossTotal = Number(booking.pricing?.grossTotal || 0).toFixed(2);
  const vatAmount = Number(booking.pricing?.vatAmount || 0).toFixed(2);
  const netTotal = Number(booking.pricing?.netTotal || 0).toFixed(2);

  const instant = booking.pickupAtUtc || ViennaTime.toUtc(booking.pickupDateTime);
  const locale = isDe ? 'de-AT' : 'en-GB';
  const pickupDateFormatted = instant
    ? new Date(instant).toLocaleDateString(locale, {
        timeZone: 'Europe/Vienna', weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
      })
    : booking.pickupDateTime?.slice(0,10) || '—';
  const pickupTimeFormatted = instant
    ? new Date(instant).toLocaleTimeString(locale, {
        timeZone: 'Europe/Vienna', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      })
    : booking.pickupDateTime?.slice(11,16) || '—';
  const pickupZone=instant?new Intl.DateTimeFormat(locale,{timeZone:'Europe/Vienna',timeZoneName:'short'})
    .formatToParts(new Date(instant)).find(part=>part.type==='timeZoneName')?.value || 'Europe/Vienna':'Europe/Vienna';

  const isAirportPickup = airportPickup(booking.pickupAddress);

  const html = `<!DOCTYPE html>
<html lang="${isDe ? 'de' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isDe ? 'Buchungsanfrage erhalten — PETRANS Salzburg' : 'Booking Request Received — PETRANS Salzburg'}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0B0F19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #F8FAFC;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0B0F19; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #161F30; border-radius: 16px; border: 1px solid rgba(197, 160, 89, 0.3); overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
          <!-- Header -->
          <tr>
            <td style="background-color: #0B0F19; padding: 28px 32px; border-bottom: 1px solid rgba(197, 160, 89, 0.25); text-align: center;">
              <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px; color: #C5A059; text-transform: uppercase; font-family: Georgia, serif;">PETRANS</h1>
              <p style="margin: 4px 0 0 0; font-size: 11px; letter-spacing: 1.5px; color: #94A3B8; text-transform: uppercase;">${isDe ? 'Taxi &amp; Tour Salzburg • Privatfahrservice' : 'Taxi &amp; Tour Salzburg • Driver Service'}</p>
            </td>
          </tr>

          <!-- Status Banner -->
          <tr>
            <td style="padding: 24px 32px 8px 32px; text-align: center;">
              <span style="display: inline-block; padding: 6px 16px; border-radius: 9999px; background-color: rgba(197, 160, 89, 0.15); border: 1px solid #C5A059; color: #C5A059; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">
                ${isDe ? 'Buchungsanfrage eingegangen — Wartet auf Bestätigung' : 'Booking Request Received — Pending Operator Confirmation'}
              </span>
              <p style="margin: 16px 0 0 0; font-size: 14px; color: #E2E8F0; line-height: 1.6;">
                ${isDe ? `Guten Tag <strong>${escapeHtml(booking.customer?.fullName || 'Geschätzter Gast')}</strong>,<br>vielen Dank für Ihre Buchung bei PETRANS Salzburg. Ihre Anfrage wurde direkt an unseren Geschäftsführer und Fahrer <strong>Omar Farooq</strong> übermittelt.` : `Dear <strong>${escapeHtml(booking.customer?.fullName || 'Valued Guest')}</strong>,<br>Thank you for choosing PETRANS Salzburg. Your reservation request has been received and routed directly to our chief driver, <strong>Omar Farooq</strong>.`}
              </p>
              <div style="margin-top: 12px; font-size: 13px; color: #94A3B8;">
                ${isDe ? 'Buchungsreferenz' : 'Booking Reference'}: <strong style="color: #F8FAFC; font-family: monospace; font-size: 15px;">${escapeHtml(booking.reference)}</strong>
              </div>
            </td>
          </tr>

          <!-- Reservation Summary Box -->
          <tr>
            <td style="padding: 16px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0B0F19; border-radius: 12px; border: 1px solid #334155; padding: 20px;">
                <tr>
                  <td style="padding-bottom: 12px; border-bottom: 1px solid #1E293B;">
                    <div style="font-size: 11px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px;">${isDe ? 'Leistung / Strecke' : 'Service / Route'}</div>
                    <div style="font-size: 15px; font-weight: 700; color: #F8FAFC; margin-top: 2px;">${escapeHtml(routeText)}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; border-bottom: 1px solid #1E293B;">
                    <div style="font-size: 11px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px;">${isDe ? 'Abholdatum &amp; Uhrzeit' : 'Pickup Date &amp; Time'}</div>
                    <div style="font-size: 14px; font-weight: 600; color: #F8FAFC; margin-top: 2px;">
                      ${escapeHtml(pickupDateFormatted)} ${isDe ? 'um' : 'at'} ${escapeHtml(pickupTimeFormatted)} ${escapeHtml(pickupZone)}
                      ${booking.flightNumber ? `<span style="color: #34D399; margin-left: 8px;">(${isDe ? 'Flug' : 'Flight'}: ${escapeHtml(booking.flightNumber)})</span>` : ''}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; border-bottom: 1px solid #1E293B;">
                    <div style="font-size: 11px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px;">${isDe ? 'Fahrzeug &amp; Personen' : 'Fleet &amp; Capacity'}</div>
                    <div style="font-size: 14px; font-weight: 600; color: #F8FAFC; margin-top: 2px;">
                      ${escapeHtml(booking.vehicleCategory?.replace('_', ' ') || 'Mercedes-Benz V-Class')} • 
                      ${booking.passengerCount} ${isDe ? 'Passagiere' : 'Passengers'} • ${booking.largeLuggageCount} ${isDe ? 'Koffer' : 'Suitcases'}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top: 14px;">
                    <div style="display: flex; justify-content: space-between; align-items: baseline;">
                      <div>
                        <div style="font-size: 11px; color: #94A3B8; text-transform: uppercase;">${isDe ? 'Garantierter Fixpreis (inkl. 20 % MwSt. &amp; Maut)' : 'Total Fixed Price (Incl. 20% VAT &amp; Tolls)'}</div>
                        <div style="font-size: 11px; color: #64748B;">${isDe ? 'Netto' : 'Net'}: €${netTotal} + ${isDe ? 'MwSt. (20 %)' : 'VAT (20%)'}: €${vatAmount}</div>
                      </div>
                      <div style="font-size: 22px; font-weight: 700; color: #C5A059; font-family: monospace;">€${grossTotal}</div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Driver Meeting Point & Flight Delay Policy -->
          <tr>
            <td style="padding: 8px 32px 16px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: rgba(197, 160, 89, 0.08); border-left: 3px solid #C5A059; padding: 14px 16px; border-radius: 4px;">
                <tr>
                  <td>
                    <div style="font-size: 12px; font-weight: 700; color: #C5A059; text-transform: uppercase; letter-spacing: 0.5px;">${isDe ? 'Treffpunkt &amp; Wartezeit' : 'Driver Meet &amp; Greet Policy'}</div>
                    <p style="margin: 4px 0 0 0; font-size: 12px; color: #CBD5E1; line-height: 1.5;">
                      ${isAirportPickup
                        ? (isDe ? '<strong>Flughafen Salzburg Ankunftshalle:</strong> Ihr Fahrer erwartet Sie persönlich in der Ankunftshalle mit einem digitalen Namensschild. Wir verfolgen Ihren Flug in Echtzeit — <strong>60 Minuten kostenlose Wartezeit</strong> ab tatsächlicher Landung sind inklusive.' : '<strong>Salzburg Airport Arrival Hall:</strong> Your personal driver will greet you inside the Arrival Hall holding a digital Name Board with your name. We monitor your flight live—<strong>60 minutes complimentary waiting time</strong> is included from actual touchdown.')
                        : (isDe ? '<strong>Direkte Hotel-/Adressabholung:</strong> Ihr Fahrer erwartet Sie zur vereinbarten Zeit in der Hotellobby bzw. an Ihrer Haustür (10 Minuten kostenlose Wartezeit inklusive).' : '<strong>Direct Hotel / Address Pickup:</strong> Your driver will meet you in the hotel lobby or at your doorstep at the confirmed time, with 10 minutes complimentary waiting included.')}
                    </p>
                    <p style="margin: 6px 0 0 0; font-size: 11px; color: #94A3B8;">
                      ${isDe ? 'Kostenlose Stornierung oder Änderung bis 24 Stunden vor der vereinbarten Abholung.' : 'Free cancellation or schedule adjustment is permitted up to 24 hours prior to scheduled pickup.'}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Direct WhatsApp Action Button -->
          <tr>
            <td style="padding: 12px 32px 28px 32px; text-align: center;">
              <a href="https://wa.me/436601640064?text=${encodeURIComponent(isDe ? `Hallo Omar, ich habe die Bestätigung für meine Buchungsanfrage ${booking.reference} erhalten. Können Sie die Fahrt bitte bestätigen?` : `Hello Omar, I received confirmation for booking request ${booking.reference}. Could you please confirm dispatch?`)}"
                 style="display: inline-block; background-color: #25D366; color: #FFFFFF; font-weight: 700; font-size: 14px; text-decoration: none; padding: 12px 28px; border-radius: 8px; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);">
                ${isDe ? 'Direkt per WhatsApp mit Fahrer Omar chatten' : 'Chat Directly with Driver Omar on WhatsApp'}
              </a>
              <div style="margin-top: 10px; font-size: 12px; color: #94A3B8;">
                ${isDe ? 'Telefon-Dispo' : 'Phone Dispatch'}: <a href="tel:+436601640064" style="color: #C5A059; text-decoration: none;">+43 660 1640064</a> • ${isDe ? '24/7 erreichbar' : 'Available 24/7'}
              </div>
            </td>
          </tr>

          <!-- Sub-Footer Legal -->
          <tr>
            <td style="background-color: #0B0F19; padding: 20px 32px; border-top: 1px solid #1E293B; text-align: center; font-size: 11px; color: #64748B; line-height: 1.5;">
              ${isDe ? 'PETRANS Taxi &amp; Tour Salzburg e.U. • Konzessioniertes österreichisches Personenbeförderungsunternehmen.<br>Gemäß FAGG § 8. Mercedes-Benz, V-Class und Vito sind eingetragene Marken der Mercedes-Benz Group AG.' : 'PETRANS Taxi &amp; Tour Salzburg e.U. • Official Austrian Licensed Driver &amp; Passenger Transport.<br>In full compliance with Austrian FAGG § 8. Mercedes-Benz, V-Class, and Vito are registered trademarks of Mercedes-Benz Group AG.'}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = isDe
    ? `PETRANS Taxi & Tour Salzburg
Buchungsanfrage erhalten [Referenz: ${booking.reference}]
Status: WARTET AUF BESTÄTIGUNG

Guten Tag ${booking.customer?.fullName || 'Geschätzter Gast'},

vielen Dank für Ihre Buchung bei PETRANS Salzburg. Ihre Anfrage wurde direkt an unseren Fahrer Omar Farooq weitergeleitet.

BUCHUNGSDETAILS:
- Leistung / Strecke: ${routeText}
- Datum & Uhrzeit: ${pickupDateFormatted} um ${pickupTimeFormatted} ${pickupZone} ${booking.flightNumber ? `(Flug: ${booking.flightNumber})` : ''}
- Fahrzeug: ${booking.vehicleCategory}
- Passagiere: ${booking.passengerCount} | Koffer: ${booking.largeLuggageCount}
- Gesamtpreis: €${grossTotal} (inkl. 20 % MwSt., Vignette & Maut)
- Zahlung: ${booking.paymentMethod}

TREFFPUNKT:
${isAirportPickup
  ? 'Flughafen Salzburg Ankunftshalle mit digitalem Namensschild. 60 Minuten kostenlose Wartezeit ab Landung inklusive.'
  : 'Ihr Fahrer erwartet Sie direkt an der Abholadresse (10 Minuten kostenlose Wartezeit inklusive).'}

Kostenlose Stornierung bis 24 Stunden vor der Abholung.

WhatsApp Direktkontakt: https://wa.me/436601640064
Telefon: +43 660 1640064
`
    : `PETRANS Taxi & Tour Salzburg
Booking Request Received [Reference: ${booking.reference}]
Status: PENDING OWNER CONFIRMATION

Dear ${booking.customer?.fullName || 'Valued Guest'},

Thank you for choosing PETRANS Salzburg. Your booking request has been received and routed directly to our chief driver, Omar Farooq.

RESERVATION DETAILS:
• Service / Route: ${routeText}
• Date & Time: ${pickupDateFormatted} at ${pickupTimeFormatted} ${pickupZone} ${booking.flightNumber ? `(Flight: ${booking.flightNumber})` : ''}
• Vehicle: ${booking.vehicleCategory}
• Passengers: ${booking.passengerCount} | Large Bags: ${booking.largeLuggageCount}
• Total Fare: €${grossTotal} (Includes 20% Austrian VAT, Vignette & Tolls)
• Payment: ${booking.paymentMethod}

MEET & GREET:
${isAirportPickup
  ? 'Salzburg Airport Arrival Hall with digital Name Board. 60 minutes free flight delay buffer included from verified touchdown.'
  : 'Your driver will meet you directly at the pickup address with 10 minutes free waiting.'}

Free cancellation up to 24 hours prior to scheduled pickup time.

Direct Driver WhatsApp: https://wa.me/436601640064
Phone Hotline: +43 660 1640064
`;

  return { html, text };
}

/**
 * Generate formatted WhatsApp alert and email manifest for Omar Farooq
 */
function buildOwnerAlert(booking) {
  const isTour = booking.serviceType === 'TOUR';
  const routeText = `${booking.pickupAddress} → ${booking.dropoffAddress}` +
    (isTour ? ` · ${booking.tourHours} h` : '');

  const cleanCustPhone = (booking.customer?.phoneNumber || '').replace(/[^0-9]/g, '');
  const grossTotal = Number(booking.pricing?.grossTotal || 0).toFixed(2);

  const whatsAppText = 
`🚗 *NEW BOOKING REQUEST — PETRANS SALZBURG*
*Reference:* ${booking.reference}
*Status:* PENDING YOUR CONFIRMATION

👤 *Guest:* ${booking.customer?.fullName || 'Guest'}
📞 *Phone:* ${booking.customer?.phoneNumber || 'N/A'}
📧 *Email:* ${booking.customer?.email || 'N/A'}
Preferred contact: ${booking.customer.commChannel}
Business invoice: ${booking.customer.isCompanyInvoice ? 'Requested — see private booking record' : 'No'}

📍 *Route:* ${routeText}
📅 *Date/Time:* ${booking.pickupDateTime}
${booking.returnDateTime ? 'Return: ' + booking.returnDateTime : ''}
✈️ *Flight:* ${booking.flightNumber || 'None'}
🚘 *Vehicle:* ${booking.vehicleCategory}
👥 *Pax/Bags:* ${booking.passengerCount} Pax • ${booking.largeLuggageCount} large • ${booking.cabinBagsCount} cabin
👶 *Seats/Ski:* Baby: ${booking.babySeatsCount || 0} | Child: ${booking.childSeatsCount || 0} | Booster: ${booking.boosterSeatsCount || 0} | Ski: ${booking.skiEquipmentCount || 0}
${isTour ? 'Water: ' + booking.waterPreference : 'Stops: ' + booking.intermediateStopsCount}
Guest notes: ${booking.specialRequests || 'None'}
💶 *Total Fare:* €${grossTotal} (Gross, 20% VAT incl.)
💳 *Payment:* ${booking.paymentMethod} / ${booking.paymentStatus}

⚡ *Quick Driver Actions:*
1. Call Customer: tel:${booking.customer?.phoneNumber}
2. WhatsApp Customer: https://wa.me/${cleanCustPhone}
3. Check payment and availability before confirming.`;

  return {
    recipientPhone: '+436601640064',
    recipientEmail: 'info@petranstaxisalzburg.com',
    whatsAppText,
    subject: `🚨 New Booking Request ${booking.reference}: ${routeText} [€${grossTotal}]`
  };
}

/**
 * A preview project can itself have a Production alias. Require explicit release opt-in.
 */
function liveModeEnabled() {
  return process.env.PETRANS_LIVE_MODE === 'true' &&
    (process.env.VERCEL_ENV || process.env.NODE_ENV) === 'production';
}

async function persistAcceptedChannel(records,reference,leaseToken,channel,entry){
  for(let attempt=0;attempt<3;attempt++){
    const current=await records.find(reference);
    if(current?.notification?.status==='ACCEPTED')return;
    if(current?.notification?.leaseToken!==leaseToken)throw Error('Notification lease changed');
    const notification={...current.notification,channels:{...current.notification.channels,[channel]:entry}};
    if(await records.update(current,{notification}))return;
  }
  throw Error('Accepted notification channel not saved');
}

async function dispatchBookingNotifications(booking) {
  const customerEmail = buildCustomerEmail(booking);
  const ownerAlert = buildOwnerAlert(booking);

  let notificationRecord = {
    id: `notif_${booking.id}_request`,
    bookingReference: booking.reference,
    timestamp: new Date().toISOString(),
    status: 'NOT_SENT',
    channels: {
      customerEmail: {
        to: booking.customer?.email,
        subject: booking.customer?.preferredLanguage === 'de'
          ? `Buchungsanfrage eingegangen: ${booking.reference} [Wartet auf Bestätigung] — PETRANS Salzburg`
          : `Booking Request Received: ${booking.reference} [Pending Confirmation] — PETRANS Salzburg`,
        dispatched: false,
        previewText: customerEmail.text.substring(0, 250)
      },
      ownerAlert: {
        toPhone: ownerAlert.recipientPhone,
        toEmail: ownerAlert.recipientEmail,
        subject: ownerAlert.subject,
        whatsAppManifest: ownerAlert.whatsAppText,
        dispatched: false
      }
    }
  };

  const enabled = process.env.NOTIFICATIONS_ENABLED === 'true' && liveModeEnabled();
  const records = require('./booking-store');
  if (enabled) {
    if (!process.env.BREVO_API_KEY) throw Error('Transactional email is not configured');
    const claim=await claimNotification(records,booking.reference,notificationRecord);
    if(claim.accepted)return claim.accepted;
    notificationRecord=claim.notification;
    await Promise.all(Object.entries(notificationRecord.channels).map(async ([channel, entry]) => {
      const prior = notificationRecord.channels[channel];
      if (prior?.dispatched) {
        notificationRecord.channels[channel] = prior;
        return;
      }
      const owner = channel === 'ownerAlert';
      const to = owner ? entry.toEmail : entry.to;
      if (!to){entry.lastOutcome='UNKNOWN';return;}
      try {
        // RFC 9562 UUIDv5, using the URL namespace and a distinct name per notification.
        const hash = createHash('sha1')
          .update(Buffer.from('6ba7b8119dad11d180b400c04fd430c8','hex'))
          .update('https://petranstaxisalzburg.com/notifications/' + booking.id + '/request/' + channel)
          .digest();
        hash[6] = (hash[6] & 0x0f) | 0x50;
        hash[8] = (hash[8] & 0x3f) | 0x80;
        const idempotencyKey = hash.subarray(0,16).toString('hex')
          .replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5');
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method:'POST', signal:AbortSignal.timeout(6000), redirect:'error',
          headers:{'api-key':process.env.BREVO_API_KEY, 'Content-Type':'application/json'},
          body:JSON.stringify({
            sender:{name:'PETRANS Salzburg', email:'info@petranstaxisalzburg.com'}, to:[{email:to}],
            subject:entry.subject, headers:{idempotencyKey},
            textContent:owner ? ownerAlert.whatsAppText : customerEmail.text,
            htmlContent:owner ? '<pre>' + escapeHtml(ownerAlert.whatsAppText) + '</pre>' : customerEmail.html
          })
        });
        const result = await response.json();
        if(!response.ok){
          entry.lastOutcome=response.status>=400 && response.status<500 && ![408,409].includes(response.status)?'REJECTED':'UNKNOWN';
          throw Error('Delivery rejected');
        }
        if(typeof result.messageId!=='string' || !result.messageId)throw Error('Delivery unverified');
        entry.dispatched = true;
        entry.lastOutcome='ACCEPTED';
        entry.brevoMessageId = result.messageId;
        await persistAcceptedChannel(records,booking.reference,notificationRecord.leaseToken,channel,entry);
      } catch {
        if(!entry.dispatched && entry.lastOutcome!=='REJECTED')entry.lastOutcome='UNKNOWN';
        console.error(entry.dispatched ? '[Notifications] Accepted email state not saved' : '[Notifications] Email request failed', booking.reference, channel);
      }
    }));
    notificationRecord.status = Object.values(notificationRecord.channels).every(c => c.dispatched) ? 'ACCEPTED' : 'DELIVERY_INCOMPLETE';
    if(notificationRecord.status!=='ACCEPTED' && (notificationRecord.attemptCount>=5 ||
      Object.values(notificationRecord.channels).some(c=>!c.dispatched && c.lastOutcome==='UNKNOWN'))){
      notificationRecord.status='RECONCILIATION_REQUIRED';
    }
  } else {
    console.warn('[Notifications] Email disabled', booking.reference);
  }

  const current = await records.find(booking.reference);
  if (current?.notification?.status === 'ACCEPTED') return current.notification;
  if(enabled && current?.notification?.leaseToken!==notificationRecord.leaseToken)throw Error('Notification lease changed');
  for (const channel of Object.keys(notificationRecord.channels)) {
    const accepted = current?.notification?.channels?.[channel];
    if (accepted?.dispatched) notificationRecord.channels[channel] = accepted;
  }
  if (Object.values(notificationRecord.channels).every(entry => entry.dispatched)) notificationRecord.status = 'ACCEPTED';
  if(enabled){
    notificationRecord.leaseToken=null;notificationRecord.leaseExpiresAt=null;
    notificationRecord.nextAttemptAt=notificationRecord.status==='DELIVERY_INCOMPLETE'
      ? new Date(Date.now()+Math.min(3600000,60000*2**Math.min(notificationRecord.attemptCount-1,6))).toISOString():null;
  }
  if (!current || !await records.update(current, {notification:notificationRecord})) {
    // A concurrent caller may already have recorded both accepted messages.
    const latest = await records.find(booking.reference);
    if (latest?.notification?.status === 'ACCEPTED') return latest.notification;
    throw Error('Notification state not saved');
  }
  if (process.env.PETRANS_BOOKING_STORE !== 'supabase' && !process.env.VERCEL && !process.env.UPSTASH_REDIS_REST_URL) saveOutbox([notificationRecord,...loadOutbox()]);
  if (notificationRecord.status === 'DELIVERY_INCOMPLETE') throw Error('Notification delivery incomplete');
  if (notificationRecord.status === 'RECONCILIATION_REQUIRED') throw Error('Notification needs provider reconciliation');
  return notificationRecord;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = {
  liveModeEnabled,
  buildCustomerEmail,
  buildOwnerAlert,
  dispatchBookingNotifications,
  loadOutbox
};
