import os
import subprocess
import shutil

os.makedirs("logo", exist_ok=True)
os.makedirs("design/logo", exist_ok=True)
os.makedirs("website/public/logo", exist_ok=True)


def build_p_vito_svg() -> str:
    bg_color = "#0B0F19"
    gold_main = "#D4AF63"
    gold_light = "#F3DFA2"
    gold_dark = "#9B7732"
    sun_color = "#F8E7B6"
    road_surface = "#141B2D"
    wordmark_color = "#FFFFFF"
    sub_color = "#D4AF63"
    border_stroke = "#C5A059"

    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <!-- Clean 1:1 Square Background -->
  <rect width="1000" height="1000" rx="56" fill="{bg_color}" />
  <rect x="28" y="28" width="944" height="944" rx="48" fill="none" stroke="{border_stroke}" stroke-width="4" />

  <!-- Sun & Rays above the right mountain saddle -->
  <g fill="{sun_color}" stroke="{sun_color}" stroke-linecap="round">
    <path d="M 556 154 A 24 24 0 0 1 604 154 Z" />
    <path d="M 508 160 Q 565 149 628 160 Q 568 165 508 160 Z" stroke="none" />
    <path d="M 538 172 Q 582 164 636 173 Q 586 177 538 172 Z" stroke="none" />
    <line x1="580" y1="118" x2="580" y2="100" stroke-width="3.5" />
    <line x1="563" y1="123" x2="553" y2="107" stroke-width="3.5" />
    <line x1="597" y1="123" x2="607" y2="107" stroke-width="3.5" />
    <line x1="549" y1="133" x2="534" y2="123" stroke-width="3.5" />
    <line x1="611" y1="133" x2="626" y2="123" stroke-width="3.5" />
    <line x1="542" y1="146" x2="526" y2="143" stroke-width="3.5" />
    <line x1="618" y1="146" x2="634" y2="143" stroke-width="3.5" />
  </g>

  <!-- Faceted Mountain Peaks above the tall "P" -->
  <!-- Left Peak -->
  <polygon points="248,292 356,168 418,292" fill="{gold_light}" />
  <polygon points="356,168 380,222 360,244 388,292 418,292" fill="{gold_dark}" />

  <!-- Center Tallest Peak -->
  <polygon points="352,292 464,116 610,292" fill="{gold_main}" />
  <polygon points="352,292 464,116 454,196 426,228 444,292" fill="{gold_light}" />
  <polygon points="464,116 610,292 490,292 475,224 496,202" fill="{gold_dark}" />

  <!-- Right Peak flowing into the tall "P" outer shoulder -->
  <polygon points="556,292 634,182 722,308 556,308" fill="{gold_main}" />
  <polygon points="556,292 634,182 624,246 602,270 608,292" fill="{gold_light}" />

  <!-- TALL, COMPLETE "P" MONOGRAM -->
  <!-- Left Vertical Stem of P (tall vertical pillar) -->
  <path d="M 358 312 L 434 312 L 434 720 L 358 720 Z" fill="{gold_main}" />

  <!-- Tall Sweeping Bowl of P (whose curve acts as the diagonal road) -->
  <path d="M 244 292
           L 556 292
           C 686 292 752 358 752 448
           C 752 542 668 606 520 634
           C 468 644 432 672 418 720
           L 322 720
           C 334 656 376 604 452 574
           C 574 532 624 494 624 440
           C 624 384 576 346 492 346
           L 272 346 Z" fill="{gold_main}" />

  <!-- Right-Shoulder Bridge from Right Mountain into Tall P Outer Curve -->
  <path d="M 690 264 C 734 316 752 374 752 448 L 694 448 C 694 374 648 316 556 292 Z" fill="{gold_main}" />

  <!-- Clean Dark Counter Hole of the P (keeps the P shape unmistakable) -->
  <path d="M 434 346
           L 496 346
           C 568 346 614 380 614 434
           C 614 488 564 522 478 544
           L 434 554 Z" fill="{bg_color}" />

  <!-- THE CURVE OF P AS A DIAGONALLY LONG WINDING ROAD -->
  <!-- Road Ribbon running along the outer curve & diagonal sweep of P -->
  <path d="M 254 304
           L 556 304
           C 666 304 726 362 726 446
           C 726 528 652 586 508 614
           C 438 628 394 662 380 720
           L 334 720
           C 348 654 396 608 476 584
           C 608 546 666 504 666 444
           C 666 378 614 330 518 330
           L 268 330 Z" fill="{road_surface}" />

  <!-- Gold Road Edge Highlights (framing the road on the P curve) -->
  <path d="M 254 304
           L 556 304
           C 666 304 726 362 726 446
           C 726 528 652 586 508 614
           C 438 628 394 662 380 720"
        fill="none" stroke="{gold_light}" stroke-width="3.5" stroke-linecap="round" />
  <path d="M 268 330
           L 518 330
           C 614 330 666 378 666 444
           C 666 504 608 546 476 584
           C 396 608 348 654 334 720"
        fill="none" stroke="{gold_light}" stroke-width="3.5" stroke-linecap="round" />

  <!-- Subtle Dashed Center Lane Markings along the upper & lower P road curve -->
  <path d="M 310 317 L 538 317 C 640 317 696 368 696 445"
        fill="none" stroke="{gold_main}" stroke-width="3" stroke-dasharray="14 12" stroke-linecap="round" opacity="0.75" />
  <path d="M 412 630 C 378 656 362 686 356 716"
        fill="none" stroke="{gold_main}" stroke-width="3" stroke-dasharray="12 10" stroke-linecap="round" opacity="0.75" />

  <!-- MERCEDES-BENZ VITO TOURER DRIVING ON THE DIAGONAL CURVE ROAD OF P -->
  <!-- Positioned right ON the sweeping diagonal road of P, tilted along the road's angle -->
  <g transform="translate(520, 560) rotate(-25) translate(-84, -36)">
    <!-- Subtle speed lines behind Vito on the road -->
    <line x1="-18" y1="50" x2="-4" y2="50" stroke="{gold_light}" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-26" y1="58" x2="-6" y2="58" stroke="{gold_light}" stroke-width="3.5" stroke-linecap="round" />
    <!-- Taxi Roof Sign -->
    <path d="M 88 4 L 106 4 L 110 11 L 84 11 Z" fill="{gold_light}" />
    <!-- Vito MPV Body (long flat roof, steep windshield, short nose, upright rear) -->
    <path d="M 6 54
             L 8 24
             C 9 14 14 11 24 11
             L 104 11
             C 114 11 122 16 136 30
             L 158 34
             C 165 36 168 41 168 48
             L 168 57
             C 168 60 164 62 158 62
             L 150 62
             A 14 14 0 0 0 122 62
             L 50 62
             A 14 14 0 0 0 22 62
             L 10 62
             C 6 62 5 59 6 54 Z" fill="{gold_light}" stroke="{bg_color}" stroke-width="2" />
    <!-- Vito Side Glass (rear quarter, sliding passenger window, front cab window) -->
    <path d="M 16 18 L 48 18 L 48 33 L 15 33 Z" fill="{road_surface}" />
    <path d="M 54 18 L 88 18 L 88 33 L 54 33 Z" fill="{road_surface}" />
    <path d="M 94 18 L 111 18 C 118 18 125 24 132 33 L 94 33 Z" fill="{road_surface}" />
    <!-- Sliding door & front door seams -->
    <line x1="51" y1="35" x2="51" y2="56" stroke="{road_surface}" stroke-width="2" />
    <line x1="91" y1="35" x2="91" y2="56" stroke="{road_surface}" stroke-width="2" />
    <!-- Wheels -->
    <circle cx="36" cy="62" r="11" fill="{gold_light}" stroke="{bg_color}" stroke-width="2" />
    <circle cx="36" cy="62" r="5" fill="{road_surface}" />
    <circle cx="136" cy="62" r="11" fill="{gold_light}" stroke="{bg_color}" stroke-width="2" />
    <circle cx="136" cy="62" r="5" fill="{road_surface}" />
  </g>

  <!-- Bold Brand Typography -->
  <text x="500" y="828" font-family="'Outfit', 'Montserrat', sans-serif" font-size="112" font-weight="900" fill="{wordmark_color}" text-anchor="middle" letter-spacing="4">PETRANS</text>
  <text x="500" y="882" font-family="'Plus Jakarta Sans', 'Outfit', sans-serif" font-size="34" font-weight="700" fill="{sub_color}" text-anchor="middle" letter-spacing="4.5">TAXI &amp; TOURS SALZBURG</text>
</svg>
'''


name = "petrans_logo_draft13"
svg_path = f"logo/{name}.svg"
vc_path = f"logo/{name}.vectorcraft"
pdf_path = f"logo/{name}.pdf"
png_path = f"logo/{name}.png"

with open(svg_path, "w") as f:
    f.write(build_p_vito_svg())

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

print(f"Logo Draft 13 ({name}) compiled and synced!")
