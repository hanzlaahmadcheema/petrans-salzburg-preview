import os
import io
import math
import base64
import subprocess
import qrcode
from PIL import Image
import pypdf
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import shutil

def get_tight_fleet_composite_b64(flip_to_left=True, max_width=560):
    def load_tight(path):
        im = Image.open(path).convert("RGBA")
        alpha = im.split()[-1]
        bbox = alpha.point(lambda x: 255 if x > 10 else 0).getbbox()
        return im.crop(bbox) if bbox else im

    v = load_tight("website/public/images/mercedes-v-class-updated.png")
    e = load_tight("website/public/images/mercedes-e-class-updated.png")

    # Normalize V-Class to 600px wide and E-Class to 560px wide so proportions stay exact regardless of source resolution
    v_r = v.transpose(Image.FLIP_LEFT_RIGHT)
    v_r = v_r.resize((600, int(600 * v_r.height / v_r.width)), Image.Resampling.LANCZOS)

    e_r = e.transpose(Image.FLIP_LEFT_RIGHT)
    e_r_scaled = e_r.resize((560, int(560 * e_r.height / e_r.width)), Image.Resampling.LANCZOS)

    offset_x = 235
    offset_y_e = 12
    offset_y_v = 24
    cw = max(v_r.width, offset_x + e_r_scaled.width)
    ch = max(v_r.height + offset_y_v, offset_y_e + e_r_scaled.height)
    comp = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    comp.paste(e_r_scaled, (offset_x, offset_y_e), e_r_scaled)
    comp.paste(v_r, (0, offset_y_v), v_r)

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

