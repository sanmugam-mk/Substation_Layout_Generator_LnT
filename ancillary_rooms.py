# ─────────────────────────────────────────────────────────────
#  ANCILLARY ROOMS — hardcoded from reference project drawing
#  Original sizes (mm) — NO scaling, expand room_w if needed
# ─────────────────────────────────────────────────────────────
ANCILLARY_GAP = 1500   # gap between DG right edge and rooms

ROOM_DEFS = [
    {"name": "UPS &\nBATTERY\nROOM",        "length": 3500, "width": 4000, "col": "A"},
    {"name": "SCADA\nROOM",                  "length": 3500, "width": 4000, "col": "A"},
    {"name": "TOILET",                       "length": 3500, "width": 1600, "col": "A"},
    {"name": "MAINTENANCE &\nCONTROL\nROOM", "length": 3500, "width": 4400, "col": "A"},
    {"name": "RMU PANEL\nROOM",              "length": 4100, "width": 4150, "col": "B"},
]


def place_ancillary_rooms(placed_equipment, room_w, room_h):
    from rules import ROOM_MARGIN

    dg_eqs = [e for e in placed_equipment if e.name == "dg_set"]
    tx_eqs = [e for e in placed_equipment if e.name == "transformer"]

    if not dg_eqs or not tx_eqs:
        return [], room_w

    dg_x_max = max(e.x2 for e in dg_eqs)
    dg_y_max = max(e.y2 for e in dg_eqs)
    tx_y_max = max(e.y2 for e in tx_eqs)
    tx_y_min = min(e.y  for e in tx_eqs)

    gap_x = dg_x_max + ANCILLARY_GAP

    rooms = []

    # --------------------------------------------------
    # THREE COLUMN ANCILLARY LAYOUT
    # ALL COLUMNS START FROM TOP WALL
    # --------------------------------------------------

    ups    = next(r for r in ROOM_DEFS if "UPS" in r["name"])
    scada  = next(r for r in ROOM_DEFS if "SCADA" in r["name"])
    toilet = next(r for r in ROOM_DEFS if r["name"] == "TOILET")
    maint  = next(r for r in ROOM_DEFS if "MAINTENANCE" in r["name"])
    rmu    = next(r for r in ROOM_DEFS if "RMU" in r["name"])

    COLUMN_GAP = 500

    # --------------------------------------------------
    # COLUMN A : TOILET
    # --------------------------------------------------

    col_a_x = gap_x

    TOILET_OFFSET = 2500   # adjust 2000-3500 as needed
    rooms.append({
        "name": toilet["name"],
        "x": col_a_x - TOILET_OFFSET,
        "y": room_h - toilet["width"],
        "length": toilet["length"],
        "width": toilet["width"]
    })
    # --------------------------------------------------
    # COLUMN B : MAINTENANCE + SCADA
    # --------------------------------------------------

    col_b_x = col_a_x + toilet["length"] + COLUMN_GAP

    maint_y = room_h - maint["width"]

    rooms.append({
        "name": maint["name"],
        "x": col_b_x,
        "y": maint_y,
        "length": maint["length"],
        "width": maint["width"]
    })

    rooms.append({
        "name": scada["name"],
        "x": col_b_x,
        "y": maint_y - scada["width"],
        "length": scada["length"],
        "width": scada["width"]
    })

    # --------------------------------------------------
    # COLUMN C : RMU + UPS
    # --------------------------------------------------

    col_c_x = col_b_x + maint["length"] + COLUMN_GAP

    rmu_y = room_h - rmu["width"]

    rooms.append({
        "name": rmu["name"],
        "x": col_c_x,
        "y": rmu_y,
        "length": rmu["length"],
        "width": rmu["width"]
    })

    rooms.append({
        "name": ups["name"],
        "x": col_c_x,
        "y": rmu_y - ups["width"],
        "length": ups["length"],
        "width": ups["width"]
    })
    # ── Perforated Rolling Shutter — below each TX ────────────
    SHUTTER_GAP = 200
    shutter_y   = tx_y_min - SHUTTER_GAP - 500   # below TX bottom

    tx_sorted = sorted(tx_eqs, key=lambda e: e.x)
    for tx in tx_sorted:
        rooms.append({
            "name":    "PERFORATED\nROLLING SHUTTER",
            "x":       tx.x,
            "y":       shutter_y,
            "length":  tx.length,
            "width":   500,
            "shutter": True,
        })

    # ── Expand room_w if needed ───────────────────────────────
    max_x = max(r["x"] + r["length"] for r in rooms if not r.get("shutter"))
    new_room_w = max_x + ROOM_MARGIN
    new_room_w = ((new_room_w + 499) // 500) * 500
    room_w = new_room_w

    # Final pass — re-anchor rooms

    final_rmu_x = room_w - rmu["length"]

    final_col_b_x = final_rmu_x - 3550
    final_col_a_x = final_col_b_x - 3550

    for r in rooms:

        if r.get("shutter"):
            continue

        if "RMU" in r["name"]:
            r["x"] = final_rmu_x

        elif "UPS" in r["name"]:
            r["x"] = final_rmu_x
            r["length"] = rmu["length"]

        elif r["name"] == "TOILET":
            r["x"] = final_col_a_x

        else:   # Maintenance + Scada
            r["x"] = final_col_b_x

    return rooms, room_w
