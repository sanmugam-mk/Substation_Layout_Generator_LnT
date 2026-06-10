// ============================================
// Professional Substation Layout Generator
// Enhanced JavaScript with Validation & UX
// ============================================

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', function() {
    setupCheckboxHandlers();
    setupNumberInputHandlers();
    restoreFormData();
    setupEventListeners();
});

// ===== Event Listeners Setup =====
function setupEventListeners() {
    document.getElementById('previewBtn').addEventListener('click', generatePreview);
    document.getElementById('downloadBtn').addEventListener('click', downloadDXF);
    document.getElementById('layoutForm').addEventListener('change', saveFormData);
}

// ===== Checkbox & Collapsible Group Handlers =====
function setupCheckboxHandlers() {
    const checkboxes = {
        'rmu_present': 'rmuOptions',
        'ht_present': 'htOptions',
        'n_transformers': 'txOptions',
        'n_dg_sets': 'dgOptions',
        'dg_day_tank_present': 'dgDayTankOptions',
        'dg_sync_present': 'dgSyncOptions',
        'dg_ngr_present': 'dgNgrOptions',
        'lt_panel_present': 'ltOptions',
        'apfc_present': 'apfcOptions',
        'tx_ngr_present': 'txNgrOptions',
        'rtcc_present': 'rtccOptions',
        'aux_present': 'auxOptions',
        'sub_present': 'subOptions',
    };

    for (const [checkboxId, groupId] of Object.entries(checkboxes)) {
        const element = document.getElementById(checkboxId);
        if (element) {
            const group = document.getElementById(groupId);
            if (group) {
                element.addEventListener('change', function() {
                    const shouldShow = element.type === 'number' 
                        ? parseInt(this.value) > 0 
                        : this.checked;
                    
                    group.style.display = shouldShow ? 'block' : 'none';
                });

                // Initialize visibility
                if (element.type === 'number') {
                    group.style.display = parseInt(element.value) > 0 ? 'block' : 'none';
                } else {
                    group.style.display = element.checked ? 'block' : 'none';
                }
            }
        }
    }
}

function setupNumberInputHandlers() {
    const numberInputs = ['n_transformers', 'n_dg_sets'];
    numberInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('change', setupCheckboxHandlers);
        }
    });
}

// ===== Form Validation =====
function validateForm() {
    const errors = [];
    const form = document.getElementById('layoutForm');
    
    // Check if at least one equipment is selected
    const equipmentChecks = [
        'rmu_present', 'ht_present', 'lt_panel_present', 'apfc_present',
        'tx_ngr_present', 'rtcc_present', 'aux_present', 'sub_present'
    ];
    
    const numTransformers = parseInt(form.elements['n_transformers'].value) || 0;
    const numDGSets = parseInt(form.elements['n_dg_sets'].value) || 0;
    
    const hasEquipment = equipmentChecks.some(id => 
        document.getElementById(id).checked
    ) || numTransformers > 0 || numDGSets > 0;
    
    if (!hasEquipment) {
        errors.push('Select at least one equipment type');
    }
    
    return errors;
}

// ===== Generate Preview =====
async function generatePreview() {
    const form = document.getElementById('layoutForm');
    const formData = new FormData(form);
    const loading = document.getElementById('loading');
    const error = document.getElementById('error');

    // Validate form
    const errors = validateForm();
    if (errors.length > 0) {
        error.innerHTML = '⚠️ ' + errors.join('<br>');
        error.style.display = 'block';
        error.classList.remove('success');
        return;
    }

    loading.style.display = 'block';
    error.style.display = 'none';

    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to generate layout');
        }

        const data = await response.json();

        // Draw preview with enhanced canvas
        drawLayout(data);

        // Update info with rich formatting
        const roomInfo = document.getElementById('roomInfo');
        const equipmentCount = data.equipment.length;
        const roomSizeM2 = Math.round((data.room_width * data.room_height) / 1000000);
        
        roomInfo.innerHTML = `
            <strong>✓ Layout Generated Successfully</strong><br>
            <span style="font-size: 0.9em; line-height: 1.8;">
                📏 Room: ${data.room_width} × ${data.room_height} mm (${roomSizeM2} m²)<br>
                📦 Equipment: ${equipmentCount} items placed<br>
                ⚡ Status: Ready for download
            </span>
        `;

        // Enable download button with animation
        const downloadBtn = document.getElementById('downloadBtn');
        downloadBtn.disabled = false;
        downloadBtn.style.animation = 'slideInUp 0.4s ease-out';

        error.style.display = 'none';

    } catch (err) {
        console.error('Error:', err);
        error.innerHTML = '❌ <strong>Error:</strong> ' + err.message;
        error.classList.remove('success');
        error.style.display = 'block';
        document.getElementById('downloadBtn').disabled = true;
    } finally {
        loading.style.display = 'none';
    }
}

