import os
import io
import base64
import subprocess
import qrcode
from PIL import Image, ImageEnhance, ImageOps
import pypdf
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import shutil

def get_base64_png(image_path, flip_horizontal=False, max_size=None):
    im = Image.open(image_path)
    if flip_horizontal:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if max_size:
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")

def get_salzburg_cropped_b64(crop_box=None, size=(1004, 650), darken=1.0, duotone=False):
    im = Image.open("website/public/images/salzburg-hero.jpg").convert("RGB")
    if crop_box:
        im = im.crop(crop_box)
    # Resize/crop to target aspect ratio
    im = ImageOps.fit(im, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
    if duotone:
        gray = ImageOps.grayscale(im)
        # Warm midnight-gold duotone
        im = ImageOps.colorize(gray, black="#090D16", mid="#3B2E1A", white="#D4AF63")
    if darken != 1.0:
        im = ImageEnhance.Brightness(im).enhance(darken)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=92)
    return base64.b64encode(buf.getvalue()).decode("utf-8")

def get_qr_b64(url, fill_color="#0B0F19", back_color="#FFFFFF"):
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=6,
        border=1,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color=fill_color, back_color=back_color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")

os.makedirs("card", exist_ok=True)
W, H = 1004, 650

# Load cars (both facing right, or flipped for symmetry)
vclass_right = get_base64_png("website/public/images/mercedes-v-class.png", flip_horizontal=False, max_size=(480, 300))
vclass_left  = get_base64_png("website/public/images/mercedes-v-class.png", flip_horizontal=True,  max_size=(480, 300))
eclass_right = get_base64_png("website/public/images/mercedes-e-class.png", flip_horizontal=False, max_size=(480, 200))
eclass_left  = get_base64_png("website/public/images/mercedes-e-class.png", flip_horizontal=True,  max_size=(480, 200))

# Salzburg backgrounds for each concept
salzburg_panoramic = get_salzburg_cropped_b64(size=(1004, 380), darken=0.88)
salzburg_right_panel = get_salzburg_cropped_b64(size=(620, 650), darken=0.92)
salzburg_duotone_full = get_salzburg_cropped_b64(size=(1004, 650), darken=0.68, duotone=True)
salzburg_faded_back = get_salzburg_cropped_b64(size=(1004, 240), darken=0.35)

qr_wa = get_qr_b64("https://wa.me/436606416464")
qr_web = get_qr_b64("https://petrans-salzburg.at")

# Crisp Vector SVG Icons (24x24 viewBox, ZERO emojis)
ICON_PHONE = '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MAIL = '<rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="COLOR" stroke-width="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_GLOBE = '<circle cx="12" cy="12" r="10" fill="none" stroke="COLOR" stroke-width="2"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" fill="none" stroke="COLOR" stroke-width="2"/>'
ICON_PIN = '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill="none" stroke="COLOR" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="none" stroke="COLOR" stroke-width="2"/>'
ICON_PLANE = '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MOUNTAIN = '<path d="m8 3 4 8 5-5 5 15H2L8 3z" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_SHIELD = '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_CAR = '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2"/><path d="M9 17h6" fill="none" stroke="COLOR" stroke-width="2"/><circle cx="17" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2"/>'

def icon(svg_str, color, x, y, scale=0.85):
    s = svg_str.replace("COLOR", color)
    return f'<g transform="translate({x},{y}) scale({scale})">{s}</g>'

