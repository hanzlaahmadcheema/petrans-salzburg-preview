import os
import subprocess
import shutil

os.makedirs("logo", exist_ok=True)
os.makedirs("design/logo", exist_ok=True)
os.makedirs("website/public/logo", exist_ok=True)

# ==============================================================================
# DRAFT 1: ALPINE CREST & WINDING HIGHWAY SHIELD (Luxury Heraldic Emblem)
# ==============================================================================
logo1_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800">
  <defs>
    <linearGradient id="l1Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3DFA2" />
      <stop offset="45%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8C6A23" />
    </linearGradient>
    <linearGradient id="l1GoldH" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#9A7B38" />
      <stop offset="50%" stop-color="#F3DFA2" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <linearGradient id="l1Slate" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#17223B" />
      <stop offset="100%" stop-color="#090D16" />
    </linearGradient>
    <radialGradient id="l1SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF6D6" stop-opacity="0.95" />
      <stop offset="35%" stop-color="#DFBF77" stop-opacity="0.55" />
      <stop offset="70%" stop-color="#C5A059" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l1SunDisc" cx="40%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFF9E6" />
      <stop offset="55%" stop-color="#F3DFA2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
    <linearGradient id="l1Road" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1E293B" />
      <stop offset="100%" stop-color="#06090F" />
    </linearGradient>
    <clipPath id="l1ShieldClip">
      <path d="M 320 95 L 680 95 L 680 285 C 680 390 500 475 500 475 C 500 475 320 390 320 285 Z" />
    </clipPath>
  </defs>

  <!-- Dark Luxury Presentation Canvas -->
  <rect width="1000" height="800" fill="#0B0F19" />

  <!-- Outer Shield Frame -->
  <path d="M 304 80 L 696 80 L 696 290 C 696 406 500 498 500 498 C 500 498 304 406 304 290 Z" fill="url(#l1Slate)" stroke="url(#l1Gold)" stroke-width="5" />
  <path d="M 316 92 L 684 92 L 684 286 C 684 393 500 480 500 480 C 500 480 316 393 316 286 Z" fill="none" stroke="#DFBF77" stroke-width="1.5" opacity="0.5" />

  <!-- Shield Interior Artwork -->
  <g clip-path="url(#l1ShieldClip)">
    <!-- Radiant Golden Sun & Shine -->
    <circle cx="578" cy="168" r="95" fill="url(#l1SunGlow)" />
    <g transform="translate(578, 168)" opacity="0.45">
      <line x1="-58" y1="0" x2="58" y2="0" stroke="#F3DFA2" stroke-width="2" />
      <line x1="0" y1="-58" x2="0" y2="58" stroke="#F3DFA2" stroke-width="2" />
      <line x1="-42" y1="-42" x2="42" y2="42" stroke="#F3DFA2" stroke-width="1.5" />
      <line x1="-42" y1="42" x2="42" y2="-42" stroke="#F3DFA2" stroke-width="1.5" />
    </g>
    <circle cx="578" cy="168" r="26" fill="url(#l1SunDisc)" />

    <!-- Back Mountain Ridge (Shadow & Light Facets) -->
    <polygon points="300,310 415,175 510,275 595,185 700,310" fill="#23314D" />
    <polygon points="415,175 450,212 425,245 385,220" fill="#C5A059" opacity="0.45" />
    <polygon points="595,185 635,235 585,245 570,212" fill="#DFBF77" opacity="0.55" />

    <!-- Central Dominant Alpine Peak -->
    <polygon points="340,340 500,145 660,340" fill="#141E33" />
    <!-- Illuminated Right Facet of Main Peak -->
    <polygon points="500,145 660,340 520,340 495,245" fill="url(#l1Gold)" opacity="0.88" />
    <!-- Snow Cap Highlight -->
    <polygon points="500,145 462,192 485,188 500,204 516,188 538,192" fill="#F8FAFC" />

    <!-- Foreground Foothills -->
    <path d="M 300 325 Q 400 295 500 330 Q 600 295 700 325 L 700 490 L 300 490 Z" fill="#0B111E" />

    <!-- Winding S-Curve Alpine Highway -->
    <path d="M 488 320 C 482 345 435 362 435 390 C 435 422 525 442 500 485 L 595 485 C 580 432 488 412 490 385 C 492 362 506 345 508 320 Z" fill="url(#l1Road)" stroke="url(#l1Gold)" stroke-width="3" />
    <!-- Dashed Center Highway Line -->
    <path d="M 498 324 C 494 346 462 364 462 388 C 462 416 545 438 545 480" fill="none" stroke="#F3DFA2" stroke-width="3.5" stroke-dasharray="10 8" stroke-linecap="round" />
  </g>

  <!-- 4-Point Alpine North Star above Crest -->
  <path d="M 500 42 L 506 60 L 524 66 L 506 72 L 500 90 L 494 72 L 476 66 L 494 60 Z" fill="url(#l1Gold)" />

  <!-- Decorative Side Laurel / Wing Lines -->
  <line x1="210" y1="560" x2="310" y2="560" stroke="url(#l1GoldH)" stroke-width="2.5" />
  <line x1="690" y1="560" x2="790" y2="560" stroke="url(#l1GoldH)" stroke-width="2.5" />

  <!-- Wordmark -->
  <text x="500" y="578" font-family="'Cinzel', serif" font-size="72" font-weight="900" fill="#F8FAFC" text-anchor="middle" letter-spacing="14">PETRANS</text>
  <text x="500" y="625" font-family="'Outfit', sans-serif" font-size="24" font-weight="800" fill="url(#l1GoldH)" text-anchor="middle" letter-spacing="8">TAXI &amp; TOUR SALZBURG</text>

  <!-- Bottom Tagline Divider -->
  <line x1="330" y1="654" x2="670" y2="654" stroke="#C5A059" stroke-width="1.5" opacity="0.5" />
  <text x="500" y="690" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="700" fill="#94A3B8" text-anchor="middle" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

