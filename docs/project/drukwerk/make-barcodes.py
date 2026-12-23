"""Makes barcodes.html, the printable product cards for the scan demo: python3 docs/project/drukwerk/make-barcodes.py"""
import json
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parents[2] / "src"
L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"]
R = ["".join("10"[int(bit)] for bit in code) for code in L]
G = [code[::-1] for code in R]
PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"]


def bars(ean):
    left = "".join((L if side == "L" else G)[int(d)] for side, d in zip(PARITY[int(ean[0])], ean[1:7]))
    return "101" + left + "01010" + "".join(R[int(d)] for d in ean[7:]) + "101"


def svg(ean):
    quiet = 11  # white space the reader needs on both sides
    lines = "".join(f'<path d="M{quiet + i} 0h1v60h-1z"/>' for i, bit in enumerate(bars(ean)) if bit == "1")
    return f'<svg viewBox="0 0 117 60" shape-rendering="crispEdges" preserveAspectRatio="none">{lines}</svg>'


products = json.loads((SRC / "data/mockdata.json").read_text())["products"]
cards = "".join(
    f'<article><img src="../../../src/assets/images/products/{p["id"]}.jpg" alt=""><h2>{escape(p["name"])}</h2>'
    f'{svg(p["barcode"])}<p>{p["barcode"]}</p></article>' for p in products)
(HERE / "barcodes.html").write_text(f"""<!DOCTYPE html>
<html lang="nl"><meta charset="utf-8"><title>Barcodes voor de scandemo</title>
<style>
@page {{ size: A4; margin: 10mm; }}
body {{ margin: 0; display: grid; grid-template-columns: 1fr 1fr; font-family: Arial, sans-serif; }}
article {{ box-sizing: border-box; height: 69mm; padding: 5mm; border: 0.2mm dashed #999; text-align: center; break-inside: avoid; }}
img {{ height: 22mm; }}
h2 {{ margin: 1mm 0 2mm; font-size: 11pt; }}
svg {{ width: 62mm; height: 24mm; }}
p {{ margin: 0; font-size: 11pt; letter-spacing: 0.15em; }}
</style>
{cards}
</html>
""")
