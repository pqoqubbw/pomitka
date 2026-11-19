# Rebuilds the baseline "Pomitka" from geometric primitives, one shape per letter, in the traced
# image's 4x pixel space. Overlaps come from placement. Writes letters.json and pomitka-geo.svg.
import json, math, sys
d = sys.argv[1] if len(sys.argv) > 1 else "."
S = 170            # stroke
CAP, XH, BASE = 268, 523, 1166
OV = 8             # overshoot of rounds
R = (BASE + OV - (XH - OV)) / 2      # o and a outer radius: 329.5
CY = XH - OV + R                     # their centre line: 844.5
r = R - S

def ring(cx, cy, ro, ri):
    # outer clockwise, inner counterclockwise, so nonzero keeps the counter open
    return (f"M{cx-ro},{cy} a{ro},{ro} 0 1,1 {2*ro},0 a{ro},{ro} 0 1,1 {-2*ro},0 Z "
            f"M{cx-ri},{cy} a{ri},{ri} 0 1,0 {2*ri},0 a{ri},{ri} 0 1,0 {-2*ri},0 Z")
def rect(x0, y0, x1, y1):
    return f"M{x0},{y0} H{x1} V{y1} H{x0} Z"
def circle(cx, cy, rr):
    return f"M{cx-rr},{cy} a{rr},{rr} 0 1,1 {2*rr},0 a{rr},{rr} 0 1,1 {-2*rr},0 Z"
def arch(x0, x1, cy):
    # an n-shape: half ring on top, legs down to the baseline
    ro = (x1 - x0) / 2; ri = ro - S; cx = x0 + ro
    return (f"M{x0},{BASE} V{cy} A{ro},{ro} 0 0,1 {x1},{cy} V{BASE} H{x1-S} V{cy} "
            f"A{ri},{ri} 0 0,0 {x0+S},{cy} V{BASE} Z")

L = {}
# P: stem plus a half-round bowl whose outer right edge sits at 775
pb_top, pb_bot = CAP, 849
pr = (pb_bot - pb_top) / 2; pcy = pb_top + pr; pcx = 775 - pr; pri = pr - S
L["P"] = (rect(122, CAP, 122 + S, BASE) + " " +
          f"M{122+S},{pb_top} H{pcx} A{pr},{pr} 0 0,1 {pcx},{pb_bot} H{122+S} Z "
          f"M{122+S},{pb_top+S} V{pb_bot-S} H{pcx} A{pri},{pri} 0 0,0 {pcx},{pb_top+S} Z")
# o: a true circle, same centre line as the a
L["o"] = ring(1024.5, CY, R, r)
# m: two arches sharing the middle leg
mcy = XH - OV + 289.5
L["m"] = arch(1367, 1946, mcy) + " " + arch(1780.5, 2360, mcy)
# i and its dot
L["i"] = rect(2404, XH, 2404 + S, BASE)
L["dot"] = circle(2489, 340, 113)
# t: stem, a crossbar that overlaps the i when placed, a quarter-round foot (radius 201) ending in a bar
L["t"] = (rect(2673, 339, 2840, 965) + " " + rect(2521, XH, 2992, XH + 160) + " " +
          "M2673,965 A201,201 0 0,0 2874,1166 H2983 V1008 H2874 A34,43 0 0,1 2840,965 Z")
# k: stem, arm out to the a, leg down to the right
L["k"] = (rect(3000, CAP, 3000 + S, BASE) + " " + rect(3000, XH, 3539, XH + 160) + " " +
          f"M3000,{XH+160} L3166,{XH+160} L3571,{BASE} L3363,{BASE} L3000,733 Z")
# a: the o's circle, tangent to its stem on the right
acx = 4117 - R
L["a"] = ring(acx, CY, R, r) + " " + rect(4117 - S, XH, 4117, BASE)

json.dump(L, open(f"{d}/letters.json", "w"), indent=1)
paths = "".join(f'<path id="{k}" d="{v}"/>' for k, v in L.items())
open(f"{d}/pomitka-geo.svg", "w").write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="122 227 3996 948">{paths}</svg>')
print("R", R, "CY", CY, "a centre", acx)

# Each letter alone, for Paper: its own box in the wordmark's 1x space (the 4x trace / 4).
BOX = {"P": (122, 268, 775, 1166), "o": (695, 515, 1354, 1174), "m": (1367, 515, 2360, 1166),
       "i": (2404, 523, 2574, 1166), "dot": (2376, 227, 2602, 453), "t": (2521, 339, 2992, 1166),
       "k": (3000, 268, 3571, 1166), "a": (3458, 515, 4117, 1174)}
X0, Y0 = 122, 227
def letters_html(fill="#111113", scale=0.25):
    parts = []
    for k in ["P", "o", "m", "i", "dot", "t", "k", "a"]:
        x0, y0, x1, y1 = BOX[k]
        w, h = (x1 - x0) * scale, (y1 - y0) * scale
        parts.append(f'<svg layer-name="{k}" xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1-x0} {y1-y0}" '
                     f'width="{w:.2f}" height="{h:.2f}" style="position:absolute; left:{(x0-X0)*scale:.2f}px; '
                     f'top:{(y0-Y0)*scale:.2f}px;"><path fill="{fill}" d="{L[k]}"/></svg>')
    W, H = (4117 - X0) * scale, (1174 - Y0) * scale
    return f'<div layer-name="wordmark" style="position:relative; width:{W:.2f}px; height:{H:.2f}px; flex-shrink:0;">' + "".join(parts) + "</div>"
open(f"{d}/letters-paper.html", "w").write(letters_html())
print("paper html chars", len(letters_html()))