# ==============================================================================
# CONCEPT 4: SALZBURG PANORAMA EDITORIAL (Horizontal Horizon Split Print Card)
# ==============================================================================
c4_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c4SkyScrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0B0F19" stop-opacity="0.88" />
      <stop offset="48%" stop-color="#0B0F19" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="0.15" />
    </linearGradient>
    <linearGradient id="c4BottomFade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19" stop-opacity="0" />
      <stop offset="70%" stop-color="#0B0F19" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="c4Gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <filter id="c4Shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
  </defs>

  <!-- Lower Midnight Print Stock -->
  <rect width="{W}" height="{H}" fill="#0B0F19" />

  <!-- Top Half: Salzburg City Panorama -->
  <image xlink:href="data:image/jpeg;base64,{salzburg_panoramic}" x="0" y="0" width="{W}" height="380" preserveAspectRatio="xMidYMid slice" />
  <rect x="0" y="0" width="{W}" height="380" fill="url(#c4SkyScrim)" />
  <rect x="0" y="230" width="{W}" height="150" fill="url(#c4BottomFade)" />

  <!-- Gold Horizon Hairline Rule -->
  <line x1="0" y1="365" x2="{W}" y2="365" stroke="url(#c4Gold)" stroke-width="2.5" />

  <!-- Top Left: Brand Header -->
  <g transform="translate(52, 48)">
    <rect x="0" y="0" width="42" height="42" fill="#0B0F19" stroke="#C5A059" stroke-width="1.5" />
    <text x="21" y="30" font-family="'Cinzel', serif" font-size="26" font-weight="700" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="56" y="22" font-family="'Cinzel', serif" font-size="26" font-weight="800" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
    <text x="56" y="40" font-family="'Outfit', sans-serif" font-size="11" font-weight="600" fill="#DFBF77" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <!-- Lead Name & Prominent Phone (Lower Left Print Block) -->
  <g transform="translate(52, 405)">
    <text x="0" y="34" font-family="'Outfit', sans-serif" font-size="38" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="60" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="700" fill="#C5A059" letter-spacing="2.2">CEO &amp; LEAD CHAUFFEUR</text>

    <!-- Prominent Direct Phone -->
    <g transform="translate(0, 82)">
      {icon(ICON_PHONE, "#DFBF77", 0, 2, 1.05)}
      <text x="34" y="23" font-family="'Outfit', sans-serif" font-size="27" font-weight="800" fill="#FFFFFF" letter-spacing="0.8">+43 660 6416464</text>
    </g>

    <!-- Email & Website with crisp SVG icons -->
    <g transform="translate(0, 134)" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" fill="#CBD5E1">
      {icon(ICON_MAIL, "#C5A059", 0, -1, 0.72)}
      <text x="26" y="13" font-weight="500">farooqcheema64164@gmail.com</text>
      
      {icon(ICON_GLOBE, "#C5A059", 0, 24, 0.72)}
      <text x="26" y="38" font-weight="600" fill="#DFBF77">www.petrans-salzburg.at</text>
      
      {icon(ICON_PIN, "#C5A059", 240, 24, 0.72)}
      <text x="264" y="38" font-weight="500">5020 Salzburg, Austria</text>
    </g>
  </g>

  <!-- Dual Mercedes Fleet Showcase (Right Side, resting on horizon) -->
  <ellipse cx="725" cy="495" rx="235" ry="18" fill="#000000" opacity="0.85" filter="url(#c4Shadow)" />
  <!-- V-Class (Rear Left) -->
  <g transform="translate(495, 250)">
    <image xlink:href="data:image/png;base64,{vclass_left}" width="320" height="198" />
  </g>
  <!-- E-Class (Foreground Right) -->
  <g transform="translate(615, 365)">
    <image xlink:href="data:image/png;base64,{eclass_left}" width="340" height="132" />
  </g>
  <!-- Subtle Print Caption under Cars -->
  <text x="745" y="530" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="600" fill="#94A3B8" text-anchor="middle" letter-spacing="1.5">MERCEDES-BENZ V-CLASS &amp; E-CLASS FLEET</text>
