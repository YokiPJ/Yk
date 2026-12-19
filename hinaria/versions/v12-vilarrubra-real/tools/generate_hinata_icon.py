import os
import subprocess
import tempfile
from PIL import Image, ImageDraw

ROOT = r"G:\Games\Dowloadssssssssssssss\01_Projetos\Hinaria_RPG\Versoes_Extraidas\HINARIA_V12_VILARRUBRA_REAL"
RES_DIR = os.path.join(ROOT, "android", "app", "src", "main", "res")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
MASTER_SVG = os.path.join(ROOT, "tools", "hinata_icon.svg")
MASTER_PNG = os.path.join(ROOT, "tools", "hinata_icon_1024.png")

SVG_CONTENT = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="172 135 680 680" width="1024" height="1024">
  <defs>
    <!-- Pure monochrome dark manga backdrop -->
    <radialGradient id="bgGrad" cx="50%" cy="46%" r="62%">
      <stop offset="0%" stop-color="#222228"/>
      <stop offset="52%" stop-color="#101014"/>
      <stop offset="100%" stop-color="#070709"/>
    </radialGradient>

    <!-- Soft luminous aura behind Hinata's silhouette -->
    <radialGradient id="auraGrad" cx="50%" cy="48%" r="44%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="55%" stop-color="#d8d8e0" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>

    <!-- Manga halftone screentone pattern -->
    <pattern id="halftone" width="10" height="10" patternUnits="userSpaceOnUse">
      <circle cx="5" cy="5" r="1.65" fill="#18181d" fill-opacity="0.26"/>
    </pattern>
    <pattern id="halftoneLight" width="8" height="8" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="1.15" fill="#18181d" fill-opacity="0.16"/>
    </pattern>

    <!-- Crisp monochrome hair gradient -->
    <linearGradient id="hairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#17171c"/>
      <stop offset="40%" stop-color="#0c0c10"/>
      <stop offset="100%" stop-color="#1b1b22"/>
    </linearGradient>

    <!-- Porcelain paper-white skin gradient -->
    <linearGradient id="skinGrad" x1="0%" y1="15%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="76%" stop-color="#f5f5f7"/>
      <stop offset="100%" stop-color="#dcdce2"/>
    </linearGradient>

    <!-- Iconic pale Byakugan iris gradient -->
    <radialGradient id="byakuganL" cx="48%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="52%" stop-color="#ececf2"/>
      <stop offset="82%" stop-color="#c4c4d0"/>
      <stop offset="100%" stop-color="#7c7c8a"/>
    </radialGradient>

    <!-- Metallic Konoha headband plate -->
    <linearGradient id="plateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f2f2f6"/>
      <stop offset="48%" stop-color="#bcbcc6"/>
      <stop offset="100%" stop-color="#7b7b86"/>
    </linearGradient>

    <clipPath id="faceClip">
      <path d="M 306,408 C 304,515 322,606 376,668 C 416,714 468,742 512,744 C 556,742 608,714 648,668 C 702,606 720,515 718,408 C 716,274 630,206 512,206 C 394,206 308,274 306,408 Z"/>
    </clipPath>
  </defs>

  <!-- 1. Background & Subtle Manga Ink Lines -->
  <rect width="1024" height="1024" fill="url(#bgGrad)"/>
  <circle cx="512" cy="492" r="420" fill="url(#auraGrad)"/>

  <!-- Subtle radial manga focus strokes -->
  <g stroke="#ffffff" stroke-opacity="0.06" stroke-linecap="round">
    <line x1="512" y1="490" x2="110" y2="90" stroke-width="5"/>
    <line x1="512" y1="490" x2="914" y2="90" stroke-width="5"/>
    <line x1="512" y1="490" x2="40" y2="380" stroke-width="4"/>
    <line x1="512" y1="490" x2="984" y2="380" stroke-width="4"/>
    <line x1="512" y1="490" x2="70" y2="760" stroke-width="4"/>
    <line x1="512" y1="490" x2="954" y2="760" stroke-width="4"/>
    <line x1="512" y1="490" x2="310" y2="30" stroke-width="3"/>
    <line x1="512" y1="490" x2="714" y2="30" stroke-width="3"/>
  </g>

  <!-- Crisp thin white moon-eclipse ring framing Hinata -->
  <circle cx="512" cy="500" r="418" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="3"/>
  <circle cx="512" cy="500" r="402" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1.5" stroke-dasharray="10 14"/>

  <!-- 2. Flowing Back Hair Mass (with crisp white rim edge for dark-mode pop) -->
  <path d="M 512,118
           C 320,118 206,238 192,418
           C 178,595 194,768 238,935
           L 786,935
           C 830,768 846,595 832,418
           C 818,238 704,118 512,118 Z"
        fill="url(#hairGrad)" stroke="#f0f0f5" stroke-width="7" stroke-linejoin="round"/>

  <!-- Inner hair flow lines on back mass -->
  <g stroke="#2c2c36" stroke-width="4" fill="none" stroke-linecap="round">
    <path d="M 250,390 C 234,540 242,700 264,860"/>
    <path d="M 284,420 C 272,560 278,700 296,845"/>
    <path d="M 774,390 C 790,540 782,700 760,860"/>
    <path d="M 740,420 C 752,560 746,700 728,845"/>
  </g>

  <!-- 3. High-Collar Ninja Jacket Shoulders & Neck -->
  <path d="M 218,950 C 248,835 322,786 416,772 L 608,772 C 702,786 776,835 806,950 Z"
        fill="#16161c" stroke="#f0f0f5" stroke-width="6" stroke-linejoin="round"/>
  <!-- High collar flaps (Shippuden Hinata jacket) -->
  <path d="M 332,950 L 354,774 C 414,806 462,824 512,826 C 562,824 610,806 670,774 L 692,950 Z"
        fill="#ececf2" stroke="#0c0c10" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 354,774 L 382,950 M 670,774 L 642,950 M 512,826 L 512,950"
        stroke="#0c0c10" stroke-width="5" stroke-linecap="round"/>
  <!-- Screentone shading on jacket collar -->
  <path d="M 354,774 C 414,806 462,824 512,826 C 562,824 610,806 670,774 L 656,885 L 368,885 Z"
        fill="url(#halftone)"/>

  <!-- Slender Neck -->
  <path d="M 442,692 L 442,818 C 468,842 556,842 582,818 L 582,692 Z"
        fill="url(#skinGrad)" stroke="#0d0d11" stroke-width="6"/>
  <!-- Crisp V-shaped chin shadow on neck -->
  <path d="M 444,704 C 470,752 492,768 512,772 C 532,768 554,752 580,704 L 580,736 C 554,778 532,794 512,796 C 492,794 470,778 444,736 Z"
        fill="#0e0e13" fill-opacity="0.22"/>
  <path d="M 444,704 C 470,752 492,768 512,772 C 532,768 554,752 580,704 Z"
        fill="url(#halftone)"/>

  <!-- Classic Konoha Forehead Protector worn around Hinata's neck -->
  <path d="M 412,784 Q 512,828 612,784 L 620,842 Q 512,884 404,842 Z"
        fill="#131318" stroke="#f0f0f5" stroke-width="4.5" stroke-linejoin="round"/>
  <!-- Metallic Konoha plate -->
  <rect x="444" y="794" width="136" height="58" rx="10" fill="url(#plateGrad)" stroke="#0b0b0f" stroke-width="5"/>
  <!-- Plate rivets -->
  <circle cx="458" cy="809" r="3.5" fill="#22222a"/>
  <circle cx="458" cy="837" r="3.5" fill="#22222a"/>
  <circle cx="566" cy="809" r="3.5" fill="#22222a"/>
  <circle cx="566" cy="837" r="3.5" fill="#22222a"/>
  <!-- Minimalist Konoha leaf spiral emblem -->
  <g fill="none" stroke="#14141a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 526,826 C 526,814 514,808 504,812 C 494,816 492,829 500,836 C 508,843 522,840 526,831"/>
    <path d="M 516,824 C 516,818 509,816 504,820 C 501,824 504,831 510,831 C 514,831 516,828 516,824"/>
    <path d="M 494,829 L 478,835 L 490,819"/>
    <path d="M 522,812 L 542,808"/>
  </g>

  <!-- 4. Ears (partially visible under side locks) -->
  <path d="M 308,492 C 282,494 274,524 282,562 C 288,588 304,598 318,592 Z"
        fill="#f0f0f4" stroke="#0c0c10" stroke-width="6"/>
  <path d="M 716,492 C 742,494 750,524 742,562 C 736,588 720,598 706,592 Z"
        fill="#f0f0f4" stroke="#0c0c10" stroke-width="6"/>

  <!-- 5. Anime Face Base -->
  <path d="M 306,408
           C 304,515 322,606 376,668
           C 416,714 468,742 512,744
           C 556,742 608,714 648,668
           C 702,606 720,515 718,408
           C 716,274 630,206 512,206
           C 394,206 308,274 306,408 Z"
        fill="url(#skinGrad)" stroke="#0c0c10" stroke-width="7.5" stroke-linejoin="round"/>

  <!-- Soft manga screentone shading along forehead (under bangs) & cheek rims -->
  <g clip-path="url(#faceClip)">
    <path d="M 290,340 L 734,340 L 734,462 Q 512,482 290,462 Z" fill="url(#halftoneLight)"/>
    <path d="M 296,420 C 314,540 342,640 415,720 L 300,740 Z" fill="url(#halftoneLight)"/>
    <path d="M 728,420 C 710,540 682,640 609,720 L 724,740 Z" fill="url(#halftoneLight)"/>
  </g>

  <!-- 6. ICONIC BYAKUGAN EYES (Left & Right) -->
  <!-- LEFT EYE -->
  <g id="eyeLeft">
    <!-- Subtle upper eyelid crease -->
    <path d="M 358,476 Q 412,452 464,474" fill="none" stroke="#18181f" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Eye white / sclera -->
    <path d="M 352,516 Q 408,466 470,502 Q 466,568 412,572 Q 362,570 352,516 Z" fill="#ffffff"/>
    <!-- Pale Byakugan Iris (pupil-less, ethereal pearl-white with delicate inner ring) -->
    <ellipse cx="416" cy="522" rx="43" ry="45" fill="url(#byakuganL)" stroke="#23232c" stroke-width="4.2"/>
    <ellipse cx="416" cy="522" rx="28" ry="30" fill="none" stroke="#8f8f9e" stroke-width="1.8" stroke-opacity="0.72"/>
    <!-- Delicate radial Byakugan shine accents -->
    <ellipse cx="416" cy="522" rx="14" ry="15" fill="#ffffff" fill-opacity="0.65"/>
    <!-- Top shadow across iris under lashes -->
    <path d="M 354,514 Q 412,470 468,504 L 468,480 L 354,480 Z" fill="#181820" fill-opacity="0.16"/>
    <!-- Crisp anime white catchlights -->
    <ellipse cx="395" cy="505" rx="11" ry="13" transform="rotate(-14 395 505)" fill="#ffffff"/>
    <circle cx="436" cy="544" r="6.5" fill="#ffffff"/>
    <circle cx="388" cy="536" r="3.5" fill="#ffffff" fill-opacity="0.9"/>
    <!-- Thick graceful manga upper eyelashes -->
    <path d="M 340,518 C 362,472 424,458 474,496 L 469,508 C 424,482 372,488 352,522 Z" fill="#09090d"/>
    <!-- Outer lash flicks -->
    <path d="M 346,512 L 328,494 L 352,502 Z" fill="#09090d"/>
    <path d="M 356,497 L 340,480 L 364,490 Z" fill="#09090d"/>
    <!-- Delicate lower lash line -->
    <path d="M 366,564 Q 414,578 456,560" fill="none" stroke="#14141a" stroke-width="4" stroke-linecap="round"/>
  </g>

  <!-- RIGHT EYE (mirrored symmetrically) -->
  <g id="eyeRight">
    <path d="M 666,476 Q 612,452 560,474" fill="none" stroke="#18181f" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 672,516 Q 616,466 554,502 Q 558,568 612,572 Q 662,570 672,516 Z" fill="#ffffff"/>
    <ellipse cx="608" cy="522" rx="43" ry="45" fill="url(#byakuganL)" stroke="#23232c" stroke-width="4.2"/>
    <ellipse cx="608" cy="522" rx="28" ry="30" fill="none" stroke="#8f8f9e" stroke-width="1.8" stroke-opacity="0.72"/>
    <ellipse cx="608" cy="522" rx="14" ry="15" fill="#ffffff" fill-opacity="0.65"/>
    <path d="M 670,514 Q 612,470 556,504 L 556,480 L 670,480 Z" fill="#181820" fill-opacity="0.16"/>
    <ellipse cx="589" cy="505" rx="11" ry="13" transform="rotate(-14 589 505)" fill="#ffffff"/>
    <circle cx="628" cy="544" r="6.5" fill="#ffffff"/>
    <circle cx="582" cy="536" r="3.5" fill="#ffffff" fill-opacity="0.9"/>
    <path d="M 684,518 C 662,472 600,458 550,496 L 555,508 C 600,482 652,488 672,522 Z" fill="#09090d"/>
    <path d="M 678,512 L 696,494 L 672,502 Z" fill="#09090d"/>
    <path d="M 668,497 L 684,480 L 660,490 Z" fill="#09090d"/>
    <path d="M 658,564 Q 610,578 568,560" fill="none" stroke="#14141a" stroke-width="4" stroke-linecap="round"/>
  </g>

  <!-- 7. Delicate Cheek Blush Hatching, Nose & Gentle Smile -->
  <g stroke="#2a2a34" stroke-opacity="0.34" stroke-width="3" stroke-linecap="round">
    <line x1="354" y1="594" x2="366" y2="578"/>
    <line x1="370" y1="598" x2="382" y2="582"/>
    <line x1="386" y1="598" x2="398" y2="582"/>
    <line x1="670" y1="594" x2="658" y2="578"/>
    <line x1="654" y1="598" x2="642" y2="582"/>
    <line x1="638" y1="598" x2="626" y2="582"/>
  </g>

  <!-- Minimalist manga nose -->
  <path d="M 510,566 L 504,592 L 515,595" fill="none" stroke="#16161d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Serene gentle Hinata smile + subtle lower-lip shadow -->
  <path d="M 476,650 Q 512,670 548,650" fill="none" stroke="#14141b" stroke-width="5.2" stroke-linecap="round"/>
  <path d="M 498,672 Q 512,677 526,672" fill="none" stroke="#14141b" stroke-opacity="0.35" stroke-width="3.2" stroke-linecap="round"/>

  <!-- 8. HINATA'S SIGNATURE HIME-CUT BANGS & FRAMING SIDE LOCKS -->
  <!-- Left & Right Cheek-Framing Hime Side Locks -->
  <path d="M 316,320 C 266,408 262,556 296,688 C 316,756 356,812 404,846 C 378,778 360,692 348,600 C 338,520 344,424 358,354 Z"
        fill="url(#hairGrad)" stroke="#09090d" stroke-width="6.5" stroke-linejoin="round"/>
  <path d="M 708,320 C 758,408 762,556 728,688 C 708,756 668,812 620,846 C 646,778 664,692 676,600 C 686,520 680,424 666,354 Z"
        fill="url(#hairGrad)" stroke="#09090d" stroke-width="6.5" stroke-linejoin="round"/>

  <!-- Straight Blunt Hime-Cut Bangs with delicate manga parting notches -->
  <path d="M 276,412
           C 278,248 372,152 512,152
           C 652,152 746,248 748,412
           L 702,456
           L 682,456
           L 668,402
           L 652,458
           L 592,462
           L 578,406
           L 562,464
           L 522,464
           L 512,412
           L 500,464
           L 462,464
           L 446,406
           L 432,462
           L 372,458
           L 356,402
           L 342,456
           L 322,456 Z"
        fill="url(#hairGrad)" stroke="#08080b" stroke-width="6.5" stroke-linejoin="round"/>

  <!-- Eyebrows subtly visible over bangs (classic anime manga technique!) -->
  <path d="M 366,442 Q 416,422 464,436" fill="none" stroke="#f2f2f6" stroke-width="3.2" stroke-opacity="0.72" stroke-linecap="round"/>
  <path d="M 658,442 Q 608,422 560,436" fill="none" stroke="#f2f2f6" stroke-width="3.2" stroke-opacity="0.72" stroke-linecap="round"/>

  <!-- Glossy White Manga Hair Highlight Crown Band (classic jagged anime sheen!) -->
  <path d="M 318,334
           C 356,286 426,262 512,262
           C 598,262 668,286 706,334
           L 690,348
           L 654,316 L 634,334 L 598,302 L 574,324 L 538,296 L 512,318 L 486,296 L 450,324 L 426,302 L 390,334 L 370,316 L 334,348 Z"
        fill="#ffffff" fill-opacity="0.88"/>

  <!-- Secondary crisp white hair reflection streaks on side locks -->
  <path d="M 294,452 C 288,510 294,568 308,612 C 304,562 302,508 308,456 Z" fill="#ffffff" fill-opacity="0.72"/>
  <path d="M 730,452 C 736,510 730,568 716,612 C 720,562 722,508 716,456 Z" fill="#ffffff" fill-opacity="0.72"/>

  <!-- Top crown center part highlight & fine ink strands -->
  <path d="M 512,158 C 460,210 426,282 406,368" fill="none" stroke="#2d2d38" stroke-width="4" stroke-linecap="round"/>
  <path d="M 512,158 C 564,210 598,282 618,368" fill="none" stroke="#2d2d38" stroke-width="4" stroke-linecap="round"/>
  <path d="M 512,158 L 512,248" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
