# The baseline wordmark on a unit grid. y grows down; the cap line is y=0, the baseline y=210.
# Every edge sits on a whole unit; arcs are centred on whole units. One shape per letter.
import json, sys
d = sys.argv[1] if len(sys.argv) > 1 else "."
S = 40                     # stroke
CAP, XH, BASE = 0, 60, 210 # cap line, x-height line, baseline (x-height 150, cap height 210)
R = (BASE - XH) // 2       # o and a: one circle, radius 75 (no overshoot: rounds sit on the lines)
CY = XH + R                # 135
DOT_R, DOT_CY = 25, 15     # dot top at -10; the t's top cuts its centre

def rect(x0, y0, x1, y1): return f"M{x0},{y0} H{x1} V{y1} H{x0} Z"
def disc(cx, cy, r): return f"M{cx-r},{cy} A{r},{r} 0 1,1 {cx+r},{cy} A{r},{r} 0 1,1 {cx-r},{cy} Z"
def hole(cx, cy, r): return f"M{cx-r},{cy} A{r},{r} 0 1,0 {cx+r},{cy} A{r},{r} 0 1,0 {cx-r},{cy} Z"
def ring(cx, cy, ro, ri): return disc(cx, cy, ro) + " " + hole(cx, cy, ri)
def arch(x0, w):
    ro = w // 2; ri = ro - S; cx = x0 + ro; cy = XH + ro; x1 = x0 + w
    return (f"M{x0},{BASE} V{cy} A{ro},{ro} 0 0,1 {x1},{cy} V{BASE} H{x1-S} V{cy} "
            f"A{ri},{ri} 0 0,0 {x0+S},{cy} V{BASE} Z")

L, BOX = {}, {}
# P: stem 0-40, bowl 140 tall (radius 70) ending at x=150
L["P"] = (rect(0, CAP, S, BASE) + f" M{S},0 H80 A70,70 0 0,1 80,140 H{S} Z"
          f" M{S},{S} V100 H80 A30,30 0 0,0 80,{S} Z"); BOX["P"] = (0, 0, 150, 210)
# o: overlaps the P's bowl by 20 (half a stroke)
L["o"] = ring(205, CY, R, R - S); BOX["o"] = (130, 60, 280, 210)
# m: two arches 140 wide sharing the middle leg, 10 after the o
L["m"] = arch(290, 140) + " " + arch(390, 140); BOX["m"] = (290, 60, 530, 210)
# i and its dot, 10 after the m
L["i"] = rect(540, XH, 580, BASE); BOX["i"] = (540, 60, 580, 210)
L["dot"] = disc(560, DOT_CY, DOT_R); BOX["dot"] = (535, -10, 585, 40)
# t: top at the dot's centre, crossbar on the x-height line overlapping the i by 10,
# foot of radius 50 meeting the k's stem
L["t"] = (rect(600, DOT_CY, 640, 160) + " " + rect(570, XH, 670, XH + S) + " " +
          f"M600,160 A50,50 0 0,0 650,{BASE} H670 V170 H650 A10,10 0 0,1 640,160 Z")
BOX["t"] = (570, 15, 670, 210)
# k: top on the cap line with the P, arm on the x-height line, leg to the baseline
L["k"] = (rect(670, CAP, 710, BASE) + " " + rect(670, XH, 800, XH + S) + " " +
          f"M710,{XH+S} L805,{BASE} L750,{BASE} L710,164 Z"); BOX["k"] = (670, 0, 805, 210)
# a: the o's circle, tangent to its stem; the counter's right edge is the stem's left edge
L["a"] = ring(855, CY, R, R - S) + " " + rect(890, XH, 930, BASE); BOX["a"] = (780, 60, 930, 210)

json.dump({"letters": L, "boxes": BOX, "metrics": {"stroke": S, "cap": CAP, "xheight": XH,
           "base": BASE, "dotTop": DOT_CY - DOT_R, "dotCentre": DOT_CY}}, open(f"{d}/grid.json", "w"), indent=1)
paths = "".join(f'<path id="{k}" d="{v}"/>' for k, v in L.items())
open(f"{d}/pomitka-grid.svg", "w").write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -10 930 220" width="930" height="220">{paths}</svg>')
print("ok")
