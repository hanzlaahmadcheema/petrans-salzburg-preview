# PETRANS owner review drafts

Keep these drafts out of the public site until completed and reviewed. Use [WKO guidance for a registered sole trader](https://www.wko.at/internetrecht/website-impressum-eu) to check which disclosures apply. The owner confirmed the registered business address and Omar Farooq spelling on 14 December 2026. The [public WKO company entry](https://firmen.wko.at/petrans-taxi-und-tour-salzburg-eu/salzburg/25b79c72-b2af-4356-bcae-e031af28cd9e) independently lists the proprietor, office, company register and trade authority below. Confirm VAT identification if applicable, media owner, editorial purpose, chamber and applicable trade rules. Have an Austrian adviser check the final German and English text and cancellation/refund process.

## Imprint / Impressum

PETRANS Taxi & Tour Salzburg e.U. • Ignaz Harrer Strasse 45/8, 5020 Salzburg, Austria / Österreich

Proprietor / Inhaber: Omar Farooq
Firmenbuchnummer: FN 691542z • Firmengericht: Landesgericht Salzburg
GISA-Zahl: 39923059 • Behörde gem. ECG: Magistrat der Stadt Salzburg

Private taxi services, airport and intercity transfers and private day tours.
Private Taxifahrten, Flughafen- und Städte­transfers sowie private Tagestouren.

Telephone / Telefon & WhatsApp +43 660 1640064
E-Mail info@petranstaxisalzburg.com

WKO currently lists a taxi trade authorization with one passenger car. The website advertises several vehicle classes. The owner must substantiate whether additional vehicles are operated through licensed partners and approve accurate fleet wording before publication. Do not imply each model is owned or always available.

## Privacy / Datenschutz

Contact PETRANS at info@petranstaxisalzburg.com about your data. To handle a request we use contact details, trip details, travel times, the number of passengers, selected extras and the payment status. Provide only information needed for your ride. Card details are entered with Stripe. PETRANS receives a payment reference and status. Address search, routing and maps use external providers. A draft can remain in your browser. On shared devices, clear the site's stored data after use. Do not enter payment details in chat.

Bei Fragen zu Ihren Daten erreichen Sie PETRANS unter info@petranstaxisalzburg.com. Zur Bearbeitung der Anfrage verwenden wir Kontaktdaten, Fahrtdaten, Reisezeiten, Fahrgastzahl, ausgewählte Extras und Zahlungsstatus. Bitte geben Sie nur für die Fahrt benötigte Informationen an. Kartendaten geben Sie bei Stripe ein. PETRANS erhält eine Zahlungsreferenz und den Zahlungsstatus. Adresssuche, Routenplanung und Karten nutzen externe Anbieter. Ein Entwurf kann im Browser gespeichert bleiben. Löschen Sie auf gemeinsam genutzten Geräten nach der Nutzung die Websitedaten. Geben Sie im Chat keine Zahlungsdaten ein.

Before publication inventory actual recipients, hosting regions, map requests, chat, email, payments and browser storage. Document purposes and legal bases, retention, transfers and safeguards, controller details, applicable rights and complaint channel. Review optional scripts and consent before loading them. See [GDPR Articles 12–14](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng).

### Data flows to confirm before approval

| Function | Observed behavior or implemented data flow | Owner verification needed |
|---|---|---|
| Page delivery and maps | BrowserOS observed browser requests to Iconify, Google AJAX, Vercel Live and the public OSRM host on both Preview homepages. OSRM receives route coordinates. Leaflet loads map tiles from OpenStreetMap when the map is used. Express proxies Photon address searches and reverse lookups. | Confirm the production asset and mapping providers, processors, regions, limits and retention. Check the production network inventory again after release configuration is set. |
| Booking and browser storage | The trip draft uses browser storage and can retain route details. Contact and invoice drafts, remembered guest contact values and private receipt proof are tab scoped. Express can persist submitted bookings and payment state to PostgreSQL. | Approve retention and deletion periods for bookings, backups, invoices, abandoned requests and logs. Confirm who can access records and how requests for access, correction or deletion are handled. |
| Stripe and notifications | Hosted Stripe Checkout handles card entry. The app stores booking/payment references and status. Brevo is implemented for transactional mail, subject to configuration and delivery acceptance. The WhatsApp links open the verified business number. | Confirm the launch processors, notice contents, sender, retention and dispatch process. Confirm how delivery failures, cancellation requests and refunds are handled. |
| Concierge and accounts | The app can send bounded conversation context to Groq when configured. Customer accounts are designed to use Supabase Auth and Google OAuth. The prior successful Preview check began with accounts disabled. | Confirm which services are enabled at launch, their disclosures and retention. Confirm that marketing remains separate from transactional mail and approve the consent process before enabling it. |

## Booking and cancellation / Buchung und Stornierung

All prices are in euros and include VAT, tolls and tunnel charges. You can pay by card online or in cash to the driver. Payment does not confirm a ride. Your request awaits owner confirmation. Expect a reply by WhatsApp or email within 15–30 minutes. Cancellation is free up to 24 hours before pickup. For changes or cancellation, contact PETRANS with your booking reference. Airport pickup includes flight tracking, a name board in the arrivals hall and 60 minutes of waiting time after landing. Hotel pickup includes 10 minutes of waiting time. Child seats and ski equipment transport in vans are free. Tours include mineral water.

Alle Preise sind in Euro und enthalten Umsatzsteuer, Maut und Tunnelgebühren. Sie können online per Karte oder beim Fahrer in bar bezahlen. Die Zahlung bestätigt die Fahrt noch nicht. Ihre Anfrage wartet auf die Bestätigung durch den Inhaber. Sie erhalten innerhalb von 15–30 Minuten eine Antwort per WhatsApp oder E-Mail. Bis 24 Stunden vor Abholung ist die Stornierung kostenlos. Bitte nennen Sie bei Änderungen oder Stornierungen Ihre Buchungsreferenz. Bei Flughafenabholung sind Flugverfolgung, Empfang mit Namensschild in der Ankunftshalle und 60 Minuten Wartezeit ab Landung inklusive. Bei Hotelabholung sind 10 Minuten Wartezeit inklusive. Kindersitze und der Transport von Skiausrüstung im Van sind kostenlos. Auf Touren ist Mineralwasser inklusive.

Obtain owner decisions on discounts, stops, paid requests declined by dispatch, refunds, late cancellation, no-shows and waiting beyond the included period. Verify operational flight tracking before publishing the promise. Add accessible footer and pre-submit links in both languages and test every route.

Suggested FAQ question for approval: **“How can I pay for my ride?” / “Wie kann ich meine Fahrt bezahlen?”** On both Preview homepages, the current question suggests on-arrival card payment, but the visible answer describes card payment online through Stripe and cash to the driver. Apply the approved wording to the visible FAQ and its structured data together.