</svg>
'''

c4_back = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c4BackGold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <!-- Matte Midnight Print Stock -->
  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <!-- Classic Double Print Frame -->
  <rect x="28" y="28" width="{W-56}" height="{H-56}" fill="none" stroke="url(#c4BackGold)" stroke-width="1.5" opacity="0.6" />
  <rect x="36" y="36" width="{W-72}" height="{H-72}" fill="none" stroke="#C5A059" stroke-width="0.6" opacity="0.35" />

  <!-- Top Center Brand Crest -->
  <g transform="translate({W/2}, 95)">
    <text x="0" y="0" font-family="'Cinzel', serif" font-size="34" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="5">PETRANS</text>
    <text x="0" y="26" font-family="'Outfit', sans-serif" font-size="12" font-weight="700" fill="#C5A059" text-anchor="middle" letter-spacing="3.5">TAXI &amp; TOUR SALZBURG • AUSTRIA</text>
    <line x1="-140" y1="45" x2="140" y2="45" stroke="url(#c4BackGold)" stroke-width="1.2" opacity="0.6" />
  </g>

  <!-- Left Column: Print Service Directory with Vector Icons -->
  <g transform="translate(80, 195)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" fill="#E2E8F0">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#C5A059" letter-spacing="2">CHAUFFEUR SERVICES</text>
    
    <g transform="translate(0, 34)">
      {icon(ICON_PLANE, "#C5A059", 0, -2, 0.85)}
      <text x="34" y="15" font-weight="600">Salzburg &amp; Munich Airport Transfers</text>
    </g>
    <g transform="translate(0, 80)">
      {icon(ICON_MOUNTAIN, "#C5A059", 0, -2, 0.85)}
      <text x="34" y="15" font-weight="600">Private Alpine Tours (Hallstatt, Eagles Nest)</text>
    </g>
    <g transform="translate(0, 126)">
      {icon(ICON_CAR, "#C5A059", 0, -2, 0.85)}
      <text x="34" y="15" font-weight="600">Mercedes-Benz V-Class &amp; E-Class VIP</text>
    </g>
    <g transform="translate(0, 172)">
      {icon(ICON_SHIELD, "#C5A059", 0, -2, 0.85)}
      <text x="34" y="15" font-weight="600">WKO Certified Austrian Carrier</text>
    </g>

    <!-- Lead Name & Phone repeated cleanly for back reference -->
    <g transform="translate(0, 240)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">Omer Farooq</text>
      <text x="145" y="0" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#DFBF77">+43 660 6416464</text>
    </g>
  </g>

  <!-- Right Column: Clean Print QR Codes -->
  <g transform="translate(595, 200)">
    <g transform="translate(0, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="172" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">WHATSAPP</text>
      <text x="72.5" y="190" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" fill="#94A3B8" text-anchor="middle">Direct Dispatch</text>
    </g>

    <g transform="translate(175, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="172" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#DFBF77" text-anchor="middle" letter-spacing="1">WEBSITE</text>
      <text x="72.5" y="190" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" fill="#94A3B8" text-anchor="middle">petrans-salzburg.at</text>
    </g>
  </g>

  <!-- Bottom Print Footer -->
  <text x="{W/2}" y="{H - 58}" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" fill="#94A3B8" text-anchor="middle" letter-spacing="1.5">SALZBURG CITY CENTRE  •  5020 SALZBURG, AUSTRIA  •  24/7 CHAUFFEUR SERVICE</text>
</svg>
'''

