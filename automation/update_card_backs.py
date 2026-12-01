with open("automation/generate_all_cards.py", "r") as f:
    code = f.read()

# Replace each back template (c1_back through c6_back) cleanly
def replace_var(src, var_name, next_marker, new_body):
    start_idx = src.index(f"{var_name} = f'''")
    end_idx = src.index(next_marker, start_idx)
    return src[:start_idx] + f"{var_name} = f'''{new_body}'''\n\n" + src[end_idx:]

new_c1_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c1GoldBack" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <linearGradient id="c1DarkBack" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141B2D" />
      <stop offset="60%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#070A10" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c1DarkBack)" />
  <polygon points="0,330 820,650 0,650" fill="url(#c1GoldBack)" />
  {generate_checkered_strip(-40, 325, 840, 665, square_size=14, rows=2)}

  <!-- Top Header -->
  <g transform="translate(42, 32)">
    <text x="0" y="28" font-family="'Cinzel', serif" font-size="30" font-weight="900" fill="#DFBF77" letter-spacing="3">PETRANS</text>
    <text x="195" y="27" font-family="'Outfit', sans-serif" font-size="16" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">Premium Taxi &amp; Tours Services in Austria</text>
    <line x1="0" y1="42" x2="660" y2="42" stroke="#C5A059" stroke-width="1.5" opacity="0.6" />
  </g>

  <!-- Tours & Services (Left/Center) -->
  <g transform="translate(42, 92)" font-family="'Plus Jakarta Sans', sans-serif" fill="#FFFFFF">
    <text x="0" y="16" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#DFBF77" letter-spacing="1.5">SIGNATURE TOURS</text>
    <text x="0" y="42" font-size="15.5" font-weight="800">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
    <text x="0" y="66" font-size="15.5" font-weight="800">2. Swarovski, Innsbruck Tour</text>
    <text x="0" y="90" font-size="15.5" font-weight="800">3. Eagle Nest, Werfen Ice Cave Tour</text>

    <text x="0" y="128" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#DFBF77" letter-spacing="1.5">OUR SERVICES</text>
    <g transform="translate(0, 152)" font-size="13.5" font-weight="800" fill="#F1F5F9">
      <text x="0" y="0">• PACKAGE TOURS</text>     <text x="195" y="0">• TAXI</text>               <text x="360" y="0">• DAILY DISPOSAL</text>
      <text x="0" y="24">• PRIVATE TOURS</text>    <text x="195" y="24">• FESTSPIEL SERVICE</text> <text x="360" y="24">• GUIDED TOUR</text>
      <text x="0" y="48">• AIRPORT TRANSFER</text> <text x="195" y="48">• SIGHTSEEING</text>       <text x="360" y="48">• EUROPE WIDE TOUR</text>
    </g>
  </g>

  <!-- Dual QR Codes (Right) -->
  <g transform="translate(650, 88)">
    <g transform="translate(0, 0)">
      <rect width="145" height="175" rx="8" fill="#FFFFFF" />
      <rect width="145" height="32" rx="8" fill="#C5A059" />
      <rect y="16" width="145" height="16" fill="#C5A059" />
      <text x="72.5" y="22" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#0B0F19" text-anchor="middle">WHATSAPP</text>
      <image xlink:href="data:image/png;base64,{qr_wa}" x="10" y="38" width="125" height="125" />
    </g>
    <g transform="translate(162, 0)">
      <rect width="145" height="175" rx="8" fill="#FFFFFF" />
      <rect width="145" height="32" rx="8" fill="#C5A059" />
      <rect y="16" width="145" height="16" fill="#C5A059" />
      <text x="72.5" y="22" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#0B0F19" text-anchor="middle">WEBSITE</text>
      <image xlink:href="data:image/png;base64,{qr_web}" x="10" y="38" width="125" height="125" />
    </g>
  </g>

  <!-- Bottom Phone Callout -->
  <g transform="translate(38, 520)">
    <circle cx="32" cy="32" r="28" fill="#0B0F19" />
    {icon(ICON_PHONE, "#DFBF77", 18, 18, 1.15)}
    <text x="72" y="20" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#0B0F19" letter-spacing="1">OMER FAROOQ • SAFE • COMFORTABLE • RELIABLE</text>
    <text x="72" y="58" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#0B0F19">+43 660 1640064</text>
  </g>
