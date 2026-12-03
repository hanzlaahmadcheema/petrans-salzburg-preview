import os
import subprocess
import shutil

os.makedirs("logo", exist_ok=True)
os.makedirs("design/logo", exist_ok=True)
os.makedirs("website/public/logo", exist_ok=True)

# ==============================================================================
# DRAFT 6: ALPINE SKYLINE & SWEEPING HIGHWAY CREST (Wide Architectural Emblem)
# ==============================================================================
logo6_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700">
  <defs>
    <linearGradient id="l6Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6E5B2" />
      <stop offset="48%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8A671F" />
    </linearGradient>
    <linearGradient id="l6GoldH" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#9A7B38" />
      <stop offset="50%" stop-color="#F6E5B2" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <radialGradient id="l6SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF9E2" stop-opacity="0.95" />
      <stop offset="35%" stop-color="#DFBF77" stop-opacity="0.55" />
      <stop offset="70%" stop-color="#C5A059" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l6SunDisc" cx="38%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFFBE8" />
      <stop offset="55%" stop-color="#F6E5B2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
    <clipPath id="l6OvalClip">
      <rect x="160" y="65" width="880" height="340" rx="170" />
    </clipPath>
  </defs>

  <rect width="1200" height="700" fill="#0B0F19" />

  <!-- Wide Oval Luxury Frame -->
  <rect x="150" y="55" width="900" height="360" rx="180" fill="#11192B" stroke="url(#l6Gold)" stroke-width="6" />
  <rect x="164" y="69" width="872" height="332" rx="166" fill="none" stroke="#DFBF77" stroke-width="1.5" opacity="0.45" />

  <g clip-path="url(#l6OvalClip)">
    <!-- Radiant Golden Sun & Rays on Right -->
    <circle cx="805" cy="155" r="115" fill="url(#l6SunGlow)" />
    <g transform="translate(805, 155)" opacity="0.55">
      <line x1="-70" y1="0" x2="70" y2="0" stroke="#FFF3C4" stroke-width="2" />
      <line x1="0" y1="-70" x2="0" y2="70" stroke="#FFF3C4" stroke-width="2" />
      <line x1="-50" y1="-50" x2="50" y2="50" stroke="#F6E5B2" stroke-width="1.6" />
      <line x1="-50" y1="50" x2="50" y2="-50" stroke="#F6E5B2" stroke-width="1.6" />
    </g>
    <circle cx="805" cy="155" r="32" fill="url(#l6SunDisc)" />

    <!-- Multi-Peak Salzburg Mountain Range -->
    <polygon points="150,310 315,155 465,310" fill="#1C2944" />
    <polygon points="315,155 465,310 345,310 315,225" fill="#C5A059" opacity="0.5" />
    <polygon points="315,155 288,185 315,195 342,185" fill="#F8FAFC" />

    <polygon points="355,310 565,105 775,310" fill="#131C30" />
    <polygon points="565,105 775,310 590,310 565,205" fill="url(#l6Gold)" opacity="0.92" />
    <polygon points="565,105 520,155 548,150 565,168 582,150 610,155" fill="#FFFFFF" />

    <polygon points="680,310 865,175 1050,310" fill="#1B2740" />
    <polygon points="865,175 1050,310 885,310 865,235" fill="#DFBF77" opacity="0.65" />

    <!-- Valley Floor -->
    <path d="M 150 305 Q 600 280 1050 305 L 1050 420 L 150 420 Z" fill="#080C15" />

    <!-- Wide Sweeping Alpine Highway Entering from Bottom Left to Center Pass -->
    <path d="M 555 292 C 535 322 405 345 350 415 L 615 415 C 625 350 580 322 578 292 Z" fill="#141F33" stroke="url(#l6Gold)" stroke-width="4" />
    <path d="M 566 296 C 550 326 485 352 465 410" fill="none" stroke="#FFF3C4" stroke-width="4.5" stroke-dasharray="14 10" stroke-linecap="round" />
  </g>

  <!-- Large & Bold Typography Below -->
  <text x="600" y="510" font-family="'Cinzel', serif" font-size="104" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="14">PETRANS</text>
  <rect x="260" y="532" width="680" height="4" fill="url(#l6GoldH)" />
  <text x="600" y="582" font-family="'Outfit', sans-serif" font-size="36" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="8">TAXI &amp; TOUR SALZBURG</text>
  <text x="600" y="632" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="800" fill="#F8FAFC" text-anchor="middle" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