# ==============================================================================
# CONCEPT 5: IMPERIAL IVORY & NAVY HERITAGE (Diagonal Architectural Print Card)
# ==============================================================================
c5_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <clipPath id="c5RightClip">
      <polygon points="485,0 {W},0 {W},{H} 385,{H}" />
    </clipPath>
    <linearGradient id="c5Overlay" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" stop-opacity="0.2" />
      <stop offset="65%" stop-color="#0F172A" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0.88" />
    </linearGradient>
    <linearGradient id="c5Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D4AF63" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <filter id="c5Shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
  </defs>

  <!-- Warm Ivory Cotton Print Stock -->
  <rect width="{W}" height="{H}" fill="#FAF8F4" />

  <!-- Right Angled Panel: Salzburg Cityscape -->
  <g clip-path="url(#c5RightClip)">
    <image xlink:href="data:image/jpeg;base64,{salzburg_right_panel}" x="385" y="0" width="620" height="{H}" preserveAspectRatio="xMidYMid slice" />
    <rect x="385" y="0" width="620" height="{H}" fill="url(#c5Overlay)" />
  </g>

  <!-- Diagonal Gold Foil Divider Line -->
  <line x1="485" y1="0" x2="385" y2="{H}" stroke="url(#c5Gold)" stroke-width="5" />

  <!-- LEFT IVORY PANEL: Brand, Lead Name, Phone & Contact -->
  <g transform="translate(48, 48)">
    <!-- Monogram & Brand -->
    <rect x="0" y="0" width="38" height="38" fill="#0F172A" />
    <text x="19" y="27" font-family="'Cinzel', serif" font-size="24" font-weight="700" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="50" y="20" font-family="'Cinzel', serif" font-size="24" font-weight="800" fill="#0F172A" letter-spacing="3">PETRANS</text>
    <text x="50" y="36" font-family="'Outfit', sans-serif" font-size="10" font-weight="700" fill="#9A7B38" letter-spacing="2.2">TAXI &amp; TOUR SALZBURG</text>

    <!-- Lead Name -->
    <g transform="translate(0, 125)">
      <text x="0" y="32" font-family="'Cinzel', serif" font-size="34" font-weight="800" fill="#0F172A">Omer Farooq</text>
      <text x="0" y="58" font-family="'Outfit', sans-serif" font-size="12.5" font-weight="700" fill="#9A7B38" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
      <line x1="0" y1="74" x2="140" y2="74" stroke="#9A7B38" stroke-width="2" />
    </g>

    <!-- Prominent Phone Block -->
    <g transform="translate(0, 232)">
      {icon(ICON_PHONE, "#9A7B38", 0, 4, 1.0)}
      <text x="32" y="24" font-family="'Outfit', sans-serif" font-size="26" font-weight="800" fill="#0F172A" letter-spacing="0.5">+43 660 6416464</text>
    </g>

    <!-- Clean Contact Rows with Vector Icons -->
    <g transform="translate(0, 300)" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" fill="#334155">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#9A7B38", 0, 0, 0.72)}
        <text x="26" y="14" font-weight="600">farooqcheema64164@gmail.com</text>
      </g>
      <g transform="translate(0, 34)">
        {icon(ICON_GLOBE, "#9A7B38", 0, 0, 0.72)}
        <text x="26" y="14" font-weight="700" fill="#0F172A">www.petrans-salzburg.at</text>
      </g>
      <g transform="translate(0, 68)">
        {icon(ICON_PIN, "#9A7B38", 0, 0, 0.72)}
        <text x="26" y="14" font-weight="500">Salzburg Airport &amp; City Centre, AT</text>
      </g>
      <g transform="translate(0, 102)">
        {icon(ICON_SHIELD, "#9A7B38", 0, 0, 0.72)}
        <text x="26" y="14" font-weight="600" fill="#475569">WKO Salzburg Licensed Carrier</text>
      </g>
    </g>
  </g>

  <!-- RIGHT PANEL: Dual Mercedes Fleet Side-by-Side over Salzburg Cityscape -->
  <ellipse cx="567" cy="548" rx="125" ry="14" fill="#000000" opacity="0.82" filter="url(#c5Shadow)" />
  <ellipse cx="842" cy="548" rx="130" ry="14" fill="#000000" opacity="0.82" filter="url(#c5Shadow)" />
  <!-- V-Class (Left) -->
  <g transform="translate(435, 386)">
    <image xlink:href="data:image/png;base64,{vclass_right}" width="265" height="164" />
  </g>
  <!-- E-Class (Right, aligned on same ground baseline) -->
  <g transform="translate(705, 443)">
    <image xlink:href="data:image/png;base64,{eclass_right}" width="275" height="107" />
  </g>
  <text x="708" y="595" font-family="'Outfit', sans-serif" font-size="11.5" font-weight="700" fill="#E6C97E" text-anchor="middle" letter-spacing="2">MERCEDES V-CLASS  •  MERCEDES E-CLASS</text>
