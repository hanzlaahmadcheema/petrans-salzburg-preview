import os
import subprocess
import shutil

os.makedirs("logo", exist_ok=True)
os.makedirs("design/logo", exist_ok=True)
os.makedirs("website/public/logo", exist_ok=True)


def build_p_taxi_svg(
    bg_color: str,
    primary_teal: str,
    light_facet: str,
    dark_facet: str,
    sun_color: str,
    road_cutout: str,
    taxi_color: str,
    wordmark_color: str,
    sub_color: str,
    border_stroke: str | None = None,
) -> str:
    border_el = (
        f'<rect x="28" y="28" width="944" height="944" rx="48" fill="none" stroke="{border_stroke}" stroke-width="4" />'
        if border_stroke
        else ""
    )

    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <!-- Clean 1:1 Square Background -->
  <rect width="1000" height="1000" rx="56" fill="{bg_color}" />
  {border_el}

  <!-- Sun & Rays above the right mountain saddle -->
  <g fill="{sun_color}" stroke="{sun_color}" stroke-linecap="round">
    <!-- Sun half-disc -->
    <path d="M 556 218 A 26 26 0 0 1 608 218 Z" />
    <!-- Soft horizon cloud swooshes -->
    <path d="M 505 224 Q 565 212 632 224 Q 570 229 505 224 Z" stroke="none" />
    <path d="M 538 237 Q 585 228 642 238 Q 588 242 538 237 Z" stroke="none" />
    <!-- Radiating sun rays -->
    <line x1="582" y1="180" x2="582" y2="162" stroke-width="3.5" />
    <line x1="564" y1="185" x2="554" y2="169" stroke-width="3.5" />
    <line x1="600" y1="185" x2="610" y2="169" stroke-width="3.5" />
    <line x1="550" y1="196" x2="534" y2="186" stroke-width="3.5" />
    <line x1="614" y1="196" x2="630" y2="186" stroke-width="3.5" />
    <line x1="543" y1="210" x2="526" y2="207" stroke-width="3.5" />
    <line x1="621" y1="210" x2="638" y2="207" stroke-width="3.5" />
  </g>

  <!-- Faceted Mountain Peaks -->
  <!-- Left Peak -->
  <polygon points="212,388 338,242 406,388" fill="{light_facet}" />
  <polygon points="338,242 365,305 344,330 375,388 406,388" fill="{dark_facet}" />
  <polygon points="338,242 325,318 302,334 328,388 212,388" fill="{light_facet}" />

  <!-- Center Tallest Peak -->
  <polygon points="332,388 456,184 622,388" fill="{primary_teal}" />
  <polygon points="332,388 456,184 446,275 415,312 435,388" fill="{light_facet}" />
  <polygon points="456,184 622,388 485,388 468,308 492,282" fill="{dark_facet}" />

  <!-- Right Peak flowing seamlessly into outer P curve -->
  <polygon points="562,388 648,256 768,408 562,408" fill="{primary_teal}" />
  <polygon points="562,388 648,256 636,332 612,360 618,388" fill="{light_facet}" />

  <!-- Sweeping "P" Outer Loop, Top Bar & Lower Stem (unified clean silhouette) -->
  <path d="M 192 408
           L 575 408
           C 720 408 796 456 796 524
           C 796 594 714 636 565 636
           L 488 636
           C 462 636 450 648 450 676
           L 378 676
           C 378 644 390 618 424 606
           C 572 598 692 568 692 516
           C 692 464 646 428 548 428
           L 220 428 Z" fill="{primary_teal}" />

  <!-- Smooth Right-Shoulder Bridge connecting Right Mountain into Outer P Arc -->
  <path d="M 730 364 C 776 410 796 454 796 516 L 740 516 C 740 456 692 414 608 408 L 575 408 Z" fill="{primary_teal}" />

  <!-- Left Vertical Stem of P (between upper bar and lower road curve) -->
  <path d="M 378 424 L 450 424 L 450 538 C 424 544 398 554 378 566 Z" fill="{primary_teal}" />

  <!-- Clean Negative-Space Winding S-Curve Highway -->
  <path d="M 185 388
           L 562 388
           C 672 388 732 430 732 486
           C 732 540 660 568 545 574
           C 425 580 352 604 322 648
           C 306 672 300 688 300 704
           L 378 704
           C 376 668 394 632 436 610
           C 482 586 550 582 612 572
           C 684 560 706 530 706 492
           C 706 446 654 408 556 408
           L 198 408 Z" fill="{road_cutout}" />

  <!-- Re-affirm lower-left tip of P stem cleanly in front of road tail -->
  <path d="M 378 676 C 378 638 402 614 452 606 L 452 676 Z" fill="{primary_teal}" />

  <!-- Mercedes-Benz Vito Tourer MPV Silhouette facing right on the road -->
  <g transform="translate(466, 480)">
    <!-- Subtle speed lines behind Vito -->
    <line x1="-18" y1="52" x2="-4" y2="52" stroke="{taxi_color}" stroke-width="3.5" stroke-linecap="round" />
    <line x1="-26" y1="60" x2="-6" y2="60" stroke="{taxi_color}" stroke-width="3.5" stroke-linecap="round" />
    <!-- Taxi Roof Sign -->
    <path d="M 90 4 L 108 4 L 112 11 L 86 11 Z" fill="{taxi_color}" />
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
             C 6 62 5 59 6 54 Z" fill="{taxi_color}" />
    <!-- Vito Side Glass (rear quarter, sliding passenger window, front cab window) -->
    <path d="M 16 18 L 48 18 L 48 33 L 15 33 Z" fill="{road_cutout}" />
    <path d="M 54 18 L 88 18 L 88 33 L 54 33 Z" fill="{road_cutout}" />
    <path d="M 94 18 L 111 18 C 118 18 125 24 132 33 L 94 33 Z" fill="{road_cutout}" />
    <!-- Sliding door & front door seams -->
    <line x1="51" y1="35" x2="51" y2="56" stroke="{road_cutout}" stroke-width="2" />
    <line x1="91" y1="35" x2="91" y2="56" stroke="{road_cutout}" stroke-width="2" />
    <!-- Wheels -->
    <circle cx="36" cy="62" r="11" fill="{taxi_color}" />
    <circle cx="36" cy="62" r="5" fill="{road_cutout}" />
    <circle cx="136" cy="62" r="11" fill="{taxi_color}" />
    <circle cx="136" cy="62" r="5" fill="{road_cutout}" />
  </g>

  <!-- Bold Brand Typography -->
  <text x="500" y="792" font-family="'Outfit', 'Montserrat', sans-serif" font-size="112" font-weight="900" fill="{wordmark_color}" text-anchor="middle" letter-spacing="4">PETRANS</text>
  <text x="500" y="844" font-family="'Plus Jakarta Sans', 'Outfit', sans-serif" font-size="34" font-weight="700" fill="{sub_color}" text-anchor="middle" letter-spacing="4.5">TAXI &amp; TOURS SALZBURG</text>
</svg>
'''


drafts = [
    (
        13,
        "petrans_logo_draft13",
        build_p_taxi_svg(
            bg_color="#0B0F19",
            primary_teal="#D4AF63",
            light_facet="#F3DFA2",
            dark_facet="#9B7732",
            sun_color="#F8E7B6",
            road_cutout="#0B0F19",
            taxi_color="#F3DFA2",
            wordmark_color="#FFFFFF",
            sub_color="#D4AF63",
            border_stroke="#C5A059",
        ),
    ),
]

for num, name, svg_src in drafts:
    svg_path = f"logo/{name}.svg"
    vc_path = f"logo/{name}.vectorcraft"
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