# ==============================================================================
# DRAFT 7: DIAMOND ALPINE CREST & SUMMIT ROAD (Faceted Luxury Diamond Emblem)
# ==============================================================================
logo7_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="900" viewBox="0 0 1000 900">
  <defs>
    <linearGradient id="l7Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6E5B2" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8A671F" />
    </linearGradient>
    <radialGradient id="l7SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF9E2" stop-opacity="0.98" />
      <stop offset="35%" stop-color="#DFBF77" stop-opacity="0.6" />
      <stop offset="70%" stop-color="#C5A059" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l7SunDisc" cx="40%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFFBE8" />
      <stop offset="55%" stop-color="#F6E5B2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
    <clipPath id="l7DiamondClip">
      <polygon points="500,58 752,310 500,562 248,310" />
    </clipPath>
  </defs>

  <rect width="1000" height="900" fill="#0B0F19" />

  <!-- Outer Diamond Frame -->
  <polygon points="500,42 768,310 500,578 232,310" fill="#11192B" stroke="url(#l7Gold)" stroke-width="6" />
  <polygon points="500,58 752,310 500,562 248,310" fill="none" stroke="#DFBF77" stroke-width="1.5" opacity="0.5" />

  <g clip-path="url(#l7DiamondClip)">
    <!-- Radiant Sun Rising Right -->
    <circle cx="595" cy="215" r="95" fill="url(#l7SunGlow)" />
    <g transform="translate(595, 215)" opacity="0.55">
      <line x1="-60" y1="0" x2="60" y2="0" stroke="#FFF3C4" stroke-width="2" />
      <line x1="0" y1="-60" x2="0" y2="60" stroke="#FFF3C4" stroke-width="2" />
      <line x1="-42" y1="-42" x2="42" y2="42" stroke="#F6E5B2" stroke-width="1.5" />
      <line x1="-42" y1="42" x2="42" y2="-42" stroke="#F6E5B2" stroke-width="1.5" />
    </g>
    <circle cx="595" cy="215" r="28" fill="url(#l7SunDisc)" />

    <!-- Twin Flanking Peaks + Center Snow Peak -->
    <polygon points="240,340 375,215 480,340" fill="#1C2944" />
    <polygon points="530,340 645,235 760,340" fill="#1C2944" />
    <polygon points="645,235 760,340 660,340 645,280" fill="#C5A059" opacity="0.55" />

    <polygon points="340,350 500,145 660,350" fill="#121B2E" />
    <polygon points="500,145 660,350 515,350 500,245" fill="url(#l7Gold)" opacity="0.92" />
    <polygon points="500,145 462,195 486,190 500,206 514,190 538,195" fill="#FFFFFF" />

    <!-- Lower Valley -->
    <rect x="230" y="340" width="540" height="240" fill="#080C15" />

    <!-- Bold Perspective Road from Bottom Diamond Vertex to Mountain Base -->
    <polygon points="484,340 516,340 620,570 380,570" fill="#162136" />
    <polygon points="484,340 490,340 398,570 380,570" fill="url(#l7Gold)" />
    <polygon points="510,340 516,340 620,570 602,570" fill="url(#l7Gold)" />
    <polygon points="498,354 502,354 504,376 496,376" fill="#FFF3C4" />
    <polygon points="495,394 505,394 508,426 492,426" fill="#FFF3C4" />
    <polygon points="491,448 509,448 514,492 486,492" fill="#FFF3C4" />
    <polygon points="485,514 515,514 520,562 480,562" fill="#FFF3C4" />
  </g>

  <!-- Corner Stars on Left & Right Diamond Points -->
  <path d="M 190 296 L 194 306 L 204 310 L 194 314 L 190 324 L 186 314 L 176 310 L 186 306 Z" fill="url(#l7Gold)" />
  <path d="M 810 296 L 814 306 L 824 310 L 814 314 L 810 324 L 806 314 L 796 310 L 806 306 Z" fill="url(#l7Gold)" />

  <!-- Large & Bold Typography -->
  <text x="500" y="680" font-family="'Cinzel', serif" font-size="96" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="14">PETRANS</text>
  <text x="500" y="738" font-family="'Outfit', sans-serif" font-size="34" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="7">TAXI &amp; TOUR SALZBURG</text>
  <line x1="260" y1="768" x2="740" y2="768" stroke="url(#l7Gold)" stroke-width="2.5" opacity="0.7" />
  <text x="500" y="812" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="800" fill="#F8FAFC" text-anchor="middle" letter-spacing="4.5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