# ==============================================================================
# DRAFT 2: HORIZON MONOLITH & PERSPECTIVE ROAD (Modern Geometric Lockup)
# ==============================================================================
logo2_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
  <defs>
    <linearGradient id="l2Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3DFA2" />
      <stop offset="50%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8C6A23" />
    </linearGradient>
    <radialGradient id="l2SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF6D6" stop-opacity="0.95" />
      <stop offset="40%" stop-color="#DFBF77" stop-opacity="0.5" />
      <stop offset="75%" stop-color="#C5A059" stop-opacity="0.15" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l2SunDisc" cx="40%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFF9E6" />
      <stop offset="55%" stop-color="#F3DFA2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
    <linearGradient id="l2GoldV" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F3DFA2" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
  </defs>

  <rect width="1200" height="600" fill="#0B0F19" />

  <!-- LEFT ARCHITECTURAL ICON MARK -->
  <g transform="translate(85, 110)">
    <!-- Outer Rounded Monolith Frame -->
    <rect x="0" y="0" width="360" height="360" rx="44" fill="#12192B" stroke="url(#l2Gold)" stroke-width="6" />
    <rect x="16" y="16" width="328" height="328" rx="32" fill="none" stroke="#DFBF77" stroke-width="1.2" opacity="0.35" />

    <!-- Radiant Rising Alpine Sun with Shine -->
    <circle cx="180" cy="138" r="82" fill="url(#l2SunGlow)" />
    <g transform="translate(180, 138)" opacity="0.5">
      <line x1="-52" y1="0" x2="52" y2="0" stroke="#F3DFA2" stroke-width="2" />
      <line x1="0" y1="-52" x2="0" y2="52" stroke="#F3DFA2" stroke-width="2" />
      <line x1="-38" y1="-38" x2="38" y2="38" stroke="#F3DFA2" stroke-width="1.5" />
      <line x1="-38" y1="38" x2="38" y2="-38" stroke="#F3DFA2" stroke-width="1.5" />
    </g>
    <circle cx="180" cy="138" r="24" fill="url(#l2SunDisc)" />

    <!-- Twin Geometric Alpine Peaks -->
    <polygon points="44,230 135,105 215,230" fill="#1F2B47" />
    <polygon points="135,105 215,230 148,230 135,165" fill="url(#l2GoldV)" opacity="0.85" />
    <polygon points="145,230 235,120 316,230" fill="#162036" />
    <polygon points="235,120 316,230 250,230 235,172" fill="url(#l2GoldV)" opacity="0.95" />

    <!-- Horizon Ribbon -->
    <rect x="34" y="226" width="292" height="4" fill="url(#l2Gold)" />

    <!-- Sweeping 3-Point Perspective Highway Emerging Forward -->
    <polygon points="162,230 198,230 296,336 64,336" fill="#070A12" />
    <!-- Gold Highway Shoulders -->
    <polygon points="162,230 168,230 82,336 64,336" fill="url(#l2Gold)" />
    <polygon points="192,230 198,230 296,336 278,336" fill="url(#l2Gold)" />
    <!-- Perspective Center Dashes -->
    <polygon points="178,240 182,240 184,255 176,255" fill="#F3DFA2" />
    <polygon points="175,268 185,268 188,290 172,290" fill="#F3DFA2" />
    <polygon points="170,304 190,304 195,332 165,332" fill="#F3DFA2" />
  </g>

  <!-- RIGHT TYPOGRAPHY LOCKUP -->
  <g transform="translate(505, 195)">
    <text x="0" y="88" font-family="'Cinzel', serif" font-size="108" font-weight="900" fill="#F8FAFC" letter-spacing="10">PETRANS</text>
    <rect x="4" y="114" width="600" height="4" fill="url(#l2Gold)" />
    <text x="4" y="164" font-family="'Outfit', sans-serif" font-size="32" font-weight="800" fill="#DFBF77" letter-spacing="8.5">TAXI &amp; TOUR SALZBURG</text>
    <text x="4" y="216" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="700" fill="#94A3B8" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
  </g>