</svg>
'''

new_c2_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c2GoldB" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EEDAA2" />
      <stop offset="45%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
    <linearGradient id="c2DarkB" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0E1420" />
      <stop offset="100%" stop-color="#040608" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c2DarkB)" />
  <rect x="20" y="20" width="{W - 40}" height="{H - 40}" rx="6" fill="none" stroke="url(#c2GoldB)" stroke-width="1.5" opacity="0.5" />
  <path d="M 20 46 L 20 20 L 46 20 M {W-20} 46 L {W-20} 20 L {W-46} 20 M 20 {H-46} L 20 {H-20} L 46 {H-20} M {W-20} {H-46} L {W-20} {H-20} L {W-46} {H-20}" fill="none" stroke="#DFBF77" stroke-width="3" />

  <!-- Top Brand Header (Large P Logo Removed for Spacious Layout) -->
  <g transform="translate(46, 48)">
    <text x="0" y="30" font-family="'Cinzel', serif" font-size="34" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
    <text x="235" y="28" font-family="'Outfit', sans-serif" font-size="20" font-weight="800" fill="#DFBF77" letter-spacing="0.5">Premium Taxi &amp; Tours Services in Austria</text>
    <line x1="0" y1="48" x2="{W - 92}" y2="48" stroke="url(#c2GoldB)" stroke-width="1.8" opacity="0.65" />
  </g>

  <!-- Left Column: 3 Tours + 9 Services (Spacious, Senior-Friendly Typography) -->
  <g transform="translate(46, 120)" font-family="'Plus Jakarta Sans', sans-serif" fill="#FFFFFF">
    <text x="0" y="18" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" letter-spacing="2">ALPINE &amp; SIGHTSEEING TOURS</text>
    <text x="0" y="50" font-size="18.5" font-weight="800">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
    <text x="0" y="80" font-size="18.5" font-weight="800">2. Swarovski, Innsbruck Tour</text>
    <text x="0" y="110" font-size="18.5" font-weight="800">3. Eagle Nest, Werfen Ice Cave Tour</text>

    <line x1="0" y1="134" x2="540" y2="134" stroke="rgba(197, 160, 89, 0.35)" stroke-width="1.2" />

    <text x="0" y="166" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" letter-spacing="2">CHAUFFEUR &amp; TRANSFER SERVICES</text>
    <g transform="translate(0, 198)" font-size="15.5" font-weight="800" fill="#F1F5F9">
      <text x="0" y="0">• PACKAGE TOURS</text>     <text x="200" y="0">• TAXI</text>               <text x="370" y="0">• DAILY DISPOSAL</text>
      <text x="0" y="32">• PRIVATE TOURS</text>    <text x="200" y="32">• FESTSPIEL SERVICE</text> <text x="370" y="32">• GUIDED TOUR</text>
      <text x="0" y="64">• AIRPORT TRANSFER</text> <text x="200" y="64">• SIGHTSEEING</text>       <text x="370" y="64">• EUROPE WIDE TOUR</text>
    </g>

    <!-- Bottom Executive Contact -->
    <g transform="translate(0, 316)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="24" font-weight="900" fill="#FFFFFF">Omer Farooq</text>
      <text x="175" y="0" font-family="'Outfit', sans-serif" font-size="28" font-weight="900" fill="#DFBF77">+43 660 1640064</text>
      <text x="0" y="30" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#94A3B8" letter-spacing="2">SAFE • COMFORTABLE • RELIABLE</text>
    </g>
  </g>

  <!-- Right Column: Dual QR Cards -->
  <g transform="translate(650, 130)">
    <g transform="translate(0, 0)">
      <rect width="148" height="190" rx="8" fill="#141B2D" stroke="rgba(197, 160, 89, 0.55)" stroke-width="1.5" />
      <rect width="148" height="36" rx="8" fill="url(#c2GoldB)" />
      <rect y="18" width="148" height="18" fill="url(#c2GoldB)" />
      <text x="74" y="24" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#0B0F19" text-anchor="middle">WHATSAPP</text>
      <rect x="12" y="46" width="124" height="124" rx="4" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="14" y="48" width="120" height="120" />
    </g>

    <g transform="translate(164, 0)">
      <rect width="148" height="190" rx="8" fill="#141B2D" stroke="rgba(197, 160, 89, 0.55)" stroke-width="1.5" />
      <rect width="148" height="36" rx="8" fill="url(#c2GoldB)" />
      <rect y="18" width="148" height="18" fill="url(#c2GoldB)" />
      <text x="74" y="24" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#0B0F19" text-anchor="middle">WEBSITE</text>
      <rect x="12" y="46" width="124" height="124" rx="4" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="14" y="48" width="120" height="120" />
    </g>

    <text x="156" y="226" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="800" fill="#DFBF77" text-anchor="middle">petranstaxisalzburg.com</text>
    <text x="156" y="252" font-family="'Plus Jakarta Sans', sans-serif" font-size="13.5" font-weight="700" fill="#CBD5E1" text-anchor="middle">info@petranstaxisalzburg.com</text>
  </g>
</svg>
'''

