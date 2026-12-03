import os
import subprocess
import shutil

os.makedirs("logo", exist_ok=True)
os.makedirs("design/logo", exist_ok=True)
os.makedirs("website/public/logo", exist_ok=True)

# ==============================================================================
# DRAFT 9: SWISS MINIMALIST PLATINUM IVORY SQUARE (Light Luxury Monoline)
# ==============================================================================
logo9_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <linearGradient id="s9Gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D4AF63" />
      <stop offset="100%" stop-color="#8F6E28" />
    </linearGradient>
    <radialGradient id="s9Sun" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#F6E5B2" />
      <stop offset="55%" stop-color="#C5A059" />
      <stop offset="100%" stop-color="#FAF8F4" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Crisp Platinum Ivory Square -->
  <rect width="1000" height="1000" rx="64" fill="#FAF8F4" />
  <rect x="34" y="34" width="932" height="932" rx="44" fill="none" stroke="#0F172A" stroke-width="5" />
  <rect x="50" y="50" width="900" height="900" rx="34" fill="none" stroke="url(#s9Gold)" stroke-width="2" />

  <!-- Warm Radiant Sun Halo Upper Right -->
  <circle cx="715" cy="245" r="115" fill="url(#s9Sun)" opacity="0.55" />
  <circle cx="715" cy="245" r="42" fill="#C5A059" />

  <!-- Continuous Architectural Monoline Alpine Peaks -->
  <path d="M 120 490 L 290 265 L 405 395 L 535 190 L 700 410 L 785 305 L 895 490" fill="none" stroke="#0F172A" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />
  <!-- Secondary Gold Contour Accent Line -->
  <path d="M 165 490 L 290 325 L 405 445 L 535 250 L 700 455 L 785 360 L 855 490" fill="none" stroke="url(#s9Gold)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Clean Negative-Space Sweeping Road Carving Forward -->
  <path d="M 480 485 C 460 535 310 565 260 665 L 445 665 C 485 575 520 535 525 485 Z" fill="#0F172A" />
  <path d="M 502 492 C 486 540 390 572 352 658" fill="none" stroke="#FAF8F4" stroke-width="7" stroke-dasharray="18 14" stroke-linecap="round" />

  <!-- Bold Swiss Ink Typography -->
  <line x1="120" y1="688" x2="880" y2="688" stroke="#0F172A" stroke-width="4" />
  <text x="500" y="795" font-family="'Cinzel', serif" font-size="112" font-weight="900" fill="#0F172A" text-anchor="middle" letter-spacing="12">PETRANS</text>
  <text x="500" y="858" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#9A7B38" text-anchor="middle" letter-spacing="7">TAXI &amp; TOUR SALZBURG</text>
  <text x="500" y="912" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="800" fill="#334155" text-anchor="middle" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

# ==============================================================================
# DRAFT 10: FULL METALLIC GOLD TILE & CARVED BLACK SILHOUETTE (Bold Inverted Square)
# ==============================================================================
logo10_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <linearGradient id="s10GoldBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3DFA2" />
      <stop offset="45%" stop-color="#D4AF63" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <radialGradient id="s10SunBurst" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95" />
      <stop offset="45%" stop-color="#FFF6D6" stop-opacity="0.65" />
      <stop offset="100%" stop-color="#DFBF77" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Full-Bleed Metallic Champagne Gold Square -->
  <rect width="1000" height="1000" rx="64" fill="url(#s10GoldBg)" />
  <rect x="34" y="34" width="932" height="932" rx="44" fill="none" stroke="#0B0F19" stroke-width="8" />

  <!-- Radiant White-Gold Sun Upper Left -->
  <circle cx="260" cy="220" r="120" fill="url(#s10SunBurst)" />
  <circle cx="260" cy="220" r="46" fill="#FFFFFF" />

  <!-- Bold Carved Black Mountain Silhouette -->
  <path d="M 34 510 L 180 340 L 290 420 L 495 160 L 680 375 L 800 265 L 966 470 L 966 645 L 34 645 Z" fill="#0B0F19" />
  <!-- Crisp White Snow Cap Cutout -->
  <polygon points="495,160 432,242 472,232 495,256 518,232 558,242" fill="#FFFFFF" />

  <!-- Bold Gold Highway Cutting Upward Through the Black Mountain Base -->
  <path d="M 480 440 C 460 495 270 535 230 645 L 545 645 C 570 545 512 495 510 440 Z" fill="url(#s10GoldBg)" />
  <path d="M 495 448 C 478 500 370 542 365 638" fill="none" stroke="#0B0F19" stroke-width="7" stroke-dasharray="20 14" stroke-linecap="round" />

  <!-- Bold Black Typography on Gold -->
  <text x="500" y="772" font-family="'Cinzel', serif" font-size="116" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="12">PETRANS</text>
  <rect x="180" y="798" width="640" height="5" fill="#0B0F19" />
  <text x="500" y="856" font-family="'Outfit', sans-serif" font-size="40" font-weight="900" fill="#0B0F19" text-anchor="middle" letter-spacing="7">TAXI &amp; TOUR SALZBURG</text>
  <text x="500" y="910" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="900" fill="#1E293B" text-anchor="middle" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