# ==============================================================================
# DRAFT 8: MONOGRAM "P" ROAD-RIBBON & ALPINE CROWN (Bespoke Brand Mark)
# ==============================================================================
logo8_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="620" viewBox="0 0 1200 620">
  <defs>
    <linearGradient id="l8Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6E5B2" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8A671F" />
    </linearGradient>
    <radialGradient id="l8SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF9E2" stop-opacity="0.98" />
      <stop offset="35%" stop-color="#DFBF77" stop-opacity="0.6" />
      <stop offset="70%" stop-color="#C5A059" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l8SunDisc" cx="40%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFFBE8" />
      <stop offset="55%" stop-color="#F6E5B2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
  </defs>

  <rect width="1200" height="620" fill="#0B0F19" />

  <!-- LEFT BESPOKE "P" + MOUNTAIN CROWN + ROAD-RIBBON MONOGRAM -->
  <g transform="translate(65, 70)">
    <!-- Radiant Sun behind Mountain Crown -->
    <circle cx="290" cy="120" r="85" fill="url(#l8SunGlow)" />
    <g transform="translate(290, 120)" opacity="0.55">
      <line x1="-52" y1="0" x2="52" y2="0" stroke="#FFF3C4" stroke-width="2" />
      <line x1="0" y1="-52" x2="0" y2="52" stroke="#FFF3C4" stroke-width="2" />
      <line x1="-38" y1="-38" x2="38" y2="38" stroke="#F6E5B2" stroke-width="1.5" />
      <line x1="-38" y1="38" x2="38" y2="-38" stroke="#F6E5B2" stroke-width="1.5" />
    </g>
    <circle cx="290" cy="120" r="24" fill="url(#l8SunDisc)" />

    <!-- Alpine Mountain Crown Sitting Above the "P" -->
    <polygon points="75,180 175,62 275,180" fill="#1C2944" stroke="url(#l8Gold)" stroke-width="3" />
    <polygon points="175,62 275,180 185,180 175,120" fill="url(#l8Gold)" opacity="0.9" />
    <polygon points="175,62 148,96 168,92 175,104 182,92 202,96" fill="#FFFFFF" />

    <polygon points="195,180 265,98 335,180" fill="#152036" stroke="url(#l8Gold)" stroke-width="2.5" />
    <polygon points="265,98 335,180 272,180 265,138" fill="#DFBF77" opacity="0.75" />

    <!-- Bold Geometric "P" Formed as a Luxury Highway -->
    <!-- Vertical Stem Road -->
    <path d="M 85 180 L 145 180 L 145 450 L 70 450 Z" fill="#141F33" stroke="url(#l8Gold)" stroke-width="5" />
    <line x1="112" y1="196" x2="112" y2="438" stroke="#FFF3C4" stroke-width="4.5" stroke-dasharray="18 14" stroke-linecap="round" />

    <!-- Curved "P" Loop Road -->
    <path d="M 145 180 L 255 180 C 335 180 375 225 375 278 C 375 332 335 375 255 375 L 145 375 L 145 322 L 245 322 C 292 322 318 302 318 278 C 318 254 292 232 245 232 L 145 232 Z" fill="#141F33" stroke="url(#l8Gold)" stroke-width="5" />
    <!-- Dashed Center Lane Along the Curved "P" Loop -->
    <path d="M 155 206 L 250 206 C 312 206 346 238 346 278 C 346 318 312 348 250 348 L 155 348" fill="none" stroke="#FFF3C4" stroke-width="4" stroke-dasharray="16 12" stroke-linecap="round" />
  </g>

  <!-- RIGHT TYPOGRAPHY LOCKUP -->
  <g transform="translate(475, 195)">
    <text x="0" y="96" font-family="'Cinzel', serif" font-size="122" font-weight="900" fill="#FFFFFF" letter-spacing="8">PETRANS</text>
    <rect x="4" y="124" width="655" height="5" fill="url(#l8Gold)" />
    <text x="4" y="180" font-family="'Outfit', sans-serif" font-size="40" font-weight="900" fill="#DFBF77" letter-spacing="6">TAXI &amp; TOUR SALZBURG</text>
    <text x="4" y="236" font-family="'Plus Jakarta Sans', sans-serif" font-size="24" font-weight="800" fill="#F8FAFC" letter-spacing="4">SAFE  •  COMFORTABLE  •  RELIABLE</text>
  </g>
</svg>
'''

drafts = [
    (6, "petrans_logo_draft6", logo6_svg),
    (7, "petrans_logo_draft7", logo7_svg),
    (8, "petrans_logo_draft8", logo8_svg),
]

for num, name, svg_src in drafts:
    svg_path = f"logo/{name}.svg"
    vc_path  = f"logo/{name}.vectorcraft"
    pdf_path = f"logo/{name}.pdf"
    png_path = f"logo/{name}.png"

    with open(svg_path, "w") as f:
        f.write(svg_src)

    for src, dst in [(svg_path, vc_path), (vc_path, pdf_path), (vc_path, png_path)]:
        cmd = ["vectorcraft-cli", "convert", src, dst]
        if dst.endswith(".png"):
            cmd.extend(["--scale", "2"])
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print("Error converting", dst, res.stderr)

    for ext in ["svg", "vectorcraft", "pdf", "png"]:
        shutil.copy(f"logo/{name}.{ext}", f"design/logo/{name}.{ext}")
        shutil.copy(f"logo/{name}.{ext}", f"website/public/logo/{name}.{ext}")

    print(f"Logo Draft {num} ({name}) compiled and synced!")