new_c3_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <rect x="0" y="0" width="16" height="{H}" fill="#C5A059" />
  <rect x="26" y="20" width="{W - 46}" height="{H - 40}" fill="none" stroke="rgba(197, 160, 89, 0.4)" stroke-width="1.5" />

  <g transform="translate(46, 46)">
    <text x="0" y="34" font-family="'Cinzel', serif" font-size="34" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
    <text x="0" y="64" font-family="'Outfit', sans-serif" font-size="18.5" font-weight="800" fill="#DFBF77">Premium Taxi &amp; Tours Services in Austria</text>
    <line x1="0" y1="80" x2="540" y2="80" stroke="#C5A059" stroke-width="1.5" opacity="0.6" />

    <g transform="translate(0, 108)" font-family="'Plus Jakarta Sans', sans-serif" fill="#FFFFFF">
      <text x="0" y="14" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#DFBF77" letter-spacing="1.5">SIGNATURE TOURS</text>
      <text x="0" y="44" font-size="17.5" font-weight="800">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
      <text x="0" y="72" font-size="17.5" font-weight="800">2. Swarovski, Innsbruck Tour</text>
      <text x="0" y="100" font-size="17.5" font-weight="800">3. Eagle Nest, Werfen Ice Cave Tour</text>

      <text x="0" y="142" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#DFBF77" letter-spacing="1.5">OUR SERVICES</text>
      <g transform="translate(0, 172)" font-size="15" font-weight="800" fill="#F1F5F9">
        <text x="0" y="0">• PACKAGE TOURS</text>     <text x="195" y="0">• TAXI</text>               <text x="360" y="0">• DAILY DISPOSAL</text>
        <text x="0" y="30">• PRIVATE TOURS</text>    <text x="195" y="30">• FESTSPIEL SERVICE</text> <text x="360" y="30">• GUIDED TOUR</text>
        <text x="0" y="60">• AIRPORT TRANSFER</text> <text x="195" y="60">• SIGHTSEEING</text>       <text x="360" y="60">• EUROPE WIDE TOUR</text>
      </g>
    </g>

    <text x="0" y="410" font-family="'Outfit', sans-serif" font-size="26" font-weight="900" fill="#FFFFFF">OMER FAROOQ</text>
    <text x="0" y="448" font-family="'Outfit', sans-serif" font-size="34" font-weight="900" fill="#DFBF77">+43 660 1640064</text>
  </g>

  <g transform="translate(625, 48)">
    <rect width="325" height="554" rx="12" fill="#FFFFFF" />
    <text x="162.5" y="44" font-family="'Cinzel', serif" font-size="19" font-weight="900" fill="#0F172A" text-anchor="middle" letter-spacing="1.5">INSTANT DISPATCH</text>
    <line x1="24" y1="62" x2="301" y2="62" stroke="#CBD5E1" stroke-width="1.5" />

    <g transform="translate(87, 82)">
      <rect width="150" height="175" rx="8" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5" />
      <rect width="150" height="32" rx="8" fill="#0F172A" />
      <rect y="16" width="150" height="16" fill="#0F172A" />
      <text x="75" y="22" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#DFBF77" text-anchor="middle">WHATSAPP</text>
      <image xlink:href="data:image/png;base64,{qr_wa}" x="15" y="38" width="120" height="120" />
    </g>

    <g transform="translate(87, 275)">
      <rect width="150" height="175" rx="8" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5" />
      <rect width="150" height="32" rx="8" fill="#C5A059" />
      <rect y="16" width="150" height="16" fill="#C5A059" />
      <text x="75" y="22" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="900" fill="#0B0F19" text-anchor="middle">BOOK ONLINE</text>
      <image xlink:href="data:image/png;base64,{qr_web}" x="15" y="38" width="120" height="120" />
    </g>

    <text x="162.5" y="486" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#0F172A" text-anchor="middle">petranstaxisalzburg.com</text>
    <text x="162.5" y="514" font-family="'Outfit', sans-serif" font-size="12.5" font-weight="800" fill="#9A7B38" text-anchor="middle">SAFE • COMFORTABLE • RELIABLE</text>
  </g>