</svg>
'''

c5_back = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <!-- Ivory Stock -->
  <rect width="{W}" height="{H}" fill="#FAF8F4" />
  
  <!-- Top Navy Header Band with Subtle Salzburg Backdrop -->
  <rect width="{W}" height="175" fill="#0F172A" />
  <image xlink:href="data:image/jpeg;base64,{salzburg_faded_back}" x="0" y="0" width="{W}" height="175" opacity="0.35" preserveAspectRatio="xMidYMid slice" />
  <line x1="0" y1="175" x2="{W}" y2="175" stroke="#C5A059" stroke-width="4" />

  <text x="55" y="82" font-family="'Cinzel', serif" font-size="32" font-weight="800" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
  <text x="55" y="110" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#DFBF77" letter-spacing="3">PRIVATE CHAUFFEUR &amp; ALPINE TOURS • SALZBURG</text>
  <text x="{W - 55}" y="98" font-family="'Outfit', sans-serif" font-size="22" font-weight="800" fill="#FFFFFF" text-anchor="end">+43 660 6416464</text>

  <!-- Body: 2-Column Heritage Directory & QR Codes -->
  <g transform="translate(55, 225)" font-family="'Plus Jakarta Sans', sans-serif" fill="#1E293B">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#9A7B38" letter-spacing="2">OUR SIGNATURE SERVICES</text>
    
    <g transform="translate(0, 35)" font-size="14.5">
      {icon(ICON_PLANE, "#9A7B38", 0, -2, 0.8)}
      <text x="32" y="14" font-weight="700">Airport Transfers</text>
      <text x="32" y="34" font-size="12" fill="#64748B">Salzburg (SZG) &amp; Munich (MUC)</text>
    </g>
    <g transform="translate(0, 105)" font-size="14.5">
      {icon(ICON_MOUNTAIN, "#9A7B38", 0, -2, 0.8)}
      <text x="32" y="14" font-weight="700">8-Hour Private Day Tours</text>
      <text x="32" y="34" font-size="12" fill="#64748B">Hallstatt • Eagle's Nest • Zell am See</text>
    </g>
    <g transform="translate(0, 175)" font-size="14.5">
      {icon(ICON_CAR, "#9A7B38", 0, -2, 0.8)}
      <text x="32" y="14" font-weight="700">Mercedes-Benz Executive Fleet</text>
      <text x="32" y="34" font-size="12" fill="#64748B">V-Class (up to 8 pax) &amp; E-Class Sedan</text>
    </g>
  </g>

  <!-- Vertical Rule -->
  <line x1="530" y1="220" x2="530" y2="555" stroke="#E2E8F0" stroke-width="1.5" />

  <!-- Right Side QR Codes -->
  <g transform="translate(575, 230)">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#9A7B38" letter-spacing="2">INSTANT RESERVATIONS</text>

    <g transform="translate(0, 35)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="140" height="140" />
      <text x="75" y="176" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#0F172A" text-anchor="middle">WHATSAPP</text>
    </g>

    <g transform="translate(185, 35)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="140" height="140" />
      <text x="75" y="176" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#9A7B38" text-anchor="middle">ONLINE FARE</text>
    </g>
  </g>

  <!-- Bottom Print Strip -->
  <rect x="0" y="{H - 42}" width="{W}" height="42" fill="#0F172A" />
  <text x="{W/2}" y="{H - 16}" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="600" fill="#DFBF77" text-anchor="middle" letter-spacing="2">OMER FAROOQ  •  FAROOQCHEEMA64164@GMAIL.COM  •  PETRANS-SALZBURG.AT</text>
</svg>
'''

# ==============================================================================
# CONCEPT 6: SALZBURG GOLD DUOTONE & METALLIC FOIL (Full-Bleed Print Monolith)
# ==============================================================================
c6_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c6Scrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#070A10" stop-opacity="0.92" />
      <stop offset="45%" stop-color="#070A10" stop-opacity="0.65" />
      <stop offset="100%" stop-color="#070A10" stop-opacity="0.25" />
    </linearGradient>
    <linearGradient id="c6GoldSpine" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
    <filter id="c6Shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="12" />
    </filter>
  </defs>

  <!-- Full-bleed Duotone Gold-Midnight Salzburg Cityscape -->
  <image xlink:href="data:image/jpeg;base64,{salzburg_duotone_full}" x="0" y="0" width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice" />
  <rect width="{W}" height="{H}" fill="url(#c6Scrim)" />

  <!-- Bold Left Gold Foil Print Spine -->
  <rect x="0" y="0" width="24" height="{H}" fill="url(#c6GoldSpine)" />

  <!-- Brand Lockup Top Left -->
  <g transform="translate(58, 48)">
    <text x="0" y="28" font-family="'Cinzel', serif" font-size="30" font-weight="800" fill="#DFBF77" letter-spacing="4.5">PETRANS</text>
    <text x="0" y="50" font-family="'Outfit', sans-serif" font-size="11.5" font-weight="700" fill="#F8FAFC" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <!-- Prominent Lead Name & Phone Hero Stack -->
  <g transform="translate(58, 175)">
    <text x="0" y="42" font-family="'Outfit', sans-serif" font-size="44" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="72" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="700" fill="#DFBF77" letter-spacing="2.5">CEO &amp; CHAUFFEUR SERVICES</text>

    <!-- High-Contrast Gold Foil Phone Block -->
    <g transform="translate(0, 102)">
      <rect width="340" height="52" fill="url(#c6GoldSpine)" />
      {icon(ICON_PHONE, "#0B0F19", 16, 14, 0.95)}
      <text x="52" y="35" font-family="'Outfit', sans-serif" font-size="28" font-weight="800" fill="#0B0F19" letter-spacing="0.8">+43 660 6416464</text>
    </g>

    <!-- Clean Print Details -->
    <g transform="translate(0, 195)" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" fill="#F1F5F9">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, 0, 0.78)}
        <text x="30" y="15" font-weight="500">farooqcheema64164@gmail.com</text>
      </g>
      <g transform="translate(0, 36)">
        {icon(ICON_GLOBE, "#DFBF77", 0, 0, 0.78)}
        <text x="30" y="15" font-weight="700" fill="#DFBF77">www.petrans-salzburg.at</text>
      </g>
      <g transform="translate(0, 72)">
        {icon(ICON_PIN, "#DFBF77", 0, 0, 0.78)}
        <text x="30" y="15" font-weight="500">Salzburg City Centre • 5020 Austria</text>
      </g>
    </g>
  </g>

  <!-- Dual Mercedes Fleet Showcase (Right Side) -->
  <ellipse cx="705" cy="540" rx="260" ry="20" fill="#000000" opacity="0.9" filter="url(#c6Shadow)" />
  <g transform="translate(465, 290)">
    <image xlink:href="data:image/png;base64,{vclass_left}" width="335" height="207" />
  </g>
  <g transform="translate(590, 415)">
    <image xlink:href="data:image/png;base64,{eclass_left}" width="365" height="141" />
  </g>

  <!-- WKO Print Line Bottom Right -->
  <text x="{W - 40}" y="{H - 30}" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="600" fill="#CBD5E1" text-anchor="end" letter-spacing="1.5">WKO REGISTERED  •  V-CLASS &amp; E-CLASS CHAUFFEUR</text>
