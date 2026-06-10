# 🌐 Substation Layout Generator - Web UI

A modern, browser-based frontend for the Substation Layout Generator project. Design your substation equipment layout visually and generate AutoCAD DXF files.

## Features

✨ **Modern Web Interface**
- Beautiful, responsive design that works on desktop and tablet
- Form-based input for all equipment specifications
- Real-time form validation and persistence

🎨 **Live Preview**
- 2D canvas preview of your substation layout
- Visual representation of equipment placement
- Automatic scaling to fit canvas
- Grid background for reference

📥 **DXF Download**
- Generate and download AutoCAD DXF files directly from the browser
- Timestamped filenames to avoid conflicts
- One-click download without leaving the browser

⚙️ **Smart Form**
- Collapsible sections that expand based on selections
- Default values for common configurations
- Form data auto-saved to browser (localStorage)
- Responsive grid layout for input fields

## Requirements

- Python 3.7+
- Flask 2.0+
- ezdxf 1.1.0+
- Other dependencies from main project

## Installation

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Run the Web Application

```bash
python web_app.py
```

The application will start on `http://127.0.0.1:5000`

### 3. Open in Browser

Navigate to:
```
http://localhost:5000
```

## Usage

### Step 1: Configure Power Supply
- Select your supply voltage (11 kV, 22 kV, or 33 kV)

### Step 2: Add Equipment (Optional)
- Check the boxes for equipment present in your substation:
  - **RMU Panel**: Ring Main Unit with configurations
  - **HT Panel**: High Tension distribution panel
  - **Transformers**: Power transformers with specifications
  - **DG Sets**: Diesel Generators with ancillary equipment
  - **Control Panels**: APFC, RTCC, Auxiliary, Substation panels
  - **NGR Units**: Neutral Grounding Resistors

### Step 3: Enter Dimensions
- For each equipment, enter dimensions in millimeters (Length × Width)
- Height for transformers can be specified separately
- Default values are pre-filled

### Step 4: Preview Layout
- Click **"Preview Layout"** button
- The system calculates optimal placement and displays 2D preview
- Room size and equipment count are shown

### Step 5: Download DXF
- Once preview is successful, click **"Download DXF"** 
- AutoCAD DXF file is generated and downloaded
- File is saved to `output/` directory with timestamp

## Project Structure

```
substation_layout/
├── web_app.py                 # Flask web application
├── templates/
│   └── index.html            # HTML template with form
├── static/
│   ├── style.css             # CSS styling
│   └── app.js                # JavaScript for interactions
├── layout_engine.py          # Layout calculation engine
├── cad_generator.py          # DXF file generation
├── inputs.py                 # Input collection logic
├── ht_panel.py               # HT panel configurations
└── output/                   # Generated DXF files
```

## API Endpoints

### POST `/api/generate`
Generate layout preview
- **Input**: Form data with all equipment specs
- **Output**: JSON with room dimensions and equipment positions
- **Usage**: Called by preview button

### POST `/api/download-dxf`
Generate and download DXF file
- **Input**: Form data with all equipment specs
- **Output**: Binary DXF file for download
- **Usage**: Called by download button

## Supported Equipment

1. **RMU Panel** - Ring Main Unit
   - Configurations: 1/2 Incomer + 1/2 Outgoing
   - Auto-sized based on configuration

2. **HT Panel** - High Tension
   - Configurations: 1 Incomer + 2/3/4/5/6 Outgoings
   - Auto-sized based on configuration

3. **Transformers**
   - Customizable rating (kVA) and dimensions
   - Multiple transformers supported
   - Height specification included

4. **DG Sets** (Diesel Generators)
   - Indoor/Outdoor location selection
   - Optional: Day Tank, Sync Panel, NGR

5. **Control Panels**
   - Main LT Panel
   - APFC Panel
   - RTCC Panel
   - Auxiliary Power Panel
   - Substation Panel

6. **Grounding Resistors**
   - Transformer NGR
   - DG Set NGR

## Tips & Best Practices

### 📋 Form Persistence
- Your form data is automatically saved to browser storage
- Same settings will be loaded on next visit
- Clear browser data to reset form

### 📐 Dimension Guidelines
- All dimensions must be in **millimeters (mm)**
- Realistic values help with accurate layout
- Equipment auto-positions to optimize space

### 🎯 Layout Optimization
- System automatically arranges equipment optimally
- Room size adjusts based on total equipment area
- Ancillary rooms are created as needed

### 💾 Output Management
- DXF files saved to `output/` directory
- Each file has timestamp to prevent overwrites
- Generated files can be opened in AutoCAD or any DXF viewer

## Troubleshooting

### Application won't start
```bash
# Check if Flask is installed
pip install Flask>=2.0.0

# Run with verbose output
python web_app.py --debug
```

### Port already in use
The app uses port 5000 by default. To use a different port:
```bash
# Edit web_app.py:
# Change: app.run(debug=True, host='127.0.0.1', port=5000)
# To:     app.run(debug=True, host='127.0.0.1', port=5001)
```

### DXF download fails
- Check if `output/` directory exists and is writable
- Ensure sufficient disk space
- Check browser console (F12) for error details

### Preview not generating
- Fill in required fields (at least one equipment type)
- Check browser console for error messages
- Try refreshing the page

## Browser Compatibility

- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge
- Any modern browser with HTML5 Canvas support

## Development

### Run in Development Mode
```bash
python web_app.py
# Debug mode is enabled by default
```

### View Generated Files
```bash
# On Windows
cd output
dir

# On Linux/Mac
cd output
ls -lh
```

## Future Enhancements

- [ ] 3D preview of layout
- [ ] Equipment templates library
- [ ] Layout optimization algorithms
- [ ] Simulation of load flows
- [ ] PDF report generation
- [ ] Multi-user project collaboration
- [ ] Export to other CAD formats

## License

Same as main project

## Support

For issues or questions about the web UI:
1. Check the main project README
2. Review browser console for errors (F12)
3. Ensure all dependencies are installed
4. Clear browser cache and try again

---

**Happy Layout Designing!** ⚡