def get_salzburg_cropped_b64(size=(1004, 650)):
    im = Image.open("website/public/images/salzburg-hero.jpg").convert("RGB")
    from PIL import ImageOps
    im = ImageOps.fit(im, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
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

fleet_left,  _ = get_tight_fleet_composite_b64(flip_to_left=True,  max_width=560)
fleet_right, _ = get_tight_fleet_composite_b64(flip_to_left=False, max_width=560)

salzburg_panoramic   = get_salzburg_cropped_b64(size=(1004, 340))
salzburg_right_panel = get_salzburg_cropped_b64(size=(620, 650))
salzburg_full_orig   = get_salzburg_cropped_b64(size=(1004, 650))
salzburg_faded_back  = get_salzburg_cropped_b64(size=(1004, 240))

qr_wa = get_qr_b64("https://wa.me/436601640064")
qr_web = get_qr_b64("https://petranstaxisalzburg.com")

# Crisp Vector SVG Icons (24x24 viewBox, ZERO emojis)
ICON_PHONE = '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MAIL = '<rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="COLOR" stroke-width="2.4"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_GLOBE = '<circle cx="12" cy="12" r="10" fill="none" stroke="COLOR" stroke-width="2.4"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" fill="none" stroke="COLOR" stroke-width="2.4"/>'
ICON_PIN = '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill="none" stroke="COLOR" stroke-width="2.4"/><circle cx="12" cy="10" r="3" fill="none" stroke="COLOR" stroke-width="2.4"/>'
ICON_PLANE = '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_MOUNTAIN = '<path d="m8 3 4 8 5-5 5 15H2L8 3z" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_SHIELD = '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
ICON_CAR = '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" fill="none" stroke="COLOR" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2.4"/><path d="M9 17h6" fill="none" stroke="COLOR" stroke-width="2.4"/><circle cx="17" cy="17" r="2" fill="none" stroke="COLOR" stroke-width="2.4"/>'
ICON_CHECK = '<path d="M20 6 9 17l-5-5" fill="none" stroke="COLOR" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'

def icon(svg_str, color, x, y, scale=1.0):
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
# CONCEPT 1: LUXURY RACING TAXI (Senior-Friendly Extra-Large Bold Typography)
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
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c1Dark)" />
  <polygon points="0,375 720,650 0,650" fill="url(#c1Gold)" />
  {front_checker}

  <!-- Executive Contact Info (Large & High-Contrast for Effortless Reading) -->
  <g transform="translate(42, 42)">
    <text x="0" y="46" font-family="'Outfit', sans-serif" font-size="54" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="82" font-family="'Outfit', sans-serif" font-size="22" font-weight="800" fill="#DFBF77" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="100" x2="340" y2="100" stroke="#C5A059" stroke-width="2.5" opacity="0.7" />

    <g transform="translate(0, 132)" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" fill="#FFFFFF">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, -2, 1.08)}
        <text x="38" y="19" font-weight="800">info@petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 48)">
        {icon(ICON_PIN, "#DFBF77", 0, -2, 1.08)}
        <text x="38" y="19" font-weight="800">Ignaz Harrer Strasse 45 / Top 8, 5020 Salzburg</text>
      </g>
      <g transform="translate(0, 96)">
        {icon(ICON_GLOBE, "#DFBF77", 0, -2, 1.08)}
        <text x="38" y="19" font-weight="900" fill="#DFBF77">www.petranstaxisalzburg.com</text>
      </g>
    </g>
  </g>

  <!-- 24/7 Phone Callout on Gold Wedge -->
  <g transform="translate(36, 518)">
    <circle cx="32" cy="32" r="28" fill="#0B0F19" />
    {icon(ICON_PHONE, "#DFBF77", 18, 18, 1.15)}
    <text x="72" y="18" font-family="'Outfit', sans-serif" font-size="16" font-weight="900" fill="#0B0F19" letter-spacing="1.5">24/7 CHAUFFEUR SERVICE</text>
    <text x="72" y="56" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#0B0F19" letter-spacing="0.5">+43 660 1640064</text>
  </g>

  <!-- Tight 2-Car Echelon Fleet -->
  <g transform="translate(465, 375)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="505" height="210" />
  </g>

  <!-- Brand Badge / Logo -->
  <g transform="translate(650, 38)">
    <path d="M 0 0 L 295 0 C 305 0, 310 5, 310 15 L 310 85 C 310 105, 275 110, 245 110 L 0 110 Z" fill="url(#c1Gold)" />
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
      <text x="40" y="26" font-family="'Cinzel', serif" font-size="34" font-weight="900" fill="#0B0F19" letter-spacing="3">PETRANS</text>
      <text x="40" y="50" font-family="'Outfit', sans-serif" font-size="14.5" font-weight="900" fill="#0B0F19" letter-spacing="1.8">TAXI &amp; TOUR SALZBURG</text>
      <text x="40" y="70" font-family="'Plus Jakarta Sans', sans-serif" font-size="11.5" font-weight="800" fill="#1E293B" letter-spacing="1">SAFE • COMFORTABLE • RELIABLE</text>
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
    <text x="72" y="20" font-family="'Outfit', sans-serif" font-size="17" font-weight="900" fill="#0B0F19" letter-spacing="1.2">OMER FAROOQ • 24/7 VIP DISPATCH</text>
    <text x="72" y="58" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#0B0F19">+43 660 1640064</text>
  </g>