// ===== Enhanced Canvas Drawing =====
function drawLayout(data) {
    const canvas = document.getElementById('layoutCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const roomWidth = data.room_width;
    const roomHeight = data.room_height;

    // Calculate scaling
    const padding = 30;
    const canvasWidth = canvas.width - 2 * padding;
    const canvasHeight = canvas.height - 2 * padding;

    const scaleX = canvasWidth / roomWidth;
    const scaleY = canvasHeight / roomHeight;
    const scale = Math.min(scaleX, scaleY);

    // Clear canvas with gradient background
    const bgGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGradient.addColorStop(0, '#ffffff');
    bgGradient.addColorStop(1, '#f9fafb');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    drawGrid(ctx, canvas.width, canvas.height, scale);

    const offsetX = padding;
    const offsetY = padding;
    const drawRoomWidth = roomWidth * scale;
    const drawRoomHeight = roomHeight * scale;

    // Draw room boundary with shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 3;
    ctx.strokeRect(offsetX, offsetY, drawRoomWidth, drawRoomHeight);
    
    ctx.shadowColor = 'transparent';

    // Draw equipment
    drawEquipment(ctx, data.equipment, offsetX, offsetY, scale);

    // Draw ancillary rooms
    if (data.ancillary_rooms && data.ancillary_rooms.length > 0) {
        drawAncillaryRooms(ctx, data.ancillary_rooms, offsetX, offsetY, scale);
    }

    // Draw scale indicator
    drawScaleIndicator(ctx, canvas, scale, padding);
}

function drawGrid(ctx, width, height, scale) {
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 0.5;
    const gridSpacing = 100 * scale;
    
    for (let i = 0; i < width; i += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
    }
    for (let i = 0; i < height; i += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
    }
}

function drawEquipment(ctx, equipment, offsetX, offsetY, scale) {
    equipment.forEach((eq, index) => {
        const x = offsetX + eq.x * scale;
        const y = offsetY + eq.y * scale;
        const width = eq.length * scale;
        const height = eq.width * scale;

        // Equipment gradient
        const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
        gradient.addColorStop(0, '#10b981');
        gradient.addColorStop(1, '#059669');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);
        
        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        // Equipment label
        drawLabel(ctx, eq.label, x, y, width, height, scale, '#ffffff', 'bold');
    });
}

function drawAncillaryRooms(ctx, rooms, offsetX, offsetY, scale) {
    rooms.forEach(room => {
        const x = offsetX + room.x * scale;
        const y = offsetY + room.y * scale;
        const width = room.length * scale;
        const height = room.width * scale;

        // Room gradient
        const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
        gradient.addColorStop(0, '#3b82f6');
        gradient.addColorStop(1, '#1e40af');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);
        
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        // Room label
        drawLabel(ctx, room.label, x, y, width, height, scale, '#ffffff', 'normal');
    });
}

function drawLabel(ctx, text, x, y, width, height, scale, color, weight) {
    const fontSize = Math.max(9, Math.min(13, scale * 50));
    ctx.font = `${weight} ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = text.split(' | ');
    const lineHeight = fontSize + 3;
    const startY = y + height / 2 - (lines.length - 1) * lineHeight / 2;

    lines.forEach((line, lineIndex) => {
        const textY = startY + lineIndex * lineHeight;
        if (textY >= y && textY <= y + height) {
            ctx.fillText(line.substring(0, 20), x + width / 2, textY);
        }
    });
}

function drawScaleIndicator(ctx, canvas, scale, padding) {
    ctx.fillStyle = '#4b5563';
    ctx.font = '12px -apple-system, BlinkMacSystemFont, \'Segoe UI\', \'Roboto\', sans-serif';
    ctx.textAlign = 'left';
    
    const scaleRatio = Math.round(1 / scale);
    const scaleText = `Scale 1:${scaleRatio} • All dimensions in mm`;
    ctx.fillText(scaleText, padding + 10, canvas.height - padding + 15);
}

// ===== Download DXF =====
async function downloadDXF() {
    const form = document.getElementById('layoutForm');
    const formData = new FormData(form);
    const loading = document.getElementById('loading');
    const error = document.getElementById('error');

    loading.style.display = 'block';
    error.style.display = 'none';

    try {
        const response = await fetch('/api/download-dxf', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to download DXF');
        }

        const disposition = response.headers.get('content-disposition');
        let filename = 'substation_layout.dxf';
        if (disposition && disposition.includes('filename=')) {
            filename = disposition.split('filename=')[1].replace(/"/g, '');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        error.innerHTML = '✅ <strong>Success!</strong> DXF file downloaded: ' + filename;
        error.classList.add('success');
        error.style.display = 'block';

    } catch (err) {
        console.error('Error:', err);
        error.innerHTML = '❌ <strong>Download Error:</strong> ' + err.message;
        error.classList.remove('success');
        error.style.display = 'block';
    } finally {
        loading.style.display = 'none';
    }
}

// ===== Form Persistence =====
function saveFormData() {
    const form = document.getElementById('layoutForm');
    const formData = new FormData(form);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    
    localStorage.setItem('substationFormData', JSON.stringify(data));
}

function restoreFormData() {
    const savedData = localStorage.getItem('substationFormData');
    if (!savedData) return;

    try {
        const data = JSON.parse(savedData);
        const form = document.getElementById('layoutForm');
        
        Object.keys(data).forEach(key => {
            const element = form.elements[key];
            if (element) {
                if (element.type === 'checkbox') {
                    element.checked = data[key] === 'on' || data[key] === true;
                } else {
                    element.value = data[key];
                }
            }
        });
        
        setupCheckboxHandlers();
    } catch (e) {
        console.log('Could not restore form data');
    }
}
