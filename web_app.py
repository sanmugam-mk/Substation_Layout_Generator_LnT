#!/usr/bin/env python3
"""
Flask web UI for Substation Layout Generator
"""
import os
import json
from datetime import datetime
from flask import Flask, render_template, request, jsonify, send_file
from io import BytesIO
import sys

# Add project to path
sys.path.insert(0, os.path.dirname(__file__))

from layout_engine import calculate_layout
from cad_generator import generate_dxf
from ht_panel import get_ht_panel_size, get_rmu_panel_size

app = Flask(__name__)
app.config['JSON_SORT_KEYS'] = False

# Ensure output directory exists
os.makedirs('output', exist_ok=True)


def build_data_dict(form_data):
    """Convert form data to internal data dictionary"""
    data = {}
    
    # Power supply voltage
    data["supply_kv"] = int(form_data.get("supply_kv", 11))
    
    # RMU Panel
    if form_data.get("rmu_present") == "true":
        rmu_cfg = form_data.get("rmu_config", "1incomer+2outgoing")
        rmu_l, rmu_w = get_rmu_panel_size(rmu_cfg)
        data["rmu_panel"] = {
            "length": rmu_l,
            "width": rmu_w,
            "config": rmu_cfg
        }
    
    # HT Panel
    if form_data.get("ht_present") == "true":
        ht_cfg = form_data.get("ht_config", "1incomer+2outgoings")
        ht_l, ht_w = get_ht_panel_size(ht_cfg)
        data["ht_panel"] = {
            "length": ht_l,
            "width": ht_w,
            "config": ht_cfg
        }
    
    # Transformers
    n_tx = int(form_data.get("n_transformers", 0))
    if n_tx > 0:
        data["transformers"] = {
            "count": n_tx,
            "length": int(form_data.get("tx_length", 2000)),
            "width": int(form_data.get("tx_width", 1500)),
            "height": int(form_data.get("tx_height", 1800)),
            "kva": int(form_data.get("tx_kva", 1000)),
        }
    
    # DG Sets
    n_dg = int(form_data.get("n_dg_sets", 0))
    if n_dg > 0:
        data["dg_sets"] = {
            "count": n_dg,
            "length": int(form_data.get("dg_length", 3500)),
            "width": int(form_data.get("dg_width", 1500)),
            "location": form_data.get("dg_location", "indoor"),
        }
        
        # DG Day Tank
        if form_data.get("dg_day_tank_present") == "true":
            data["dg_day_tank"] = {
                "length": int(form_data.get("dt_length", 1200)),
                "width": int(form_data.get("dt_width", 800)),
            }
        
        # DG Sync Panel
        if form_data.get("dg_sync_present") == "true":
            data["dg_sync_panel"] = {
                "length": int(form_data.get("dgs_length", 1800)),
                "width": int(form_data.get("dgs_width", 1000)),
            }
    
    # Main LT Panel
    if form_data.get("lt_panel_present") == "true":
        data["main_lt_panel"] = {
            "length": int(form_data.get("lt_length", 2000)),
            "width": int(form_data.get("lt_width", 1000)),
        }
    
    # APFC Panel
    if form_data.get("apfc_present") == "true":
        data["apfc_panel"] = {
            "length": int(form_data.get("apfc_length", 1500)),
            "width": int(form_data.get("apfc_width", 1000)),
        }
    
    # Transformer NGR
    if form_data.get("tx_ngr_present") == "true":
        data["transformer_ngr"] = {
            "length": int(form_data.get("tx_ngr_length", 1000)),
            "width": int(form_data.get("tx_ngr_width", 800)),
        }
    
    # DG NGR
    if n_dg > 0 and form_data.get("dg_ngr_present") == "true":
        data["dg_ngr"] = {
            "length": int(form_data.get("dg_ngr_length", 1000)),
            "width": int(form_data.get("dg_ngr_width", 800)),
        }
    
    # RTCC Panel
    if form_data.get("rtcc_present") == "true":
        data["rtcc_panel"] = {
            "length": int(form_data.get("rtcc_length", 1200)),
            "width": int(form_data.get("rtcc_width", 900)),
        }
    
    # Auxiliary Panel
    if form_data.get("aux_present") == "true":
        data["aux_panel"] = {
            "length": int(form_data.get("aux_length", 1500)),
            "width": int(form_data.get("aux_width", 1000)),
        }
    
    # Substation Panel
    if form_data.get("sub_present") == "true":
        data["substation_panel"] = {
            "length": int(form_data.get("sub_length", 2000)),
            "width": int(form_data.get("sub_width", 1500)),
        }
    
    return data


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/generate', methods=['POST'])
def generate_layout():
    """Generate layout and return preview data"""
    try:
        data = build_data_dict(request.form)
        
        # Calculate layout
        placed, room_w, room_h, ancillary_rooms = calculate_layout(data)
        
        # Build preview data
        preview_data = {
            "room_width": room_w,
            "room_height": room_h,
            "equipment": [
                {
                    "label": eq.label.replace('\n', ' | '),
                    "x": eq.x,
                    "y": eq.y,
                    "length": eq.length,
                    "width": eq.width,
                }
                for eq in placed
            ],
            "ancillary_rooms": [
                {
                    "label": ar.get("label", "Room"),
                    "x": ar.get("x", 0),
                    "y": ar.get("y", 0),
                    "length": ar.get("length", 1000),
                    "width": ar.get("width", 1000),
                }
                for ar in (ancillary_rooms or [])
            ]
        }
        
        # Store data for download
        request.session_data = {
            'data': data,
            'placed': placed,
            'room_w': room_w,
            'room_h': room_h,
            'ancillary_rooms': ancillary_rooms
        }
        
        return jsonify(preview_data)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/api/download-dxf', methods=['POST'])
def download_dxf():
    """Generate and download DXF file"""
    try:
        data = build_data_dict(request.form)
        
        # Calculate layout
        placed, room_w, room_h, ancillary_rooms = calculate_layout(data)
        
        # Generate DXF to BytesIO
        output = BytesIO()
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # We'll save to file first, then read and send
        filename = f"substation_layout_{timestamp}.dxf"
        filepath = os.path.join("output", filename)
        
        generate_dxf(
            placed,
            room_w,
            room_h,
            data,
            ancillary_rooms=ancillary_rooms,
            output_path=filepath
        )
        
        # Send file
        return send_file(
            filepath,
            as_attachment=True,
            download_name=filename,
            mimetype='application/octet-stream'
        )
    
    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