</svg>
'''

new_c4_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c4BackGold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <rect x="24" y="24" width="{W-48}" height="{H-48}" fill="none" stroke="url(#c4BackGold)" stroke-width="2" opacity="0.65" />
  <rect x="32" y="32" width="{W-64}" height="{H-64}" fill="none" stroke="#C5A059" stroke-width="0.8" opacity="0.4" />

  <g transform="translate({W/2}, 78)">
    <text x="0" y="0" font-family="'Cinzel', serif" font-size="36" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="5">PETRANS</text>
    <text x="0" y="30" font-family="'Outfit', sans-serif" font-size="18.5" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1">Premium Taxi &amp; Tours Services in Austria</text>
    <line x1="-260" y1="46" x2="260" y2="46" stroke="url(#c4BackGold)" stroke-width="1.8" opacity="0.7" />
  </g>

  <g transform="translate(56, 152)" font-family="'Plus Jakarta Sans', sans-serif" fill="#FFFFFF">
    <text x="0" y="16" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#DFBF77" letter-spacing="2">ALPINE TOURS</text>
    <text x="0" y="46" font-size="18" font-weight="800">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
    <text x="0" y="75" font-size="18" font-weight="800">2. Swarovski, Innsbruck Tour</text>
    <text x="0" y="104" font-size="18" font-weight="800">3. Eagle Nest, Werfen Ice Cave Tour</text>

    <text x="0" y="146" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#DFBF77" letter-spacing="2">OUR SERVICES</text>
    <g transform="translate(0, 176)" font-size="15" font-weight="800" fill="#F1F5F9">
      <text x="0" y="0">• PACKAGE TOURS</text>     <text x="195" y="0">• TAXI</text>               <text x="360" y="0">• DAILY DISPOSAL</text>
      <text x="0" y="30">• PRIVATE TOURS</text>    <text x="195" y="30">• FESTSPIEL SERVICE</text> <text x="360" y="30">• GUIDED TOUR</text>
      <text x="0" y="60">• AIRPORT TRANSFER</text> <text x="195" y="60">• SIGHTSEEING</text>       <text x="360" y="60">• EUROPE WIDE TOUR</text>
    </g>

    <g transform="translate(0, 290)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="24" font-weight="900" fill="#FFFFFF">Omer Farooq</text>
      <text x="180" y="0" font-family="'Outfit', sans-serif" font-size="26" font-weight="900" fill="#DFBF77">+43 660 1640064</text>
    </g>
  </g>

  <g transform="translate(625, 162)">
    <g transform="translate(0, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="172" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#FFFFFF" text-anchor="middle">WHATSAPP</text>
    </g>

    <g transform="translate(170, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="172" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" text-anchor="middle">WEBSITE</text>
    </g>

    <text x="157.5" y="218" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" text-anchor="middle">petranstaxisalzburg.com</text>
    <text x="157.5" y="244" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#CBD5E1" text-anchor="middle">SAFE • COMFORTABLE • RELIABLE</text>
  </g>

  <text x="{W/2}" y="{H - 48}" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="800" fill="#E2E8F0" text-anchor="middle" letter-spacing="1.2">IGNAZ HARRER STRASSE 45 / TOP 8  •  5020 SALZBURG  •  24/7 CHAUFFEUR</text>
</svg>
'''