</svg>
'''

# ==============================================================================
# CONCEPT 2: EXECUTIVE ALPINE NOIR (Senior-Friendly Large Bold Typography)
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
    <radialGradient id="c2Glow" cx="68%" cy="52%" r="48%">
      <stop offset="0%" stop-color="#C5A059" stop-opacity="0.22" />
      <stop offset="60%" stop-color="#C5A059" stop-opacity="0.05" />
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#c2Dark)" />
  <ellipse cx="680" cy="340" rx="340" ry="200" fill="url(#c2Glow)" />
  <rect x="20" y="20" width="{W - 40}" height="{H - 40}" rx="6" fill="none" stroke="url(#c2Gold)" stroke-width="1.5" opacity="0.5" />
  <path d="M 20 46 L 20 20 L 46 20 M {W-20} 46 L {W-20} 20 L {W-46} 20 M 20 {H-46} L 20 {H-20} L 46 {H-20} M {W-20} {H-46} L {W-20} {H-20} L {W-46} {H-20}" fill="none" stroke="#DFBF77" stroke-width="3" />

  <!-- Top Brand -->
  <g transform="translate(46, 44)">
    <rect x="0" y="0" width="50" height="50" rx="4" fill="#141B2D" stroke="url(#c2Gold)" stroke-width="2" />
    <text x="25" y="36" font-family="'Cinzel', serif" font-size="32" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="66" y="28" font-family="'Cinzel', serif" font-size="32" font-weight="900" fill="#FFFFFF" letter-spacing="3.5">PETRANS</text>
    <text x="66" y="48" font-family="'Plus Jakarta Sans', sans-serif" font-size="13.5" font-weight="800" fill="#DFBF77" letter-spacing="2.5">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <text x="{W - 46}" y="76" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#DFBF77" text-anchor="end" letter-spacing="2">SAFE • COMFORTABLE • RELIABLE</text>

  <!-- Left Profile (Large & Bold) -->
  <g transform="translate(46, 148)">
    <text x="0" y="48" font-family="'Outfit', sans-serif" font-size="54" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="84" font-family="'Plus Jakarta Sans', sans-serif" font-size="20" font-weight="800" fill="#DFBF77" letter-spacing="2.2">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="104" x2="270" y2="104" stroke="#C5A059" stroke-width="3" />

    <g transform="translate(0, 130)" font-family="'Plus Jakarta Sans', sans-serif" font-size="19.5" fill="#FFFFFF">
      <g transform="translate(0, 0)">
        {icon(ICON_MOUNTAIN, "#DFBF77", 0, -2, 0.95)}
        <text x="34" y="17" font-weight="800">Ski Transfer</text>
      </g>
      <g transform="translate(0, 38)">
        {icon(ICON_CAR, "#DFBF77", 0, -2, 0.95)}
        <text x="34" y="17" font-weight="800">Hotel Transfer</text>
      </g>
      <g transform="translate(0, 76)">
        {icon(ICON_PLANE, "#DFBF77", 0, -2, 0.95)}
        <text x="34" y="17" font-weight="800">Airport Transfer</text>
      </g>
      <g transform="translate(0, 114)">
        {icon(ICON_GLOBE, "#DFBF77", 0, -2, 0.95)}
        <text x="34" y="17" font-weight="800">Tours &amp; Sightseeing</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet -->
  <g transform="translate(455, 225)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="510" height="212" />
  </g>

  <!-- Bottom Contact Strip (Aligned Icons, Titles & Pure White Subtitles) -->
  <g transform="translate(40, 495)">
    <rect width="{W - 80}" height="104" rx="8" fill="#111827" stroke="rgba(197, 160, 89, 0.5)" stroke-width="1.5" />

    <g transform="translate(22, 26)">
      {icon(ICON_PHONE, "#DFBF77", 0, 13, 1.1)}
      <text x="36" y="18" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" font-weight="800" fill="#DFBF77" letter-spacing="1.2">24/7 DISPATCH</text>
      <text x="36" y="45" font-family="'Outfit', sans-serif" font-size="23" font-weight="800" fill="#FFFFFF">+43 660 1640064</text>
    </g>

    <line x1="282" y1="18" x2="282" y2="86" stroke="rgba(197, 160, 89, 0.35)" stroke-width="1.5" />

    <g transform="translate(302, 26)">
      {icon(ICON_MAIL, "#DFBF77", 0, 13, 1.1)}
      <text x="36" y="18" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" font-weight="800" fill="#DFBF77" letter-spacing="1.2">EMAIL</text>
      <text x="36" y="45" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">info@petranstaxisalzburg.com</text>
    </g>

    <line x1="654" y1="18" x2="654" y2="86" stroke="rgba(197, 160, 89, 0.35)" stroke-width="1.5" />

    <g transform="translate(672, 26)">
      {icon(ICON_GLOBE, "#DFBF77", 0, 13, 1.1)}
      <text x="36" y="18" font-family="'Plus Jakarta Sans', sans-serif" font-size="12.5" font-weight="800" fill="#DFBF77" letter-spacing="1.2">WEBSITE</text>
      <text x="36" y="45" font-family="'Outfit', sans-serif" font-size="17.5" font-weight="800" fill="#FFFFFF">petranstaxisalzburg.com</text>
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

# ==============================================================================
# CONCEPT 3: ALPINE PLATINUM MINIMALIST (Senior-Friendly Large Bold Typography)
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
  <rect x="0" y="0" width="16" height="{H}" fill="url(#c3GoldBar)" />
  <rect x="26" y="20" width="{W - 46}" height="{H - 40}" fill="none" stroke="#CBD5E1" stroke-width="1.5" />

  <!-- Top Brand -->
  <g transform="translate(48, 44)">
    <circle cx="24" cy="24" r="22" fill="#0F172A" />
    <text x="24" y="33" font-family="'Cinzel', serif" font-size="26" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="60" y="26" font-family="'Cinzel', serif" font-size="32" font-weight="900" fill="#0F172A" letter-spacing="3.5">PETRANS</text>
    <text x="60" y="48" font-family="'Plus Jakarta Sans', sans-serif" font-size="13.5" font-weight="800" fill="#9A7B38" letter-spacing="2.5">TAXI &amp; TOUR SALZBURG</text>
  </g>

  <text x="{W - 46}" y="76" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#334155" text-anchor="end" letter-spacing="1.5">SAFE • COMFORTABLE • RELIABLE</text>

  <!-- Left Executive Info (Large & Bold) -->
  <g transform="translate(48, 148)">
    <text x="0" y="48" font-family="'Outfit', sans-serif" font-size="54" font-weight="900" fill="#0F172A" letter-spacing="-0.5">Omer Farooq</text>
    <text x="0" y="84" font-family="'Plus Jakarta Sans', sans-serif" font-size="20" font-weight="800" fill="#9A7B38" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
    <line x1="0" y1="104" x2="270" y2="104" stroke="#C5A059" stroke-width="3" />

    <g transform="translate(0, 138)" font-family="'Plus Jakarta Sans', sans-serif" font-size="19.5" fill="#0F172A">
      <g transform="translate(0, 0)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 1.0)}
        <text x="32" y="18" font-weight="800">Mercedes V-Class &amp; E-Class</text>
      </g>
      <g transform="translate(0, 44)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 1.0)}
        <text x="32" y="18" font-weight="800">Salzburg &amp; Munich Airports</text>
      </g>
      <g transform="translate(0, 88)">
        {icon(ICON_CHECK, "#9A7B38", 0, -2, 1.0)}
        <text x="32" y="18" font-weight="800">Private Alpine Day Tours</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet -->
  <g transform="translate(455, 225)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="510" height="212" />
  </g>

  <!-- Bottom Contact Bar (Extra Wide & Large Fonts) -->
  <g transform="translate(40, 495)">
    <rect width="{W - 80}" height="104" rx="8" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5" />

    <g transform="translate(20, 26)">
      {icon(ICON_PHONE, "#0F172A", 0, 8, 1.2)}
      <text x="38" y="14" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="800" fill="#475569" letter-spacing="1">24/7 PHONE &amp; WHATSAPP</text>
      <text x="38" y="48" font-family="'Outfit', sans-serif" font-size="28" font-weight="900" fill="#0F172A">+43 660 1640064</text>
    </g>

    <line x1="300" y1="16" x2="300" y2="88" stroke="#CBD5E1" stroke-width="1.5" />

    <g transform="translate(316, 26)">
      {icon(ICON_MAIL, "#0F172A", 0, 8, 1.05)}
      <text x="34" y="14" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="800" fill="#475569" letter-spacing="1">EMAIL</text>
      <text x="34" y="47" font-family="'Plus Jakarta Sans', sans-serif" font-size="18.5" font-weight="800" fill="#0F172A">info@petranstaxisalzburg.com</text>
    </g>

    <line x1="665" y1="16" x2="665" y2="88" stroke="#CBD5E1" stroke-width="1.5" />

    <g transform="translate(680, 26)">
      {icon(ICON_GLOBE, "#0F172A", 0, 8, 1.05)}
      <text x="34" y="14" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="800" fill="#475569" letter-spacing="1">WEBSITE</text>
      <text x="34" y="47" font-family="'Outfit', sans-serif" font-size="16" font-weight="900" fill="#9A7B38">petranstaxisalzburg.com</text>
    </g>
  </g>
</svg>
'''

