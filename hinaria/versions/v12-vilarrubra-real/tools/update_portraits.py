import base64
import io
import os
import re
from PIL import Image
from snap import snap

ROOT = r"G:\Games\Dowloadssssssssssssss\01_Projetos\Hinaria_RPG\Versoes_Extraidas\HINARIA_V12_VILARRUBRA_REAL"
WWW_PORTRAITS = os.path.join(ROOT, "www", "src", "player", "portraits.js")
SRC_PORTRAITS = os.path.join(ROOT, "src", "player", "portraits.js")

def to_webp_uri(png_path):
    im = Image.open(png_path).convert("RGB")
    w, h = im.size
    side = min(w, h)
    im = im.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
    im = im.resize((108, 108), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=84)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

def main():
    base_src = open(WWW_PORTRAITS, "r", encoding="utf-8").read()
    existing = re.findall(r'"(data:image/webp;base64,[^"]+)"', base_src)[:10]
    assert len(existing) == 10, f"Expected 10 existing portraits in www, got {len(existing)}"

    p_sasuke = os.path.join(ROOT, "tools", "p_sasuke.png")
    p_jotaro = os.path.join(ROOT, "tools", "p_jotaro.png")
    snap("tools/preview_anime.html?mode=p_sasuke", p_sasuke, 512, 512, 2500)
    snap("tools/preview_anime.html?mode=p_jotaro", p_jotaro, 512, 512, 2500)

    all_p = existing + [to_webp_uri(p_sasuke), to_webp_uri(p_jotaro)]
    content = (
        "// Local previews rendered from the in-game rigs.\n"
        "export const portraits = [\n"
        + ",\n".join(f'  "{x}"' for x in all_p)
        + "\n];\n"
    )
    with open(SRC_PORTRAITS, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"OK: {len(all_p)} portraits written to {SRC_PORTRAITS} (sasuke={os.path.getsize(p_sasuke)}b, jotaro={os.path.getsize(p_jotaro)}b)")

if __name__ == "__main__":
    main()