</svg>
'''

c6_back = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c6BackGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <!-- Full Champagne Gold Metallic Print Card Back -->
  <rect width="{W}" height="{H}" fill="url(#c6BackGold)" />

  <!-- Subtle Black Border Frame -->
  <rect x="26" y="26" width="{W-52}" height="{H-52}" fill="none" stroke="#0B0F19" stroke-width="2" />

  <!-- Left Content: Bold Black Typography on Gold -->
  <g transform="translate(65, 85)">
    <text x="0" y="34" font-family="'Cinzel', serif" font-size="38" font-weight="800" fill="#0B0F19" letter-spacing="4">PETRANS</text>
    <text x="0" y="64" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#0B0F19" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
    <line x1="0" y1="86" x2="360" y2="86" stroke="#0B0F19" stroke-width="2" />

    <g transform="translate(0, 125)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" fill="#0B0F19">
      <g transform="translate(0, 0)">
        {icon(ICON_PLANE, "#0B0F19", 0, -2, 0.85)}
        <text x="34" y="15" font-weight="700">Airport Transfers (Salzburg &amp; Munich)</text>
      </g>
      <g transform="translate(0, 46)">
        {icon(ICON_MOUNTAIN, "#0B0F19", 0, -2, 0.85)}
        <text x="34" y="15" font-weight="700">Private Alpine Tours (Hallstatt • Tyrol)</text>
      </g>
      <g transform="translate(0, 92)">
        {icon(ICON_CAR, "#0B0F19", 0, -2, 0.85)}
        <text x="34" y="15" font-weight="700">Mercedes-Benz V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 138)">
        {icon(ICON_SHIELD, "#0B0F19", 0, -2, 0.85)}
        <text x="34" y="15" font-weight="700">24/7 Fixed Fares • WKO Licensed</text>
      </g>
    </g>

    <!-- Lead Name & Phone in Black -->
    <g transform="translate(0, 355)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="22" font-weight="800" fill="#0B0F19">OMER FAROOQ</text>
      <text x="0" y="34" font-family="'Outfit', sans-serif" font-size="30" font-weight="800" fill="#0B0F19">+43 660 6416464</text>
    </g>
  </g>

  <!-- Right Dark Contrast Block for QR Codes -->
  <rect x="575" y="65" width="365" height="520" fill="#0B0F19" />
  <g transform="translate(612, 110)">
    <text x="145" y="0" font-family="'Outfit', sans-serif" font-size="14" font-weight="700" fill="#DFBF77" text-anchor="middle" letter-spacing="2.5">SCAN TO CONNECT</text>

    <g transform="translate(72, 35)">
      <rect width="146" height="146" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="136" height="136" />
      <text x="73" y="172" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle" letter-spacing="1.5">WHATSAPP</text>
    </g>

    <g transform="translate(72, 245)">
      <rect width="146" height="146" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="136" height="136" />
      <text x="73" y="172" font-family="'Outfit', sans-serif" font-size="13" font-weight="700" fill="#DFBF77" text-anchor="middle" letter-spacing="1.5">PETRANS-SALZBURG.AT</text>
    </g>
  </g>
</svg>
'''