c3_back = f'''<?xml version="1.0" encoding="UTF-8"?>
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

# ==============================================================================
# CONCEPT 4: SALZBURG PANORAMA EDITORIAL (Original Colors + Extra-Large Bold Fonts)
# ==============================================================================
c4_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c4BottomFade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19" stop-opacity="0" />
      <stop offset="65%" stop-color="#0B0F19" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#0B0F19" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="c4Gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E6C97E" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="#0B0F19" />
  <image xlink:href="data:image/jpeg;base64,{salzburg_panoramic}" x="0" y="0" width="{W}" height="340" preserveAspectRatio="xMidYMid slice" />
  <rect x="0" y="235" width="{W}" height="105" fill="url(#c4BottomFade)" />
  <line x1="0" y1="330" x2="{W}" y2="330" stroke="url(#c4Gold)" stroke-width="3.5" />

  <!-- Top Left Brand (clean dark plate so Salzburg sky stays 100% original) -->
  <g transform="translate(32, 26)">
    <rect x="0" y="0" width="375" height="76" rx="6" fill="#0B0F19" opacity="0.86" />
    <g transform="translate(14, 13)">
      <rect x="0" y="0" width="50" height="50" fill="#0B0F19" stroke="#C5A059" stroke-width="2" />
      <text x="25" y="36" font-family="'Cinzel', serif" font-size="30" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
      <text x="64" y="28" font-family="'Cinzel', serif" font-size="32" font-weight="900" fill="#FFFFFF" letter-spacing="4">PETRANS</text>
      <text x="64" y="49" font-family="'Outfit', sans-serif" font-size="14" font-weight="800" fill="#DFBF77" letter-spacing="2.8">TAXI &amp; TOUR SALZBURG</text>
    </g>
  </g>

  <!-- Extra-Large & Senior-Friendly Lead Name, Phone, Email & Web -->
  <g transform="translate(38, 352)">
    <text x="0" y="48" font-family="'Outfit', sans-serif" font-size="52" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="78" font-family="'Plus Jakarta Sans', sans-serif" font-size="18.5" font-weight="800" fill="#DFBF77" letter-spacing="2.2">CEO &amp; LEAD CHAUFFEUR</text>

    <g transform="translate(0, 98)">
      {icon(ICON_PHONE, "#DFBF77", 0, 5, 1.3)}
      <text x="40" y="34" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#FFFFFF" letter-spacing="0.8">+43 660 1640064</text>
    </g>

    <g transform="translate(0, 158)" font-family="'Plus Jakarta Sans', sans-serif" font-size="20.5" fill="#FFFFFF">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, -2, 1.05)}
        <text x="34" y="18" font-weight="800">info@petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 42)">
        {icon(ICON_GLOBE, "#DFBF77", 0, -2, 1.05)}
        <text x="34" y="18" font-weight="900" fill="#DFBF77">www.petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 84)">
        {icon(ICON_PIN, "#DFBF77", 0, -2, 1.05)}
        <text x="34" y="16" font-weight="800" font-size="17.5">Ignaz Harrer Strasse 45 / Top 8, 5020 Salzburg</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet resting on horizon -->
  <g transform="translate(490, 320)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="485" height="202" />
  </g>
  <text x="735" y="552" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="1.5">MERCEDES V-CLASS &amp; E-CLASS</text>
  <text x="735" y="578" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#CBD5E1" text-anchor="middle" letter-spacing="2">SAFE • COMFORTABLE • RELIABLE</text>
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

# ==============================================================================
# CONCEPT 5: IMPERIAL IVORY & NAVY HERITAGE (Original Salzburg + Senior-Friendly Fonts)
# ==============================================================================
c5_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <clipPath id="c5RightClip">
      <polygon points="515,0 {W},0 {W},{H} 435,{H}" />
    </clipPath>
    <linearGradient id="c5Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D4AF63" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="{W}" height="{H}" fill="#FAF8F4" />
  <g clip-path="url(#c5RightClip)">
    <image xlink:href="data:image/jpeg;base64,{salzburg_right_panel}" x="435" y="0" width="570" height="{H}" preserveAspectRatio="xMidYMid slice" />
  </g>
  <line x1="515" y1="0" x2="435" y2="{H}" stroke="url(#c5Gold)" stroke-width="5" />

  <!-- LEFT IVORY PANEL (Extra-Large & Bold Typography for Elderly Readability) -->
  <g transform="translate(36, 38)">
    <rect x="0" y="0" width="46" height="46" fill="#0F172A" />
    <text x="23" y="33" font-family="'Cinzel', serif" font-size="28" font-weight="800" fill="#DFBF77" text-anchor="middle">P</text>
    <text x="58" y="24" font-family="'Cinzel', serif" font-size="30" font-weight="900" fill="#0F172A" letter-spacing="3">PETRANS</text>
    <text x="58" y="44" font-family="'Outfit', sans-serif" font-size="13" font-weight="800" fill="#9A7B38" letter-spacing="2">TAXI &amp; TOUR SALZBURG</text>

    <g transform="translate(0, 108)">
      <text x="0" y="44" font-family="'Cinzel', serif" font-size="48" font-weight="900" fill="#0F172A">Omer Farooq</text>
      <text x="0" y="76" font-family="'Outfit', sans-serif" font-size="18" font-weight="800" fill="#9A7B38" letter-spacing="2">CEO &amp; LEAD CHAUFFEUR</text>
      <line x1="0" y1="94" x2="220" y2="94" stroke="#9A7B38" stroke-width="3" />
    </g>

    <g transform="translate(0, 230)">
      {icon(ICON_PHONE, "#9A7B38", 0, 5, 1.3)}
      <text x="38" y="34" font-family="'Outfit', sans-serif" font-size="36" font-weight="900" fill="#0F172A" letter-spacing="0.5">+43 660 1640064</text>
    </g>

    <g transform="translate(0, 305)" font-family="'Plus Jakarta Sans', sans-serif" font-size="19" fill="#0F172A">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#9A7B38", 0, 0, 1.05)}
        <text x="34" y="19" font-weight="800">info@petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 44)">
        {icon(ICON_GLOBE, "#9A7B38", 0, 0, 1.05)}
        <text x="34" y="19" font-weight="900" fill="#0F172A">www.petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 88)">
        {icon(ICON_PIN, "#9A7B38", 0, 0, 1.05)}
        <text x="34" y="18" font-weight="800" font-size="17.5">Ignaz Harrer Strasse 45 / Top 8</text>
        <text x="34" y="42" font-weight="800" font-size="17.5">5020 Salzburg</text>
      </g>
      <g transform="translate(0, 148)">
        {icon(ICON_SHIELD, "#9A7B38", 0, 0, 1.05)}
        <text x="34" y="19" font-weight="800" fill="#334155">Safe • Comfortable • Reliable</text>
      </g>
    </g>
  </g>

  <!-- RIGHT PANEL: Tight 2-Car Echelon Fleet -->
  <g transform="translate(475, 355)">
    <image xlink:href="data:image/png;base64,{fleet_right}" width="500" height="208" />
  </g>
  <rect x="520" y="572" width="415" height="32" rx="4" fill="#0F172A" opacity="0.85" />
  <text x="727.5" y="594" font-family="'Outfit', sans-serif" font-size="15.5" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="2">MERCEDES V-CLASS  •  MERCEDES E-CLASS</text>
</svg>
'''