new_c5_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#FAF8F4" />
  <rect width="{W}" height="125" fill="#0F172A" />
  <image xlink:href="data:image/jpeg;base64,{salzburg_faded_back}" x="0" y="0" width="{W}" height="125" opacity="0.25" preserveAspectRatio="xMidYMid slice" />
  <line x1="0" y1="125" x2="{W}" y2="125" stroke="#C5A059" stroke-width="4" />

  <text x="44" y="62" font-family="'Cinzel', serif" font-size="34" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
  <text x="44" y="96" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#DFBF77">Premium Taxi &amp; Tours Services in Austria</text>
  <text x="{W - 44}" y="78" font-family="'Outfit', sans-serif" font-size="30" font-weight="900" fill="#FFFFFF" text-anchor="end">+43 660 1640064</text>

  <g transform="translate(44, 158)" font-family="'Plus Jakarta Sans', sans-serif" fill="#0F172A">
    <text x="0" y="14" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#9A7B38" letter-spacing="1.8">SIGNATURE TOURS</text>
    <text x="0" y="44" font-size="18.5" font-weight="800">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
    <text x="0" y="74" font-size="18.5" font-weight="800">2. Swarovski, Innsbruck Tour</text>
    <text x="0" y="104" font-size="18.5" font-weight="800">3. Eagle Nest, Werfen Ice Cave Tour</text>

    <line x1="0" y1="126" x2="540" y2="126" stroke="#CBD5E1" stroke-width="1.5" />

    <text x="0" y="156" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#9A7B38" letter-spacing="1.8">OUR SERVICES</text>
    <g transform="translate(0, 186)" font-size="15.5" font-weight="800" fill="#0F172A">
      <text x="0" y="0">• PACKAGE TOURS</text>     <text x="195" y="0">• TAXI</text>               <text x="360" y="0">• DAILY DISPOSAL</text>
      <text x="0" y="32">• PRIVATE TOURS</text>    <text x="195" y="32">• FESTSPIEL SERVICE</text> <text x="360" y="32">• GUIDED TOUR</text>
      <text x="0" y="64">• AIRPORT TRANSFER</text> <text x="195" y="64">• SIGHTSEEING</text>       <text x="360" y="64">• EUROPE WIDE TOUR</text>
    </g>
  </g>

  <line x1="600" y1="160" x2="600" y2="565" stroke="#CBD5E1" stroke-width="2" />

  <g transform="translate(630, 164)">
    <text x="160" y="12" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#9A7B38" text-anchor="middle" letter-spacing="1.5">INSTANT BOOKING</text>

    <g transform="translate(0, 40)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="140" height="140" />
      <text x="75" y="178" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#0F172A" text-anchor="middle">WHATSAPP</text>
    </g>

    <g transform="translate(172, 40)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="140" height="140" />
      <text x="75" y="178" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#9A7B38" text-anchor="middle">WEBSITE</text>
    </g>

    <text x="160" y="255" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#0F172A" text-anchor="middle">petranstaxisalzburg.com</text>
    <text x="160" y="282" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#9A7B38" text-anchor="middle">SAFE • COMFORTABLE • RELIABLE</text>
  </g>

  <rect x="0" y="{H - 46}" width="{W}" height="46" fill="#0F172A" />
  <text x="{W/2}" y="{H - 16}" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1.5">OMER FAROOQ  •  INFO@PETRANSTAXISALZBURG.COM  •  IGNAZ HARRER STRASSE 45 / TOP 8</text>