</svg>
'''

# ==============================================================================
# DRAFT 3: GOLDEN SEAL & PANORAMIC SUMMIT (Circular Luxury Medallion)
# ==============================================================================
logo3_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
  <defs>
    <linearGradient id="l3Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6E5B2" />
      <stop offset="48%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#8A671F" />
    </linearGradient>
    <radialGradient id="l3SunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF6D6" stop-opacity="0.98" />
      <stop offset="30%" stop-color="#F3DFA2" stop-opacity="0.65" />
      <stop offset="65%" stop-color="#C5A059" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="l3SunDisc" cx="38%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#FFFBE8" />
      <stop offset="50%" stop-color="#F6E5B2" />
      <stop offset="100%" stop-color="#C5A059" />
    </radialGradient>
    <radialGradient id="l3Inner" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#1B2640" />
      <stop offset="100%" stop-color="#070A12" />
    </radialGradient>
    <clipPath id="l3CircleClip">
      <circle cx="450" cy="450" r="265" />
    </clipPath>
    <path id="l3TopArc" d="M 145,450 A 305,305 0 1,1 755,450" />
    <path id="l3BotArc" d="M 132,465 A 318,318 0 0,0 768,465" />
  </defs>

  <rect width="900" height="900" fill="#0B0F19" />

  <!-- Outer Seal Rings -->
  <circle cx="450" cy="450" r="375" fill="#0E1422" stroke="url(#l3Gold)" stroke-width="7" />
  <circle cx="450" cy="450" r="358" fill="none" stroke="#DFBF77" stroke-width="1.5" stroke-dasharray="6 8" opacity="0.7" />
  <circle cx="450" cy="450" r="275" fill="url(#l3Inner)" stroke="url(#l3Gold)" stroke-width="5" />

  <!-- Curved Top & Bottom Seal Typography -->
  <text font-family="'Cinzel', serif" font-size="52" font-weight="900" fill="#F8FAFC" letter-spacing="14" text-anchor="middle">
    <textPath href="#l3TopArc" startOffset="50%">PETRANS</textPath>
  </text>
  <text font-family="'Outfit', sans-serif" font-size="26" font-weight="800" fill="#DFBF77" letter-spacing="7" text-anchor="middle">
    <textPath href="#l3BotArc" startOffset="50%">TAXI &amp; TOUR SALZBURG</textPath>
  </text>

  <!-- Left & Right Medallion Stars -->
  <path d="M 122 436 L 126 446 L 136 450 L 126 454 L 122 464 L 118 454 L 108 450 L 118 446 Z" fill="url(#l3Gold)" />
  <path d="M 778 436 L 782 446 L 792 450 L 782 454 L 778 464 L 774 454 L 764 450 L 774 446 Z" fill="url(#l3Gold)" />

  <!-- Inner Panoramic Alpine & Valley Road Scene -->
  <g clip-path="url(#l3CircleClip)">
    <!-- Radiant Golden Sun with Shine Rays -->
    <circle cx="565" cy="268" r="105" fill="url(#l3SunGlow)" />
    <g transform="translate(565, 268)" opacity="0.55">
      <line x1="-68" y1="0" x2="68" y2="0" stroke="#FFF3C4" stroke-width="2.2" />
      <line x1="0" y1="-68" x2="0" y2="68" stroke="#FFF3C4" stroke-width="2.2" />
      <line x1="-48" y1="-48" x2="48" y2="48" stroke="#F6E5B2" stroke-width="1.8" />
      <line x1="-48" y1="48" x2="48" y2="-48" stroke="#F6E5B2" stroke-width="1.8" />
      <line x1="-62" y1="-26" x2="62" y2="26" stroke="#DFBF77" stroke-width="1.2" />
      <line x1="-26" y1="-62" x2="26" y2="62" stroke="#DFBF77" stroke-width="1.2" />
      <line x1="-62" y1="26" x2="62" y2="-26" stroke="#DFBF77" stroke-width="1.2" />
      <line x1="-26" y1="62" x2="26" y2="-62" stroke="#DFBF77" stroke-width="1.2" />
    </g>
    <circle cx="565" cy="268" r="32" fill="url(#l3SunDisc)" />

    <!-- 3-Peak Salzburg Alps -->
    <polygon points="180,480 320,305 450,480" fill="#1C2944" />
    <polygon points="320,305 450,480 340,480 320,390" fill="#C5A059" opacity="0.45" />

    <polygon points="450,480 590,320 720,480" fill="#1C2944" />
    <polygon points="590,320 720,480 610,480 590,395" fill="#C5A059" opacity="0.55" />

    <!-- Center Grand Summit -->
    <polygon points="270,490 450,245 630,490" fill="#101829" />
    <polygon points="450,245 630,490 470,490 450,360" fill="url(#l3Gold)" opacity="0.92" />
    <polygon points="450,245 415,295 438,290 450,306 462,290 485,295" fill="#F8FAFC" />

    <!-- Valley Base -->
    <path d="M 180 480 Q 450 450 720 480 L 720 730 L 180 730 Z" fill="#090D16" />

    <!-- Sweeping Valley Road Leading to the Summit -->
    <path d="M 438 468 C 430 505 340 535 345 585 C 350 635 470 675 445 730 L 580 730 C 595 660 445 620 445 575 C 445 538 462 505 464 468 Z" fill="#162032" stroke="url(#l3Gold)" stroke-width="4" />
    <path d="M 450 472 C 444 508 394 536 396 580 C 398 625 520 662 512 725" fill="none" stroke="#F6E5B2" stroke-width="4.5" stroke-dasharray="14 10" stroke-linecap="round" />


  </g>
</svg>
'''

drafts = [
    (1, "petrans_logo_draft1", logo1_svg),
    (2, "petrans_logo_draft2", logo2_svg),
    (3, "petrans_logo_draft3", logo3_svg),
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