</svg>
"""


def render_svg_to_png(svg_path, png_path):
    html_path = svg_path + ".html"
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(
            '<!doctype html><html><body style="margin:0;padding:0;background:#070709;overflow:hidden;">'
            + SVG_CONTENT
            + "</body></html>"
        )
    prof = tempfile.mkdtemp(prefix="hinata_icon_")
    try:
        subprocess.run(
            [
                CHROME,
                "--headless=new",
                "--disable-gpu",
                f"--user-data-dir={prof}",
                "--window-size=1024,1024",
                "--force-device-scale-factor=1",
                "--hide-scrollbars",
                f"--screenshot={png_path}",
                "file:///" + html_path.replace("\\", "/"),
            ],
            check=True,
            timeout=25,
        )
    finally:
        if os.path.exists(html_path):
            os.remove(html_path)
        try:
            import shutil
            shutil.rmtree(prof, ignore_errors=True)
        except Exception:
            pass


def make_round(img, size):
    sq = img.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(sq, (0, 0), mask)
    return out


def make_adaptive_fg(img, size):
    # Adaptive icon safe zone is central 66% (with 108dp canvas, 72dp visible).
    # Place Hinata portrait at 74% scale centered so full face + bangs shine cleanly inside every Android mask!
    canvas = Image.new("RGBA", (size, size), (7, 7, 9, 255))
    inner = int(round(size * 0.78))
    resized = img.resize((inner, inner), Image.Resampling.LANCZOS).convert("RGBA")
    off = (size - inner) // 2
    canvas.paste(resized, (off, off), resized)
    return canvas


def main():
    with open(MASTER_SVG, "w", encoding="utf-8") as f:
        f.write(SVG_CONTENT)

    render_svg_to_png(MASTER_SVG, MASTER_PNG)
    master = Image.open(MASTER_PNG).convert("RGBA")
    if master.size != (1024, 1024):
        master = master.crop((0, 0, min(master.width, 1024), min(master.height, 1024)))
        master = master.resize((1024, 1024), Image.Resampling.LANCZOS)
        master.save(MASTER_PNG)

    densities = [
        ("mipmap-mdpi", 48, 108),
        ("mipmap-hdpi", 72, 162),
        ("mipmap-xhdpi", 96, 216),
        ("mipmap-xxhdpi", 144, 324),
        ("mipmap-xxxhdpi", 192, 432),
    ]

    for folder, std_sz, fg_sz in densities:
        d = os.path.join(RES_DIR, folder)
        os.makedirs(d, exist_ok=True)
        master.resize((std_sz, std_sz), Image.Resampling.LANCZOS).save(os.path.join(d, "ic_launcher.png"))
        make_round(master, std_sz).save(os.path.join(d, "ic_launcher_round.png"))
        make_adaptive_fg(master, fg_sz).save(os.path.join(d, "ic_launcher_foreground.png"))

    # Update adaptive icon background to deep monochrome black (#070709)
    bg_xml = os.path.join(RES_DIR, "values", "ic_launcher_background.xml")
    with open(bg_xml, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#070709</color>\n</resources>\n')

    # Also update drawable/splash.png? Keep splash clean or leave as-is, focus on crisp app icon!
    print(f"OK: Hinata B&W manga icon generated ({MASTER_PNG}) and written to all 5 Android mipmap densities (15 PNGs).")


if __name__ == "__main__":
    main()