</svg>
'''

new_c6_back = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c6BackGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c6BackGold)" />
  <rect x="22" y="22" width="{W-44}" height="{H-44}" fill="none" stroke="#0B0F19" stroke-width="2.5" />

  <g transform="translate(46, 52)">
    <text x="0" y="34" font-family="'Cinzel', serif" font-size="38" font-weight="900" fill="#0B0F19" letter-spacing="4">PETRANS</text>
    <text x="0" y="64" font-family="'Outfit', sans-serif" font-size="19.5" font-weight="900" fill="#0B0F19">Premium Taxi &amp; Tours Services in Austria</text>
    <line x1="0" y1="80" x2="540" y2="80" stroke="#0B0F19" stroke-width="2.5" />

    <g transform="translate(0, 108)" font-family="'Plus Jakarta Sans', sans-serif" fill="#0B0F19">
      <text x="0" y="14" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" letter-spacing="1.5">SIGNATURE TOURS</text>
      <text x="0" y="44" font-size="18.5" font-weight="900">1. Hallstatt, Zell am See &amp; Kaprun Tour</text>
      <text x="0" y="74" font-size="18.5" font-weight="900">2. Swarovski, Innsbruck Tour</text>
      <text x="0" y="104" font-size="18.5" font-weight="900">3. Eagle Nest, Werfen Ice Cave Tour</text>

      <text x="0" y="144" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" letter-spacing="1.5">OUR SERVICES</text>
      <g transform="translate(0, 174)" font-size="15.5" font-weight="900">
        <text x="0" y="0">• PACKAGE TOURS</text>     <text x="195" y="0">• TAXI</text>               <text x="360" y="0">• DAILY DISPOSAL</text>
        <text x="0" y="30">• PRIVATE TOURS</text>    <text x="195" y="30">• FESTSPIEL SERVICE</text> <text x="360" y="30">• GUIDED TOUR</text>
        <text x="0" y="60">• AIRPORT TRANSFER</text> <text x="195" y="60">• SIGHTSEEING</text>       <text x="360" y="60">• EUROPE WIDE TOUR</text>
      </g>
    </g>

    <g transform="translate(0, 405)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="28" font-weight="900" fill="#0B0F19">OMER FAROOQ</text>
      <text x="0" y="38" font-family="'Outfit', sans-serif" font-size="36" font-weight="900" fill="#0B0F19">+43 660 1640064</text>
    </g>
  </g>

  <rect x="615" y="46" width="335" height="558" fill="#0B0F19" />
  <g transform="translate(642, 90)">
    <text x="140" y="0" font-family="'Outfit', sans-serif" font-size="17" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="2">SCAN TO CONNECT</text>

    <g transform="translate(65, 28)">
      <rect width="150" height="150" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="140" height="140" />
      <text x="75" y="180" font-family="'Outfit', sans-serif" font-size="16" font-weight="900" fill="#FFFFFF" text-anchor="middle">WHATSAPP</text>
    </g>

    <g transform="translate(65, 240)">
      <rect width="150" height="150" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="140" height="140" />
      <text x="75" y="180" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" text-anchor="middle">WEBSITE</text>
    </g>

    <text x="140" y="465" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#CBD5E1" text-anchor="middle">SAFE • COMFORTABLE • RELIABLE</text>
  </g>
</svg>
'''

code = replace_var(code, "c1_back", "# ==============================================================================\n# CONCEPT 2", new_c1_back)
code = replace_var(code, "c2_back", "# ==============================================================================\n# CONCEPT 3", new_c2_back)
code = replace_var(code, "c3_back", "# ==============================================================================\n# CONCEPT 4", new_c3_back)
code = replace_var(code, "c4_back", "# ==============================================================================\n# CONCEPT 5", new_c4_back)
code = replace_var(code, "c5_back", "# ==============================================================================\n# CONCEPT 6", new_c5_back)
code = replace_var(code, "c6_back", "all_concepts = [", new_c6_back)

with open("automation/generate_all_cards.py", "w") as f:
    f.write(code)
print("Successfully updated all 6 back templates!")