c5_back = f'''<?xml version="1.0" encoding="UTF-8"?>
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

# ==============================================================================
# CONCEPT 6: SALZBURG ORIGINAL FULL-BLEED & GOLD FOIL (Senior-Friendly Fonts)
# ==============================================================================
c6_front = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="85mm" height="55mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="c6Scrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#070A10" stop-opacity="0.94" />
      <stop offset="42%" stop-color="#070A10" stop-opacity="0.86" />
      <stop offset="54%" stop-color="#070A10" stop-opacity="0.0" />
      <stop offset="100%" stop-color="#070A10" stop-opacity="0.0" />
    </linearGradient>
    <linearGradient id="c6GoldSpine" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#DFBF77" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
  </defs>

  <image xlink:href="data:image/jpeg;base64,{salzburg_full_orig}" x="0" y="0" width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice" />
  <rect width="{W}" height="{H}" fill="url(#c6Scrim)" />
  <rect x="0" y="0" width="24" height="{H}" fill="url(#c6GoldSpine)" />

  <!-- Brand Lockup -->
  <g transform="translate(46, 42)">
    <text x="0" y="34" font-family="'Cinzel', serif" font-size="38" font-weight="900" fill="#DFBF77" letter-spacing="4.5">PETRANS</text>
    <text x="0" y="60" font-family="'Outfit', sans-serif" font-size="15" font-weight="800" fill="#FFFFFF" letter-spacing="2.8">TAXI &amp; TOUR SALZBURG</text>
    <text x="0" y="84" font-family="'Outfit', sans-serif" font-size="13.5" font-weight="800" fill="#DFBF77" letter-spacing="2">SAFE • COMFORTABLE • RELIABLE</text>
  </g>

  <!-- Extra-Large & Senior-Friendly Lead Name + Phone Hero Stack -->
  <g transform="translate(46, 155)">
    <text x="0" y="48" font-family="'Outfit', sans-serif" font-size="54" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">Omer Farooq</text>
    <text x="0" y="84" font-family="'Plus Jakarta Sans', sans-serif" font-size="19" font-weight="800" fill="#DFBF77" letter-spacing="2.2">CEO &amp; CHAUFFEUR SERVICES</text>

    <g transform="translate(0, 108)">
      <rect width="420" height="68" rx="4" fill="url(#c6GoldSpine)" />
      {icon(ICON_PHONE, "#0B0F19", 18, 19, 1.25)}
      <text x="62" y="47" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#0B0F19" letter-spacing="0.8">+43 660 1640064</text>
    </g>

    <g transform="translate(0, 212)" font-family="'Plus Jakarta Sans', sans-serif" font-size="20" fill="#FFFFFF">
      <g transform="translate(0, 0)">
        {icon(ICON_MAIL, "#DFBF77", 0, -2, 1.08)}
        <text x="36" y="19" font-weight="800">info@petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 48)">
        {icon(ICON_GLOBE, "#DFBF77", 0, -2, 1.08)}
        <text x="36" y="19" font-weight="900" fill="#DFBF77">www.petranstaxisalzburg.com</text>
      </g>
      <g transform="translate(0, 96)">
        {icon(ICON_PIN, "#DFBF77", 0, -2, 1.08)}
        <text x="36" y="18" font-weight="800" font-size="18">Ignaz Harrer Strasse 45 / Top 8</text>
        <text x="36" y="44" font-weight="800" font-size="18">5020 Salzburg</text>
      </g>
    </g>
  </g>

  <!-- Tight 2-Car Echelon Fleet -->
  <g transform="translate(475, 355)">
    <image xlink:href="data:image/png;base64,{fleet_left}" width="500" height="208" />
  </g>

  <rect x="525" y="575" width="445" height="32" rx="4" fill="#0B0F19" opacity="0.85" />
  <text x="747.5" y="597" font-family="'Plus Jakarta Sans', sans-serif" font-size="14.5" font-weight="800" fill="#DFBF77" text-anchor="middle" letter-spacing="1.5">WKO REGISTERED  •  V-CLASS &amp; E-CLASS</text>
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
    c.drawString(x, 40 * mm, f"PETRANS Taxi & Tour Salzburg • Concept {num} • Omer Farooq (+43 660 1640064)")
    c.save()

    for suffix in ["front.svg", "back.svg", "front.vectorcraft", "back.vectorcraft", "front.pdf", "back.pdf", "front.png", "back.png", "complete.pdf", "single_sheet.pdf"]:
        fname = f"{prefix}_{suffix}"
        shutil.copy(f"card/{fname}", f"website/public/card/{fname}")
        shutil.copy(f"card/{fname}", f"design/{fname}")

    print(f"Concept {num} ({title}) updated and synced!")
