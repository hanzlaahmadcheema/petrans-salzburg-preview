import os
import io
import math
import base64
import subprocess
import qrcode
from PIL import Image, ImageEnhance, ImageOps
import pypdf
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import shutil

def get_tight_car_b64(image_path, flip_horizontal=False, max_size=(620, 420)):
    im = Image.open(image_path).convert("RGBA")
    alpha = im.split()[-1]
    bbox = alpha.point(lambda x: 255 if x > 10 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    if flip_horizontal:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if max_size:
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8"), im.size

def get_salzburg_cropped_b64(size=(1004, 650), darken=1.0, duotone=False):
    im = Image.open("website/public/images/salzburg-hero.jpg").convert("RGB")
    im = ImageOps.fit(im, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
    if duotone:
        gray = ImageOps.grayscale(im)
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

def get_tight_fleet_composite_b64(flip_to_left=True, max_width=560):
    def load_tight(path):
        im = Image.open(path).convert("RGBA")
        alpha = im.split()[-1]
        bbox = alpha.point(lambda x: 255 if x > 10 else 0).getbbox()
        return im.crop(bbox) if bbox else im

    v = load_tight("website/public/images/mercedes-v-class-updated.png")
    e = load_tight("website/public/images/mercedes-e-class-updated.png")

    # Build right-facing echelon first (matches reference image exactly)
    v_r = v.transpose(Image.FLIP_LEFT_RIGHT)
    e_r = e.transpose(Image.FLIP_LEFT_RIGHT)
    e_r_scaled = e_r.resize((int(e_r.width * 0.82), int(e_r.height * 0.82)), Image.Resampling.LANCZOS)

    cw = max(v_r.width, 195 + e_r_scaled.width)
    ch = max(v_r.height + 20, 10 + e_r_scaled.height)
    comp = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    comp.paste(e_r_scaled, (195, 10), e_r_scaled)
    comp.paste(v_r, (0, 20), v_r)

    alpha = comp.split()[-1]
    bbox = alpha.point(lambda x: 255 if x > 10 else 0).getbbox()
    if bbox:
        comp = comp.crop(bbox)
    if flip_to_left:
        comp = comp.transpose(Image.FLIP_LEFT_RIGHT)

    comp.thumbnail((max_width, 400), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    comp.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8"), comp.size

fleet_left,  fl_sz = get_tight_fleet_composite_b64(flip_to_left=True,  max_width=560)
fleet_right, fr_sz = get_tight_fleet_composite_b64(flip_to_left=False, max_width=560)

# Salzburg backgrounds
salzburg_panoramic = get_salzburg_cropped_b64(size=(1004, 380), darken=1.0, duotone=False)
salzburg_right_panel = get_salzburg_cropped_b64(size=(620, 650), darken=1.0, duotone=False)
salzburg_duotone_full = get_salzburg_cropped_b64(size=(1004, 650), darken=1.0, duotone=False)
salzburg_faded_back = get_salzburg_cropped_b64(size=(1004, 240), darken=1.0, duotone=False)

qr_wa = get_qr_b64("https://wa.me/436606416464")
qr_web = get_qr_b64("https://petrans-salzburg.at")

# Crisp Vector SVG Icons (24x24 viewBox, ZERO emojis)
ICON_PHONE = '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MAIL = '<rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="COLOR" stroke-width="2.2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_GLOBE = '<circle cx="12" cy="12" r="10" fill="none" stroke="COLOR" stroke-width="2.2"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" fill="none" stroke="COLOR" stroke-width="2.2"/>'
ICON_PIN = '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill="none" stroke="COLOR" stroke-width="2.2"/><circle cx="12" cy="10" r="3" fill="none" stroke="COLOR" stroke-width="2.2"/>'
ICON_PLANE = '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MOUNTAIN = '<path d="m8 3 4 8 5-5 5 15H2L8 3z" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_SHIELD = '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_CAR = '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2.2"/><path d="M9 17h6" fill="none" stroke="COLOR" stroke-width="2.2"/><circle cx="17" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2.2"/>'
ICON_CHECK = '<path d="M20 6 9 17l-5-5" fill="none" stroke="COLOR" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'

def icon(svg_str, color, x, y, scale=0.85):
    s = svg_str.replace("COLOR", color)
    return f'<g transform="translate({x},{y}) scale({scale})">{s}</g>'

def generate_checkered_strip(x1, y1, x2, y2, square_size=16, rows=2, color1="#0B0F19", color2="#FFFFFF"):
    dx = x2 - x1
    dy = y2 - y1
    dist = math.hypot(dx, dy)
    angle = math.degrees(math.atan2(dy, dx))
    cols = int(dist // square_size) + 4
    elements = [f'<g transform="translate({x1},{y1}) rotate({angle})">']
    for r in range(rows):
        y_offset = (r - rows/2) * square_size
        for c in range(cols):
            x_offset = c * square_size - square_size
            fill = color1 if (r + c) % 2 == 0 else color2
            elements.append(f'<rect x="{x_offset:.1f}" y="{y_offset:.1f}" width="{square_size}" height="{square_size}" fill="{fill}" />')
    elements.append('</g>')
    return "\n".join(elements)

front_checker = generate_checkered_strip(-40, 360, 780, 660, square_size=16, rows=2)
back_checker  = generate_checkered_strip(-40, 270, 880, 670, square_size=16, rows=2)

# ==============================================================================
# CONCEPT 1: LUXURY RACING TAXI (Both Updated Cars + Large Bold Fonts)
# ==============================================================================
c1_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c1Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <linearGradient id="c1Dark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141B2D" />
      <stop offset="60%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#070A10" />
    </linearGradient>
    <pattern id="c1Carbon" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#0B0F19" />
      <circle cx="1.5" cy="1.5" r="0.8" fill="#162032" opacity="0.6" />
      <circle cx="4.5" cy="4.5" r="0.8" fill="#162032" opacity="0.6" />
    </pattern>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c1Dark)" />
  <rect width="{W}" height="{H}" fill="url(#c1Carbon)" opacity="0.8" />
  <polygon points="0,375 720,650 0,650" fill="url(#c1Gold)" />
  {front_checker}

  <!-- Executive Contact Info (Large & Bold) -->
  <g transform="translate(48, 52)">
    <text x="0" y="42" font-family="'Outfit', sans-serif" font-size="48" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="76" font-family="'Outfit', sans-serif" font-size="20" font-weight="800" fill="#DFBF77" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="94" x2="290" y2="94" stroke="#C5A059" stroke-width="2" opacity="0.55" />

    <g transform="translate(0, 128)" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" fill="#F1F5F9">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, -2, 0.9)}
        <text x="34" y="16" font-weight="700">farooqcheema64164@gmail.com</text>
      </g>
      <g transform="translate(0, 42)">
        {icon(ICON_PIN, "#DFBF77", 0, -2, 0.9)}
        <text x="34" y="16" font-weight="700">Salzburg Airport &amp; City Centre, 5020 AT</text>
      </g>
      <g transform="translate(0, 84)">
        {icon(ICON_GLOBE, "#DFBF77", 0, -2, 0.9)}
        <text x="34" y="16" font-weight="800" fill="#DFBF77">www.petrans-salzburg.at</text>
      </g>
    </g>
  </g>

  <!-- 24/7 Phone Callout on Gold Wedge (Large & Bold) -->
  <g transform="translate(42, 526)">
    <circle cx="30" cy="30" r="26" fill="#0B0F19" />
    {icon(ICON_PHONE, "#DFBF77", 17, 17, 1.08)}
    <text x="70" y="18" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#0B0F19" letter-spacing="1.5">24/7 CHAUFFEUR SERVICE</text>
    <text x="70" y="52" font-family="'Outfit', sans-serif" font-size="34" font-weight="900" fill="#0B0F19" letter-spacing="0.5">+43 660 6416464</text>
  </g>

  <!-- Tight 2-Car Echelon Fleet: V-Class & E-Class -->
  <g transform="translate(445, 365)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="520" height="216" />
  </g>

  <!-- Brand Badge / Logo -->
  <g transform="translate(675, 45)">
    <path d="M 0 0 L 265 0 C 275 0, 280 5, 280 15 L 280 80 C 280 100, 245 105, 215 105 L 0 105 Z" fill="url(#c1Gold)" />
    <g transform="translate(20, 22)">
      <g transform="translate(0, 2)">
        <rect x="0" y="0" width="8" height="8" fill="#0B0F19" />
        <rect x="8" y="0" width="8" height="8" fill="#FFFFFF" />
        <rect x="16" y="0" width="8" height="8" fill="#0B0F19" />
        <rect x="24" y="0" width="8" height="8" fill="#FFFFFF" />
        <rect x="0" y="8" width="8" height="8" fill="#FFFFFF" />
        <rect x="8" y="8" width="8" height="8" fill="#0B0F19" />
        <rect x="16" y="8" width="8" height="8" fill="#FFFFFF" />
        <rect x="24" y="8" width="8" height="8" fill="#0B0F19" />
      </g>
      <text x="38" y="24" font-family="'Cinzel', serif" font-size="30" font-weight="900" fill="#0B0F19" letter-spacing="3">PETRANS</text>
      <text x="38" y="45" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#0B0F19" letter-spacing="1.8">TAXI &amp; TOUR SALZBURG</text>
      <text x="38" y="62" font-family="'Plus Jakarta Sans', sans-serif" font-size="10" font-weight="700" fill="#1E293B" letter-spacing="1">WKO CERTIFIED CHAUFFEUR</text>
    </g>
  </g>
</svg>
'''

c1_back = f'''<?xml version="1.0" encoding="UTF-8"?>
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
  <polygon points="0,270 860,650 0,650" fill="url(#c1GoldBack)" />
  {back_checker}

  <!-- WhatsApp QR -->
  <g transform="translate(80, 32)">
    <rect width="170" height="205" rx="10" fill="#FFFFFF" />
    <rect width="170" height="42" rx="10" fill="#C5A059" />
    <rect y="25" width="170" height="17" fill="#C5A059" />
    <text x="85" y="28" font-family="'Outfit', sans-serif" font-size="17" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="1">WHATSAPP</text>
    <image xlink:href="data:image/png;base64,{qr_wa}" x="15" y="50" width="140" height="140" />
  </g>

  <!-- Center Brand & Bold Services (Vector Icons, Large Bold Fonts) -->
  <g transform="translate(310, 40)">
    <path d="M 0 0 L 360 0 C 375 0, 385 12, 385 28 L 385 68 C 385 88, 355 92, 325 92 L 0 92 Z" fill="url(#c1GoldBack)" />
    <text x="24" y="38" font-family="'Cinzel', serif" font-size="32" font-weight="900" fill="#0B0F19" letter-spacing="3.5">PETRANS</text>
    <text x="24" y="64" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#0B0F19" letter-spacing="2">TAXI &amp; TOUR SALZBURG</text>

    <g transform="translate(0, 118)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" fill="#F8FAFC">
      <g transform="translate(0, 0)">
        {icon(ICON_CAR, "#DFBF77", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700">Mercedes-Benz V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 36)">
        {icon(ICON_PLANE, "#DFBF77", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700">Salzburg &amp; Munich Airport Transfers</text>
      </g>
      <g transform="translate(0, 72)">
        {icon(ICON_MOUNTAIN, "#DFBF77", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700">Hallstatt • Zell am See • Eagles Nest</text>
      </g>
    </g>
  </g>

  <!-- Online Booking QR -->
  <g transform="translate(755, 32)">
    <rect width="170" height="205" rx="10" fill="#FFFFFF" />
    <rect width="170" height="42" rx="10" fill="#C5A059" />
    <rect y="25" width="170" height="17" fill="#C5A059" />
    <text x="85" y="28" font-family="'Outfit', sans-serif" font-size="16" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="1">BOOK ONLINE</text>
    <image xlink:href="data:image/png;base64,{qr_web}" x="15" y="50" width="140" height="140" />
  </g>

  <!-- Large Bold Phone Callout -->
  <g transform="translate(50, 505)">
    <circle cx="36" cy="36" r="32" fill="#0B0F19" />
    {icon(ICON_PHONE, "#DFBF77", 20, 20, 1.3)}
    <text x="84" y="22" font-family="'Outfit', sans-serif" font-size="15" font-weight="800" fill="#0B0F19" letter-spacing="1.5">OMER FAROOQ • DIRECT VIP DISPATCH</text>
    <text x="84" y="64" font-family="'Outfit', sans-serif" font-size="42" font-weight="900" fill="#0B0F19" letter-spacing="1">+43 660 6416464</text>
  </g>
</svg>
'''

# ==============================================================================
# CONCEPT 2: EXECUTIVE ALPINE NOIR (Both Updated Cars + Large Bold Fonts)
# ==============================================================================
c2_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c2Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EEDAA2" />
      <stop offset="45%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
    <linearGradient id="c2Dark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#111827" />
      <stop offset="50%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#05070B" />
    </linearGradient>
    <radialGradient id="c2Glow" cx="65%" cy="55%" r="48%">
      <stop offset="0%" stop-color="#C5A059" stop-opacity="0.22" />
      <stop offset="60%" stop-color="#C5A059" stop-opacity="0.05" />
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c2Dark)" />
  <ellipse cx="660" cy="360" rx="340" ry="200" fill="url(#c2Glow)" />
  <rect x="24" y="24" width="{W - 48}" height="{H - 48}" rx="6" fill="none" stroke="url(#c2Gold)" stroke-width="1.5" opacity="0.5" />
  <path d="M 24 48 L 24 24 L 48 24 M {W-24} 48 L {W-24} 24 L {W-48} 24 M 24 {H-48} L 24 {H-24} L 48 {H-24} M {W-24} {H-48} L {W-24} {H-24} L {W-48} {H-24}" fill="none" stroke="#DFBF77" stroke-width="3" />

  <!-- Top Brand -->
  <g transform="translate(55, 52)">
    <rect x="0" y="0" width="46" height="46" rx="4" fill="#141B2D" stroke="url(#c2Gold)" stroke-width="1.8" />
    <text x="23" y="33" font-family="'Cinzel', serif" font-size="30" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="62" y="26" font-family="'Cinzel', serif" font-size="28" font-weight="800" fill="#FFFFFF" letter-spacing="3.5">PETRANS</text>
    <text x="62" y="45" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="700" fill="#DFBF77" letter-spacing="2.5">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <text x="{W - 55}" y="80" font-family="'Outfit', sans-serif" font-size="12" font-weight="800" fill="#DFBF77" text-anchor="end" letter-spacing="2">WKO LICENSED CHAUFFEUR</text>

  <!-- Left Profile (Large & Bold) -->
  <g transform="translate(55, 165)">
    <text x="0" y="44" font-family="'Outfit', sans-serif" font-size="46" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="76" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="800" fill="#DFBF77" letter-spacing="2.5">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="94" x2="220" y2="94" stroke="#C5A059" stroke-width="2.5" />

    <g transform="translate(0, 128)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" fill="#E2E8F0">
      <g transform="translate(0, 0)">
        {icon(ICON_CAR, "#DFBF77", 0, -2, 0.85)}
        <text x="30" y="15" font-weight="700">Mercedes-Benz V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 36)">
        {icon(ICON_PLANE, "#DFBF77", 0, -2, 0.85)}
        <text x="30" y="15" font-weight="700">Salzburg Airport (SZG) Transfers</text>
      </g>
      <g transform="translate(0, 72)">
        {icon(ICON_MOUNTAIN, "#DFBF77", 0, -2, 0.85)}
        <text x="30" y="15" font-weight="700">Hallstatt &amp; Alpine Day Tours</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet: V-Class & E-Class -->
  <g transform="translate(430, 235)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="525" height="218" />
  </g>

  <!-- Bottom Contact Strip (Large & Bold) -->
  <g transform="translate(55, 512)">
    <rect width="{W - 110}" height="82" rx="8" fill="#111827" stroke="rgba(197, 160, 89, 0.4)" stroke-width="1.2" />

    <g transform="translate(24, 24)">
      {icon(ICON_PHONE, "#DFBF77", 0, 6, 1.0)}
      <text x="34" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#DFBF77" letter-spacing="1">24/7 DISPATCH</text>
      <text x="34" y="38" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#FFFFFF">+43 660 6416464</text>
    </g>

    <line x1="295" y1="14" x2="295" y2="68" stroke="rgba(197, 160, 89, 0.3)" stroke-width="1.2" />

    <g transform="translate(315, 24)">
      {icon(ICON_MAIL, "#DFBF77", 0, 6, 0.95)}
      <text x="32" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#DFBF77" letter-spacing="1">EMAIL</text>
      <text x="32" y="37" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" font-weight="700" fill="#FFFFFF">farooqcheema64164@gmail.com</text>
    </g>

    <line x1="645" y1="14" x2="645" y2="68" stroke="rgba(197, 160, 89, 0.3)" stroke-width="1.2" />

    <g transform="translate(665, 24)">
      {icon(ICON_GLOBE, "#DFBF77", 0, 6, 0.95)}
      <text x="32" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#DFBF77" letter-spacing="1">SALZBURG, AT</text>
      <text x="32" y="37" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#DFBF77">petrans-salzburg.at</text>
    </g>
  </g>
</svg>
'''

c2_back = f'''<?xml version="1.0" encoding="UTF-8"?>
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
  <rect x="24" y="24" width="{W - 48}" height="{H - 48}" rx="6" fill="none" stroke="url(#c2GoldB)" stroke-width="1.5" opacity="0.5" />
  <path d="M 24 48 L 24 24 L 48 24 M {W-24} 48 L {W-24} 24 L {W-48} 24 M 24 {H-48} L 24 {H-24} L 48 {H-24} M {W-24} {H-48} L {W-24} {H-24} L {W-48} {H-24}" fill="none" stroke="#DFBF77" stroke-width="3" />

  <g transform="translate(220, 200)">
    <circle cx="0" cy="0" r="76" fill="#141B2D" stroke="url(#c2GoldB)" stroke-width="2.5" />
    <text x="0" y="24" font-family="'Cinzel', serif" font-size="68" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="0" y="128" font-family="'Cinzel', serif" font-size="36" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="4">PETRANS</text>
    <text x="0" y="158" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
    <text x="0" y="192" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#FFFFFF" text-anchor="middle">OMER FAROOQ</text>
    <text x="0" y="222" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#DFBF77" text-anchor="middle">+43 660 6416464</text>
  </g>

  <line x1="435" y1="80" x2="435" y2="{H - 80}" stroke="url(#c2GoldB)" stroke-width="1.5" opacity="0.35" />

  <g transform="translate(480, 90)">
    <text x="0" y="20" font-family="'Outfit', sans-serif" font-size="24" font-weight="800" fill="#FFFFFF" letter-spacing="1">VIP Chauffeur Dispatch</text>
    <text x="0" y="48" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="600" fill="#DFBF77">Scan for instant WhatsApp or online fares:</text>

    <g transform="translate(0, 80)">
      <rect width="185" height="245" rx="10" fill="#141B2D" stroke="rgba(197, 160, 89, 0.5)" stroke-width="1.5" />
      <rect width="185" height="40" rx="10" fill="url(#c2GoldB)" />
      <rect y="22" width="185" height="18" fill="url(#c2GoldB)" />
      <text x="92.5" y="26" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="1">WHATSAPP</text>
      <rect x="20" y="54" width="145" height="145" rx="6" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="22" y="56" width="141" height="141" />
      <text x="92.5" y="224" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#FFFFFF" text-anchor="middle">+43 660 6416464</text>
    </g>

    <g transform="translate(225, 80)">
      <rect width="185" height="245" rx="10" fill="#141B2D" stroke="rgba(197, 160, 89, 0.5)" stroke-width="1.5" />
      <rect width="185" height="40" rx="10" fill="url(#c2GoldB)" />
      <rect y="22" width="185" height="18" fill="url(#c2GoldB)" />
      <text x="92.5" y="26" font-family="'Outfit', sans-serif" font-size="15" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="1">ONLINE BOOKING</text>
      <rect x="20" y="54" width="145" height="145" rx="6" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="22" y="56" width="141" height="141" />
      <text x="92.5" y="224" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#DFBF77" text-anchor="middle">petrans-salzburg.at</text>
    </g>

    <text x="0" y="370" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="700" fill="#DFBF77">Salzburg Airport • Hallstatt • Zell am See • Munich • Vienna</text>
  </g>
</svg>
'''

# ==============================================================================
# CONCEPT 3: ALPINE PLATINUM MINIMALIST (Both Updated Cars + Large Bold Fonts)
# ==============================================================================
c3_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c3Plat" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#F1F5F9" />
    </linearGradient>
    <linearGradient id="c3GoldBar" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c3Plat)" />
  <rect x="0" y="0" width="14" height="{H}" fill="url(#c3GoldBar)" />
  <rect x="26" y="24" width="{W - 50}" height="{H - 48}" fill="none" stroke="#CBD5E1" stroke-width="1.2" />

  <!-- Top Brand -->
  <g transform="translate(55, 52)">
    <circle cx="22" cy="22" r="20" fill="#0F172A" />
    <text x="22" y="30" font-family="'Cinzel', serif" font-size="24" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="56" y="24" font-family="'Cinzel', serif" font-size="28" font-weight="900" fill="#0F172A" letter-spacing="3.5">PETRANS</text>
    <text x="56" y="43" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="800" fill="#9A7B38" letter-spacing="2.5">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <text x="{W - 55}" y="78" font-family="'Outfit', sans-serif" font-size="12" font-weight="800" fill="#475569" text-anchor="end" letter-spacing="1.5">WKO SALZBURG CERTIFIED</text>

  <!-- Left Executive Info (Large & Bold) -->
  <g transform="translate(55, 165)">
    <text x="0" y="44" font-family="'Outfit', sans-serif" font-size="46" font-weight="900" fill="#0F172A" letter-spacing="-0.5">Omer Farooq</text>
    <text x="0" y="76" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="800" fill="#9A7B38" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="94" x2="230" y2="94" stroke="#C5A059" stroke-width="2.5" />

    <g transform="translate(0, 128)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" fill="#334155">
      <g transform="translate(0, 0)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 0.85)}
        <text x="28" y="15" font-weight="700">Mercedes V-Class &amp; E-Class Fleet</text>
      </g>
      <g transform="translate(0, 36)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 0.85)}
        <text x="28" y="15" font-weight="700">Salzburg &amp; Munich Airport Transfers</text>
      </g>
      <g transform="translate(0, 72)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 0.85)}
        <text x="28" y="15" font-weight="700">Private Alpine Tours (Hallstatt)</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet: V-Class & E-Class -->
  <g transform="translate(430, 240)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="525" height="218" />
  </g>

  <!-- Bottom Contact Bar (Large & Bold) -->
  <g transform="translate(55, 515)">
    <rect width="{W - 110}" height="80" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" />

    <g transform="translate(22, 22)">
      {icon(ICON_PHONE, "#0F172A", 0, 6, 1.0)}
      <text x="32" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#64748B" letter-spacing="1">24/7 PHONE &amp; WHATSAPP</text>
      <text x="32" y="38" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#0F172A">+43 660 6416464</text>
    </g>

    <line x1="295" y1="14" x2="295" y2="66" stroke="#CBD5E1" stroke-width="1.2" />

    <g transform="translate(315, 22)">
      {icon(ICON_MAIL, "#0F172A", 0, 6, 0.95)}
      <text x="32" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#64748B" letter-spacing="1">EMAIL</text>
      <text x="32" y="37" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" font-weight="700" fill="#0F172A">farooqcheema64164@gmail.com</text>
    </g>

    <line x1="645" y1="14" x2="645" y2="66" stroke="#CBD5E1" stroke-width="1.2" />

    <g transform="translate(665, 22)">
      {icon(ICON_GLOBE, "#0F172A", 0, 6, 0.95)}
      <text x="32" y="12" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="800" fill="#64748B" letter-spacing="1">WEBSITE</text>
      <text x="32" y="37" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#9A7B38">petrans-salzburg.at</text>
    </g>
  </g>
</svg>
'''

c3_back = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <rect x="0" y="0" width="14" height="{H}" fill="#C5A059" />
  <rect x="26" y="24" width="{W - 50}" height="{H - 48}" fill="none" stroke="rgba(197, 160, 89, 0.35)" stroke-width="1.2" />

  <g transform="translate(65, 85)">
    <text x="0" y="36" font-family="'Cinzel', serif" font-size="38" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
    <text x="0" y="68" font-family="'Outfit', sans-serif" font-size="15" font-weight="800" fill="#DFBF77" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>

    <g transform="translate(0, 120)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" fill="#F1F5F9">
      <g transform="translate(0, 0)">
        {icon(ICON_PLANE, "#DFBF77", 0, -2, 0.9)}
        <text x="32" y="15" font-weight="700">Salzburg &amp; Munich Airport Transfers</text>
      </g>
      <g transform="translate(0, 44)">
        {icon(ICON_MOUNTAIN, "#DFBF77", 0, -2, 0.9)}
        <text x="32" y="15" font-weight="700">Hallstatt • Zell am See • Eagles Nest</text>
      </g>
      <g transform="translate(0, 88)">
        {icon(ICON_CAR, "#DFBF77", 0, -2, 0.9)}
        <text x="32" y="15" font-weight="700">Mercedes-Benz V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 132)">
        {icon(ICON_SHIELD, "#DFBF77", 0, -2, 0.9)}
        <text x="32" y="15" font-weight="700">WKO Salzburg Licensed Carrier</text>
      </g>
    </g>

    <text x="0" y="375" font-family="'Outfit', sans-serif" font-size="24" font-weight="900" fill="#FFFFFF">OMER FAROOQ</text>
    <text x="0" y="410" font-family="'Outfit', sans-serif" font-size="30" font-weight="900" fill="#DFBF77">+43 660 6416464</text>
  </g>

  <g transform="translate(565, 65)">
    <rect width="375" height="520" rx="12" fill="#FFFFFF" />
    <text x="187.5" y="48" font-family="'Cinzel', serif" font-size="19" font-weight="900" fill="#0F172A" text-anchor="middle" letter-spacing="2">INSTANT DISPATCH</text>
    <line x1="30" y1="68" x2="345" y2="68" stroke="#E2E8F0" stroke-width="1.5" />

    <g transform="translate(26, 95)">
      <rect width="150" height="225" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2" />
      <rect width="150" height="36" rx="8" fill="#0F172A" />
      <rect y="18" width="150" height="18" fill="#0F172A" />
      <text x="75" y="23" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#DFBF77" text-anchor="middle">WHATSAPP</text>
      <image xlink:href="data:image/png;base64,{qr_wa}" x="10" y="48" width="130" height="130" />
      <text x="75" y="205" font-family="'Outfit', sans-serif" font-size="12" font-weight="800" fill="#0F172A" text-anchor="middle">+43 660 6416464</text>
    </g>

    <g transform="translate(198, 95)">
      <rect width="150" height="225" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2" />
      <rect width="150" height="36" rx="8" fill="#C5A059" />
      <rect y="18" width="150" height="18" fill="#C5A059" />
      <text x="75" y="23" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#0B0F19" text-anchor="middle">BOOK ONLINE</text>
      <image xlink:href="data:image/png;base64,{qr_web}" x="10" y="48" width="130" height="130" />
      <text x="75" y="205" font-family="'Outfit', sans-serif" font-size="12" font-weight="800" fill="#9A7B38" text-anchor="middle">petrans-salzburg.at</text>
    </g>

    <text x="187.5" y="405" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#0F172A" text-anchor="middle">+43 660 6416464</text>
    <text x="187.5" y="432" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" font-weight="700" fill="#9A7B38" text-anchor="middle">24/7 Priority Chauffeur Hotline</text>
  </g>
</svg>
'''

# ==============================================================================
# CONCEPT 4: SALZBURG PANORAMA EDITORIAL (Updated Cars + Large Bold Fonts)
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
  </defs>

  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <image xlink:href="data:image/jpeg;base64,{salzburg_panoramic}" x="0" y="0" width="{W}" height="380" preserveAspectRatio="xMidYMid slice" />
  <!-- Original Salzburg colors preserved with zero sky filter -->
  <rect x="0" y="230" width="{W}" height="150" fill="url(#c4BottomFade)" />
  <line x1="0" y1="365" x2="{W}" y2="365" stroke="url(#c4Gold)" stroke-width="3" />

  <!-- Top Left Brand (clean dark plate so Salzburg sky stays 100% original) -->
  <g transform="translate(36, 30)">
    <rect x="0" y="0" width="340" height="68" rx="6" fill="#0B0F19" opacity="0.82" />
    <g transform="translate(12, 11)">
      <rect x="0" y="0" width="46" height="46" fill="#0B0F19" stroke="#C5A059" stroke-width="2" />
      <text x="23" y="33" font-family="'Cinzel', serif" font-size="28" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
      <text x="60" y="25" font-family="'Cinzel', serif" font-size="30" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
      <text x="60" y="45" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#DFBF77" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
    </g>
  </g>

  <!-- Large & Bold Lead Name + Phone -->
  <g transform="translate(48, 392)">
    <text x="0" y="42" font-family="'Outfit', sans-serif" font-size="46" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="70" font-family="'Plus Jakarta Sans', sans-serif" font-size="15.5" font-weight="800" fill="#DFBF77" letter-spacing="2.2">CEO &amp; LEAD CHAUFFEUR</text>

    <g transform="translate(0, 92)">
      {icon(ICON_PHONE, "#DFBF77", 0, 3, 1.15)}
      <text x="36" y="28" font-family="'Outfit', sans-serif" font-size="33" font-weight="900" fill="#FFFFFF" letter-spacing="0.8">+43 660 6416464</text>
    </g>

    <g transform="translate(0, 150)" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" fill="#F1F5F9">
      {icon(ICON_MAIL, "#DFBF77", 0, -2, 0.85)}
      <text x="30" y="15" font-weight="700">farooqcheema64164@gmail.com</text>
      
      {icon(ICON_GLOBE, "#DFBF77", 0, 30, 0.85)}
      <text x="30" y="47" font-weight="800" fill="#DFBF77">www.petrans-salzburg.at</text>
      
      {icon(ICON_PIN, "#DFBF77", 275, 30, 0.85)}
      <text x="302" y="47" font-weight="700">5020 Salzburg, Austria</text>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet resting on horizon -->
  <g transform="translate(450, 325)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="520" height="216" />
  </g>
  <text x="745" y="565" font-family="'Outfit', sans-serif" font-size="12.5" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1.8">MERCEDES-BENZ V-CLASS &amp; E-CLASS FLEET</text>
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

  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <rect x="28" y="28" width="{W-56}" height="{H-56}" fill="none" stroke="url(#c4BackGold)" stroke-width="2" opacity="0.65" />
  <rect x="36" y="36" width="{W-72}" height="{H-72}" fill="none" stroke="#C5A059" stroke-width="0.8" opacity="0.4" />

  <g transform="translate({W/2}, 96)">
    <text x="0" y="0" font-family="'Cinzel', serif" font-size="38" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="5">PETRANS</text>
    <text x="0" y="30" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="3.5">TAXI &amp; TOUR SALZBURG • AUSTRIA</text>
    <line x1="-160" y1="50" x2="160" y2="50" stroke="url(#c4BackGold)" stroke-width="1.8" opacity="0.7" />
  </g>

  <g transform="translate(72, 195)" font-family="'Plus Jakarta Sans', sans-serif" font-size="16.5" fill="#F8FAFC">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" letter-spacing="2">CHAUFFEUR SERVICES</text>
    
    <g transform="translate(0, 34)">
      {icon(ICON_PLANE, "#DFBF77", 0, -2, 0.9)}
      <text x="34" y="16" font-weight="700">Salzburg &amp; Munich Airport Transfers</text>
    </g>
    <g transform="translate(0, 80)">
      {icon(ICON_MOUNTAIN, "#DFBF77", 0, -2, 0.9)}
      <text x="34" y="16" font-weight="700">Private Alpine Tours (Hallstatt, Eagles Nest)</text>
    </g>
    <g transform="translate(0, 126)">
      {icon(ICON_CAR, "#DFBF77", 0, -2, 0.9)}
      <text x="34" y="16" font-weight="700">Mercedes-Benz V-Class &amp; E-Class VIP</text>
    </g>
    <g transform="translate(0, 172)">
      {icon(ICON_SHIELD, "#DFBF77", 0, -2, 0.9)}
      <text x="34" y="16" font-weight="700">WKO Certified Austrian Carrier</text>
    </g>

    <g transform="translate(0, 245)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#FFFFFF">Omer Farooq</text>
      <text x="175" y="0" font-family="'Outfit', sans-serif" font-size="22" font-weight="900" fill="#DFBF77">+43 660 6416464</text>
    </g>
  </g>

  <g transform="translate(595, 200)">
    <g transform="translate(0, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="175" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">WHATSAPP</text>
      <text x="72.5" y="195" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="600" fill="#CBD5E1" text-anchor="middle">Direct Dispatch</text>
    </g>

    <g transform="translate(175, 0)">
      <rect width="145" height="145" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="135" height="135" />
      <text x="72.5" y="175" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1">WEBSITE</text>
      <text x="72.5" y="195" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="600" fill="#CBD5E1" text-anchor="middle">petrans-salzburg.at</text>
    </g>
  </g>

  <text x="{W/2}" y="{H - 55}" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="700" fill="#CBD5E1" text-anchor="middle" letter-spacing="1.5">SALZBURG CITY CENTRE  •  5020 SALZBURG, AUSTRIA  •  24/7 CHAUFFEUR SERVICE</text>
</svg>
'''

# ==============================================================================
# CONCEPT 5: IMPERIAL IVORY & NAVY HERITAGE (Side-by-Side Updated Cars + Large Bold Fonts)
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
  </defs>

  <rect width="{W}" height="{H}" fill="#FAF8F4" />
  <g clip-path="url(#c5RightClip)">
    <image xlink:href="data:image/jpeg;base64,{salzburg_right_panel}" x="385" y="0" width="620" height="{H}" preserveAspectRatio="xMidYMid slice" />
    <!-- Original Salzburg colors preserved -->
  </g>
  <line x1="485" y1="0" x2="385" y2="{H}" stroke="url(#c5Gold)" stroke-width="5" />

  <!-- LEFT IVORY PANEL (Large & Bold Typography) -->
  <g transform="translate(42, 42)">
    <rect x="0" y="0" width="42" height="42" fill="#0F172A" />
    <text x="21" y="30" font-family="'Cinzel', serif" font-size="26" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="54" y="22" font-family="'Cinzel', serif" font-size="27" font-weight="900" fill="#0F172A" letter-spacing="3">PETRANS</text>
    <text x="54" y="40" font-family="'Outfit', sans-serif" font-size="11.5" font-weight="800" fill="#9A7B38" letter-spacing="2">TAXI &amp; TOUR SALZBURG</text>

    <g transform="translate(0, 118)">
      <text x="0" y="38" font-family="'Cinzel', serif" font-size="40" font-weight="900" fill="#0F172A">Omer Farooq</text>
      <text x="0" y="66" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#9A7B38" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
      <line x1="0" y1="82" x2="180" y2="82" stroke="#9A7B38" stroke-width="2.5" />
    </g>

    <g transform="translate(0, 232)">
      {icon(ICON_PHONE, "#9A7B38", 0, 5, 1.1)}
      <text x="34" y="28" font-family="'Outfit', sans-serif" font-size="31" font-weight="900" fill="#0F172A" letter-spacing="0.5">+43 660 6416464</text>
    </g>

    <g transform="translate(0, 305)" font-family="'Plus Jakarta Sans', sans-serif" font-size="14.5" fill="#1E293B">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#9A7B38", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700">farooqcheema64164@gmail.com</text>
      </g>
      <g transform="translate(0, 38)">
        {icon(ICON_GLOBE, "#9A7B38", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="800" fill="#0F172A">www.petrans-salzburg.at</text>
      </g>
      <g transform="translate(0, 76)">
        {icon(ICON_PIN, "#9A7B38", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700">Salzburg Airport &amp; City Centre</text>
      </g>
      <g transform="translate(0, 114)">
        {icon(ICON_SHIELD, "#9A7B38", 0, 0, 0.85)}
        <text x="30" y="16" font-weight="700" fill="#334155">WKO Salzburg Licensed Carrier</text>
      </g>
    </g>
  </g>

  <!-- RIGHT PANEL: Tight 2-Car Echelon Fleet -->
  <g transform="translate(440, 345)">
    <image xlink:href="data:image/png;base64,{fleet_right}" width="535" height="222" />
  </g>
  <text x="708" y="595" font-family="'Outfit', sans-serif" font-size="12.5" font-weight="800" fill="#E6C97E" text-anchor="middle" letter-spacing="2">MERCEDES V-CLASS  •  MERCEDES E-CLASS</text>
</svg>
'''

c5_back = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#FAF8F4" />
  <rect width="{W}" height="175" fill="#0F172A" />
  <image xlink:href="data:image/jpeg;base64,{salzburg_faded_back}" x="0" y="0" width="{W}" height="175" opacity="0.35" preserveAspectRatio="xMidYMid slice" />
  <line x1="0" y1="175" x2="{W}" y2="175" stroke="#C5A059" stroke-width="4" />

  <text x="55" y="82" font-family="'Cinzel', serif" font-size="36" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
  <text x="55" y="114" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" letter-spacing="2.8">PRIVATE CHAUFFEUR &amp; ALPINE TOURS • SALZBURG</text>
  <text x="{W - 55}" y="100" font-family="'Outfit', sans-serif" font-size="26" font-weight="900" fill="#FFFFFF" text-anchor="end">+43 660 6416464</text>

  <g transform="translate(55, 222)" font-family="'Plus Jakarta Sans', sans-serif" fill="#0F172A">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#9A7B38" letter-spacing="2">OUR SIGNATURE SERVICES</text>
    
    <g transform="translate(0, 36)" font-size="16.5">
      {icon(ICON_PLANE, "#9A7B38", 0, -2, 0.9)}
      <text x="34" y="15" font-weight="800">Airport Transfers</text>
      <text x="34" y="37" font-size="13.5" font-weight="600" fill="#475569">Salzburg (SZG) &amp; Munich (MUC)</text>
    </g>
    <g transform="translate(0, 110)" font-size="16.5">
      {icon(ICON_MOUNTAIN, "#9A7B38", 0, -2, 0.9)}
      <text x="34" y="15" font-weight="800">8-Hour Private Day Tours</text>
      <text x="34" y="37" font-size="13.5" font-weight="600" fill="#475569">Hallstatt • Eagle's Nest • Zell am See</text>
    </g>
    <g transform="translate(0, 184)" font-size="16.5">
      {icon(ICON_CAR, "#9A7B38", 0, -2, 0.9)}
      <text x="34" y="15" font-weight="800">Mercedes-Benz Executive Fleet</text>
      <text x="34" y="37" font-size="13.5" font-weight="600" fill="#475569">V-Class (up to 8 pax) &amp; E-Class Sedan</text>
    </g>
  </g>

  <line x1="530" y1="220" x2="530" y2="555" stroke="#CBD5E1" stroke-width="1.8" />

  <g transform="translate(575, 226)">
    <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#9A7B38" letter-spacing="2">INSTANT RESERVATIONS</text>

    <g transform="translate(0, 35)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="140" height="140" />
      <text x="75" y="178" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#0F172A" text-anchor="middle">WHATSAPP</text>
    </g>

    <g transform="translate(185, 35)">
      <rect width="150" height="150" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="140" height="140" />
      <text x="75" y="178" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#9A7B38" text-anchor="middle">ONLINE FARE</text>
    </g>
  </g>

  <rect x="0" y="{H - 44}" width="{W}" height="44" fill="#0F172A" />
  <text x="{W/2}" y="{H - 16}" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" font-weight="700" fill="#DFBF77" text-anchor="middle" letter-spacing="2">OMER FAROOQ  •  FAROOQCHEEMA64164@GMAIL.COM  •  PETRANS-SALZBURG.AT</text>
</svg>
'''

# ==============================================================================
# CONCEPT 6: SALZBURG GOLD DUOTONE & FOIL (Updated Cars + Large Bold Fonts)
# ==============================================================================
c6_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c6Scrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#070A10" stop-opacity="0.92" />
      <stop offset="38%" stop-color="#070A10" stop-opacity="0.82" />
      <stop offset="50%" stop-color="#070A10" stop-opacity="0.0" />
      <stop offset="100%" stop-color="#070A10" stop-opacity="0.0" />
    </linearGradient>
    <linearGradient id="c6GoldSpine" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
  </defs>

  <image xlink:href="data:image/jpeg;base64,{salzburg_duotone_full}" x="0" y="0" width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice" />
  <rect width="{W}" height="{H}" fill="url(#c6Scrim)" />
  <rect x="0" y="0" width="24" height="{H}" fill="url(#c6GoldSpine)" />

  <!-- Brand Lockup -->
  <g transform="translate(55, 45)">
    <text x="0" y="30" font-family="'Cinzel', serif" font-size="34" font-weight="900" fill="#DFBF77" letter-spacing="4.5">PETRANS</text>
    <text x="0" y="54" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#FFFFFF" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <!-- Large & Bold Lead Name + Phone Hero Stack -->
  <g transform="translate(55, 160)">
    <text x="0" y="44" font-family="'Outfit', sans-serif" font-size="48" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="76" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="800" fill="#DFBF77" letter-spacing="2.5">CEO &amp; CHAUFFEUR SERVICES</text>

    <g transform="translate(0, 102)">
      <rect width="380" height="58" fill="url(#c6GoldSpine)" />
      {icon(ICON_PHONE, "#0B0F19", 18, 16, 1.05)}
      <text x="58" y="40" font-family="'Outfit', sans-serif" font-size="33" font-weight="900" fill="#0B0F19" letter-spacing="0.8">+43 660 6416464</text>
    </g>

    <g transform="translate(0, 200)" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" fill="#F8FAFC">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, 0, 0.88)}
        <text x="34" y="16" font-weight="700">farooqcheema64164@gmail.com</text>
      </g>
      <g transform="translate(0, 40)">
        {icon(ICON_GLOBE, "#DFBF77", 0, 0, 0.88)}
        <text x="34" y="16" font-weight="800" fill="#DFBF77">www.petrans-salzburg.at</text>
      </g>
      <g transform="translate(0, 80)">
        {icon(ICON_PIN, "#DFBF77", 0, 0, 0.88)}
        <text x="34" y="16" font-weight="700">Salzburg City Centre • 5020 Austria</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet -->
  <g transform="translate(445, 345)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="525" height="218" />
  </g>

  <text x="{W - 40}" y="{H - 26}" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="800" fill="#E2E8F0" text-anchor="end" letter-spacing="1.5">WKO REGISTERED  •  V-CLASS &amp; E-CLASS CHAUFFEUR</text>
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

  <rect width="{W}" height="{H}" fill="url(#c6BackGold)" />
  <rect x="26" y="26" width="{W-52}" height="{H-52}" fill="none" stroke="#0B0F19" stroke-width="2.5" />

  <g transform="translate(65, 80)">
    <text x="0" y="36" font-family="'Cinzel', serif" font-size="42" font-weight="900" fill="#0B0F19" letter-spacing="4">PETRANS</text>
    <text x="0" y="68" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#0B0F19" letter-spacing="3">TAXI &amp; TOUR SALZBURG</text>
    <line x1="0" y1="90" x2="400" y2="90" stroke="#0B0F19" stroke-width="2.5" />

    <g transform="translate(0, 130)" font-family="'Plus Jakarta Sans', sans-serif" font-size="17" fill="#0B0F19">
      <g transform="translate(0, 0)">
        {icon(ICON_PLANE, "#0B0F19", 0, -2, 0.92)}
        <text x="36" y="16" font-weight="800">Airport Transfers (Salzburg &amp; Munich)</text>
      </g>
      <g transform="translate(0, 48)">
        {icon(ICON_MOUNTAIN, "#0B0F19", 0, -2, 0.92)}
        <text x="36" y="16" font-weight="800">Private Alpine Tours (Hallstatt • Tyrol)</text>
      </g>
      <g transform="translate(0, 96)">
        {icon(ICON_CAR, "#0B0F19", 0, -2, 0.92)}
        <text x="36" y="16" font-weight="800">Mercedes-Benz V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 144)">
        {icon(ICON_SHIELD, "#0B0F19", 0, -2, 0.92)}
        <text x="36" y="16" font-weight="800">24/7 Fixed Fares • WKO Licensed</text>
      </g>
    </g>

    <g transform="translate(0, 365)">
      <text x="0" y="0" font-family="'Outfit', sans-serif" font-size="26" font-weight="900" fill="#0B0F19">OMER FAROOQ</text>
      <text x="0" y="38" font-family="'Outfit', sans-serif" font-size="34" font-weight="900" fill="#0B0F19">+43 660 6416464</text>
    </g>
  </g>

  <rect x="575" y="65" width="365" height="520" fill="#0B0F19" />
  <g transform="translate(612, 110)">
    <text x="145" y="0" font-family="'Outfit', sans-serif" font-size="16" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="2.5">SCAN TO CONNECT</text>

    <g transform="translate(72, 35)">
      <rect width="146" height="146" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_wa}" x="5" y="5" width="136" height="136" />
      <text x="73" y="175" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="1.5">WHATSAPP</text>
    </g>

    <g transform="translate(72, 245)">
      <rect width="146" height="146" fill="#FFFFFF" />
      <image xlink:href="data:image/png;base64,{qr_web}" x="5" y="5" width="136" height="136" />
      <text x="73" y="175" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1.5">PETRANS-SALZBURG.AT</text>
    </g>
  </g>
</svg>
'''

all_concepts = [
    (1, "petrans_visiting_card", "Luxury Racing Taxi", c1_front, c1_back),
    (2, "petrans_card_design2",  "Executive Alpine Noir", c2_front, c2_back),
    (3, "petrans_card_design3",  "Alpine Platinum Minimalist", c3_front, c3_back),
    (4, "petrans_card_design4",  "Salzburg Panorama Editorial", c4_front, c4_back),
    (5, "petrans_card_design5",  "Imperial Ivory & Navy Heritage", c5_front, c5_back),
    (6, "petrans_card_design6",  "Salzburg Gold Duotone & Foil", c6_front, c6_back),
]

for num, prefix, title, f_svg, b_svg in all_concepts:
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

    print(f"Concept {num} ({title}) updated and synced!")