concepts = [
    (4, "Salzburg Panorama Editorial", c4_front, c4_back),
    (5, "Imperial Ivory & Navy Heritage", c5_front, c5_back),
    (6, "Salzburg Gold Duotone & Foil", c6_front, c6_back),
]

for num, title, f_svg, b_svg in concepts:
    prefix = f"petrans_card_design{num}"
    with open(f"card/{prefix}_front.svg", "w") as f:
        f.write(f_svg)
    with open(f"card/{prefix}_back.svg", "w") as f:
        f.write(b_svg)

    targets = [
        (f"card/{prefix}_front.svg", f"card/{prefix}_front.vectorcraft"),
        (f"card/{prefix}_back.svg",  f"card/{prefix}_back.vectorcraft"),
        (f"card/{prefix}_front.vectorcraft", f"card/{prefix}_front.pdf"),
        (f"card/{prefix}_back.vectorcraft",  f"card/{prefix}_back.pdf"),
        (f"card/{prefix}_front.vectorcraft", f"card/{prefix}_front.png"),
        (f"card/{prefix}_back.vectorcraft",  f"card/{prefix}_back.png"),
    ]
    for src, dst in targets:
        cmd = ["vectorcraft-cli", "convert", src, dst]
        if dst.endswith(".png"):
            cmd.extend(["--scale", "2"])
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print("Error on", dst, res.stderr)

    # Combined 2-page PDF
    writer = pypdf.PdfWriter()
    writer.append(f"card/{prefix}_front.pdf")
    writer.append(f"card/{prefix}_back.pdf")
    with open(f"card/{prefix}_complete.pdf", "wb") as f:
        writer.write(f)

    # Single-sheet A4 PDF
    c = canvas.Canvas(f"card/{prefix}_single_sheet.pdf", pagesize=A4)
    c.setTitle(f"PETRANS Visiting Card Concept {num} ({title}) — Print Sheet")
    card_w = 85 * mm
    card_h = 55 * mm
    x = (210 * mm - card_w) / 2
    y_front = 170 * mm
    y_back = 90 * mm

    c.setFont("Helvetica-Bold", 11)
    c.drawString(x, y_front + card_h + 4 * mm, f"CONCEPT {num}: {title.upper()} — FRONT SIDE")
    c.drawImage(f"card/{prefix}_front.png", x, y_front, width=card_w, height=card_h)

    c.drawString(x, y_back + card_h + 4 * mm, f"CONCEPT {num}: {title.upper()} — BACK SIDE")
    c.drawImage(f"card/{prefix}_back.png", x, y_back, width=card_w, height=card_h)

    c.setStrokeColorRGB(0.6, 0.6, 0.6)
    c.setLineWidth(0.5)
    c.rect(x - 1*mm, y_front - 1*mm, card_w + 2*mm, card_h + 2*mm, stroke=1, fill=0)
    c.rect(x - 1*mm, y_back - 1*mm, card_w + 2*mm, card_h + 2*mm, stroke=1, fill=0)

    c.setFont("Helvetica", 9)
    c.drawString(x, 40 * mm, f"PETRANS Taxi & Tour Salzburg • Concept {num} • Omer Farooq (+43 660 6416464)")
    c.save()

    # Sync to website/public/card/ and design/
    for suffix in ["front.svg", "back.svg", "front.vectorcraft", "back.vectorcraft", "front.pdf", "back.pdf", "front.png", "back.png", "complete.pdf", "single_sheet.pdf"]:
        fname = f"{prefix}_{suffix}"
        shutil.copy(f"card/{fname}", f"website/public/card/{fname}")
        shutil.copy(f"card/{fname}", f"design/{fname}")

    print(f"Concept {num} ({title}) compiled and synced!")