# ==============================================================================
# DRAFT 11: FOLDED GOLD RIBBON "M" MOUNTAIN-TO-ROAD APP SQUARE (Modern Mobility)
# ==============================================================================
logo11_svg = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <linearGradient id="s11Bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E293B" />
      <stop offset="55%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#05080F" />
    </linearGradient>
    <linearGradient id="s11Ribbon1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF3C4" />
      <stop offset="50%" stop-color="#DFBF77" />
      <stop offset="100%" stop-color="#9A7B38" />
    </linearGradient>
    <linearGradient id="s11Ribbon2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#8A671F" />
      <stop offset="100%" stop-color="#F6E5B2" />
    </linearGradient>
    <radialGradient id="s11Sun" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFFBE8" stop-opacity="0.95" />
      <stop offset="45%" stop-color="#DFBF77" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#C5A059" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Rounded App-Icon Square -->
  <rect width="1000" height="1000" rx="140" fill="url(#s11Bg)" />
  <rect x="28" y="28" width="944" height="944" rx="116" fill="none" stroke="url(#s11Ribbon1)" stroke-width="5" opacity="0.7" />

  <!-- Glowing Sun Halo Behind Ribbon Peaks -->
  <circle cx="500" cy="235" r="150" fill="url(#s11Sun)" />
  <circle cx="500" cy="235" r="44" fill="#FFF6D6" />

  <!-- Continuous Folded Ribbon Forming Twin Peaks -> Flowing Into Twin-Lane Highway -->
  <!-- Left Peak Ascent -->
  <path d="M 155 460 L 355 185 L 425 185 L 235 460 Z" fill="url(#s11Ribbon2)" />
  <!-- Center Valley Dip & Right Peak Ascent -->
  <path d="M 355 185 L 500 365 L 645 185 L 715 185 L 500 445 L 285 185 Z" fill="url(#s11Ribbon1)" />
  <!-- Right Peak Descent Sweeping Into Highway -->
  <path d="M 645 185 L 845 460 L 765 460 L 575 185 Z" fill="url(#s11Ribbon2)" />

  <!-- Sleek Sweeping Dual-Lane Ribbon Road Below Peaks -->
  <path d="M 155 460 C 260 560 445 545 435 660 L 565 660 C 555 545 740 560 845 460 L 765 460 C 680 530 535 510 500 615 C 465 510 320 530 235 460 Z" fill="url(#s11Ribbon1)" />
  <!-- Center Road Divider -->
  <line x1="500" y1="578" x2="500" y2="652" stroke="#0B0F19" stroke-width="8" stroke-dasharray="18 14" stroke-linecap="round" />

  <!-- Large & Crisp Typography -->
  <text x="500" y="778" font-family="'Cinzel', serif" font-size="110" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="12">PETRANS</text>
  <text x="500" y="844" font-family="'Outfit', sans-serif" font-size="38" font-weight="900" fill="#DFBF77" text-anchor="middle" letter-spacing="7">TAXI &amp; TOUR SALZBURG</text>
  <text x="500" y="898" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="800" fill="#CBD5E1" text-anchor="middle" letter-spacing="5">SAFE  •  COMFORTABLE  •  RELIABLE</text>
</svg>
'''

drafts = [
    (9,  "petrans_logo_draft9",  logo9_svg),
    (10, "petrans_logo_draft10", logo10_svg),
    (11, "petrans_logo_draft11", logo11_svg),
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

    print(f"Square Logo Draft {num} ({name}) compiled and synced!")
