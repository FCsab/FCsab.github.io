// ===== Paint (mspaint) — a small tribute to the classic XP accessory =====
// Loaded before main/script.js; openWindow/closeWindow are only called at run time.

(() => {
    'use strict';

    const ID = 'mspaint';
    const W = 640;
    const H = 400;
    const UNDO_CAP = 20;

    // Classic XP-style palette: 2 rows x 14 colors
    const PALETTE = [
        '#000000', '#808080', '#800000', '#ff0000', '#ff8000', '#ffff00', '#008000',
        '#008080', '#0000ff', '#000080', '#800080', '#ff00ff', '#ffffff', '#c0c0c0',
        '#804000', '#808000', '#00ff00', '#00ffff', '#004080', '#0080ff', '#8000ff',
        '#ff0080', '#ff8080', '#ffff80', '#80ff80', '#80ffff', '#c080ff', '#ff80ff'
    ];

    const SIZES = [1, 3, 5, 8];

    // Original inline SVG glyphs (16x16)
    const TOOLS = [
        {
            id: 'pencil', name: 'Pencil', hint: 'Pencil: drag to draw freehand lines.',
            svg: '<path d="M2.5 13.5l.8-3L10 3.8l2.2 2.2-6.7 6.7z" fill="#f2b51b" stroke="#4a3a10" stroke-width=".8"/>' +
                '<path d="M10 3.8l2.2 2.2 1.3-1.3a1.55 1.55 0 0 0-2.2-2.2z" fill="#d9534f" stroke="#4a1010" stroke-width=".8"/>' +
                '<path d="M2.5 13.5l.8-3 2.2 2.2z" fill="#333"/>'
        },
        {
            id: 'brush', name: 'Brush', hint: 'Brush: drag to paint with a thick round brush.',
            svg: '<path d="M13.5 1.5l1 1-6 6-1-1z" fill="#c98b3c" stroke="#6b4214" stroke-width=".7"/>' +
                '<path d="M7.5 7.5l1 1L7 10 6 9z" fill="#b8b8b8" stroke="#555" stroke-width=".7"/>' +
                '<path d="M6 9c-2 .5-3 2-3.5 4.5C5 13 6.5 12 7 10z" fill="#2b7be5" stroke="#123c7a" stroke-width=".7"/>'
        },
        {
            id: 'eraser', name: 'Eraser', hint: 'Eraser: drag to erase to the background color.',
            svg: '<g stroke="#555" stroke-width=".8"><path d="M2 9l6-5 6 3-6 5z" fill="#f8a8c0"/>' +
                '<path d="M2 9v3l6 3v-3z" fill="#e87ba0"/><path d="M8 12l6-5v3l-6 5z" fill="#d05a80"/></g>'
        },
        {
            id: 'fill', name: 'Fill With Color', hint: 'Fill: click an area to flood it with the current color.',
            svg: '<path d="M3 6.5l5-4.5 6 6-5 4.5z" fill="#9aa7b8" stroke="#3d4a5c" stroke-width=".8"/>' +
                '<path d="M8 2L9.5.5" stroke="#3d4a5c" stroke-width=".9"/>' +
                '<path d="M3.6 6.6l4.4-4 5.3 5.3z" fill="#2b7be5"/>' +
                '<path d="M13.6 9.6c.9 1.4 1.4 2.2 1.4 2.9a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.5 1.4-2.9z" fill="#2b7be5"/>'
        },
        {
            id: 'line', name: 'Line', hint: 'Line: drag from one point to another.',
            svg: '<path d="M3 13L13 3" stroke="#000" stroke-width="1.6"/>' +
                '<circle cx="3" cy="13" r="1.5" fill="#316ac5"/><circle cx="13" cy="3" r="1.5" fill="#316ac5"/>'
        },
        {
            id: 'rect', name: 'Rectangle', hint: 'Rectangle: drag to draw a rectangle outline.',
            svg: '<rect x="2.5" y="4" width="11" height="8.5" fill="none" stroke="#000" stroke-width="1.5"/>'
        },
        {
            id: 'ellipse', name: 'Ellipse', hint: 'Ellipse: drag to draw an ellipse outline.',
            svg: '<ellipse cx="8" cy="8" rx="5.8" ry="4.3" fill="none" stroke="#000" stroke-width="1.5"/>'
        },
        {
            id: 'picker', name: 'Pick Color', hint: 'Pick Color: click the picture to grab a color.',
            svg: '<path d="M10 2.5l3.5 3.5-1.5 1.5-3.5-3.5z" fill="#888" stroke="#333" stroke-width=".7"/>' +
                '<path d="M8.5 4L3 9.5l-.8 3.3 3.3-.8L11 6.5z" fill="#dfe6ee" stroke="#333" stroke-width=".7"/>' +
                '<path d="M2.2 12.8l.6-2.3 1.7 1.7z" fill="#2b7be5"/>'
        }
    ];

    let session = null;   // live app state, null while closed

    function open() {
        if (session) {
            openWindow({ id: ID });   // existing id: just focus it
            return;
        }

        // -----------------------------------------------------------
        // State
        // -----------------------------------------------------------
        let tool = 'pencil';
        let size = 1;
        let fg = '#000000';
        let bg = '#ffffff';
        let stroke = null;            // active pointer gesture
        const undoStack = [];         // ImageData snapshots, newest last
        let closed = false;
        let entry = null;

        // -----------------------------------------------------------
        // DOM
        // -----------------------------------------------------------
        const root = document.createElement('div');
        root.className = 'pt-app';

        const menu = XP.menuBar([
            {
                label: 'File', items: [
                    { label: 'New', action: () => newImage() },
                    { label: 'Open Image...', action: () => openImage() },
                    { label: 'Save as PNG', action: () => savePng() },
                    { sep: true },
                    { label: 'Exit', action: () => closeWindow(ID) }
                ]
            },
            {
                label: 'Edit', items: [
                    { label: 'Undo', shortcut: 'Ctrl+Z', action: undo, disabled: () => !undoStack.length },
                    { label: 'Clear Image', action: () => clearImage() }
                ]
            },
            {
                label: 'Help', items: [
                    { label: 'About Paint', action: about }
                ]
            }
        ]);
        root.appendChild(menu);

        const main = document.createElement('div');
        main.className = 'pt-main';

        // --- left toolbox ---
        const left = document.createElement('div');
        left.className = 'pt-left';

        const toolsEl = document.createElement('div');
        toolsEl.className = 'pt-tools';
        const toolBtns = {};
        TOOLS.forEach(t => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pt-tool';
            b.title = t.name;
            b.setAttribute('aria-label', t.name);
            b.setAttribute('aria-pressed', 'false');
            b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${t.svg}</svg>`;
            b.addEventListener('click', () => selectTool(t.id));
            toolsEl.appendChild(b);
            toolBtns[t.id] = b;
        });
        left.appendChild(toolsEl);

        const sizesEl = document.createElement('div');
        sizesEl.className = 'pt-sizes';
        const sizeBtns = [];
        SIZES.forEach(px => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pt-size';
            b.title = `${px} px`;
            b.setAttribute('aria-label', `${px} pixel line width`);
            b.setAttribute('aria-pressed', 'false');
            const bar = document.createElement('span');
            bar.style.height = `${px}px`;
            b.appendChild(bar);
            b.addEventListener('click', () => selectSize(px));
            sizesEl.appendChild(b);
            sizeBtns.push(b);
        });
        left.appendChild(sizesEl);
        main.appendChild(left);

        // --- scrollable gray workspace with the fixed-size canvas ---
        const workspace = document.createElement('div');
        workspace.className = 'pt-workspace';
        const wrap = document.createElement('div');
        wrap.className = 'pt-canvas-wrap';
        const canvas = document.createElement('canvas');
        canvas.className = 'pt-canvas';
        canvas.width = W;
        canvas.height = H;
        wrap.appendChild(canvas);
        workspace.appendChild(wrap);
        main.appendChild(workspace);
        root.appendChild(main);

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        // --- bottom: current colors + palette ---
        const bottom = document.createElement('div');
        bottom.className = 'pt-bottom';

        const current = document.createElement('div');
        current.className = 'pt-current';
        current.title = 'Foreground (top) and background (bottom) colors';
        const bgSwatch = document.createElement('div');
        bgSwatch.className = 'pt-cur-bg';
        const fgSwatch = document.createElement('div');
        fgSwatch.className = 'pt-cur-fg';
        current.append(bgSwatch, fgSwatch);
        bottom.appendChild(current);

        const swap = document.createElement('button');
        swap.type = 'button';
        swap.className = 'xp-btn pt-swap';
        swap.title = 'Swap foreground and background colors';
        swap.setAttribute('aria-label', swap.title);
        swap.textContent = '\u21c4';
        swap.addEventListener('click', () => {
            const t = fg; fg = bg; bg = t;
            updateSwatches();
        });
        bottom.appendChild(swap);

        const palette = document.createElement('div');
        palette.className = 'pt-palette';
        PALETTE.forEach(color => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pt-color';
            b.style.background = color;
            b.title = color;
            b.setAttribute('aria-label', `Color ${color}`);
            b.addEventListener('click', () => { fg = color; updateSwatches(); });
            b.addEventListener('pointerdown', (e) => {
                if (e.button === 2) {
                    e.preventDefault();
                    bg = color;
                    updateSwatches();
                }
            });
            palette.appendChild(b);
        });
        bottom.appendChild(palette);
        root.appendChild(bottom);

        // --- status bar ---
        const status = document.createElement('div');
        status.className = 'xp-statusbar';
        const coordsEl = document.createElement('span');
        coordsEl.className = 'pt-coords';
        const sizeEl = document.createElement('span');
        sizeEl.textContent = `${W} \u00d7 ${H}`;
        const hintEl = document.createElement('span');
        hintEl.className = 'grow';
        status.append(coordsEl, sizeEl, hintEl);
        root.appendChild(status);

        // -----------------------------------------------------------
        // UI helpers
        // -----------------------------------------------------------
        function selectTool(id) {
            tool = id;
            TOOLS.forEach(t => {
                const on = t.id === id;
                toolBtns[t.id].classList.toggle('sel', on);
                toolBtns[t.id].setAttribute('aria-pressed', String(on));
                if (on) hintEl.textContent = t.hint;
            });
        }

        function selectSize(px) {
            size = px;
            SIZES.forEach((s, i) => {
                sizeBtns[i].classList.toggle('sel', s === px);
                sizeBtns[i].setAttribute('aria-pressed', String(s === px));
            });
        }

        function updateSwatches() {
            fgSwatch.style.background = fg;
            bgSwatch.style.background = bg;
        }

        selectTool('pencil');
        selectSize(1);
        updateSwatches();

        // -----------------------------------------------------------
        // Undo (a snapshot before every change means: stack empty <=> blank canvas)
        // -----------------------------------------------------------
        function pushUndo() {
            undoStack.push(ctx.getImageData(0, 0, W, H));
            if (undoStack.length > UNDO_CAP) undoStack.shift();
        }

        function undo() {
            if (!undoStack.length) return;
            ctx.putImageData(undoStack.pop(), 0, 0);
        }

        const isDrawnOn = () => undoStack.length > 0;

        async function confirmDiscard() {
            if (!isDrawnOn()) return true;
            const answer = await XP.messageBox('Paint',
                'The picture has been changed.\nDo you want to discard the changes?',
                { icon: 'warn', buttons: ['Yes', 'No'] });
            return answer === 'Yes' && !closed;
        }

        // -----------------------------------------------------------
        // File menu actions
        // -----------------------------------------------------------
        async function newImage() {
            if (!(await confirmDiscard())) return;
            undoStack.length = 0;
            stroke = null;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, W, H);
        }

        async function clearImage() {
            if (isDrawnOn()) {
                const answer = await XP.messageBox('Paint',
                    'This will clear the whole picture.\nContinue?',
                    { icon: 'question', buttons: ['OK', 'Cancel'] });
                if (answer !== 'OK' || closed) return;
            }
            pushUndo();
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);
        }

        async function openImage() {
            if (!(await confirmDiscard())) return;
            const files = await XP.pickFile('image/*');
            const file = files && files[0];
            if (!file || closed) return;
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                if (closed) return;
                pushUndo();
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, W, H);
                const scale = Math.min(W / img.width, H / img.height);
                const dw = Math.max(1, Math.round(img.width * scale));
                const dh = Math.max(1, Math.round(img.height * scale));
                ctx.drawImage(img, Math.floor((W - dw) / 2), Math.floor((H - dh) / 2), dw, dh);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                if (!closed) XP.messageBox('Paint', 'Paint could not open this image file.', { icon: 'error' });
            };
            img.src = url;
        }

        function savePng() {
            canvas.toBlob(blob => {
                if (blob && !closed) XP.download('untitled.png', blob, 'image/png');
            }, 'image/png');
        }

        function about() {
            XP.messageBox('About Paint',
                'Paint\nA tiny tribute to the classic Windows XP accessory.\n\n' +
                'Pick a tool on the left, a color below, and draw on the canvas.\n' +
                'Right-click a color (or use the swap button) for the background color.\n\n' +
                'Part of the csabi.zip XP desktop.',
                { icon: 'info' });
        }

        // -----------------------------------------------------------
        // Drawing
        // -----------------------------------------------------------
        function pos(e) {
            const r = canvas.getBoundingClientRect();
            return {
                x: Math.floor((e.clientX - r.left) * W / r.width),
                y: Math.floor((e.clientY - r.top) * H / r.height)
            };
        }

        const inBounds = p => p.x >= 0 && p.y >= 0 && p.x < W && p.y < H;

        function hexRgb(hex) {
            return [
                parseInt(hex.slice(1, 3), 16),
                parseInt(hex.slice(3, 5), 16),
                parseInt(hex.slice(5, 7), 16)
            ];
        }

        function strokeStyle(color, width) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        }

        function dot(p, color, width) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, width / 2, 0, Math.PI * 2);
            ctx.fill();
        }

        function segment(a, b, color, width) {
            strokeStyle(color, width);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }

        function drawShape(kind, a, b, color) {
            strokeStyle(color, size);
            ctx.beginPath();
            if (kind === 'line') {
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
            } else if (kind === 'rect') {
                ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y),
                    Math.abs(b.x - a.x), Math.abs(b.y - a.y));
            } else {
                ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2,
                    Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
            }
            ctx.stroke();
        }

        function pickColor(p, useBg) {
            if (!inBounds(p)) return;
            const d = ctx.getImageData(p.x, p.y, 1, 1).data;
            const hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
            if (useBg) bg = hex; else fg = hex;
            updateSwatches();
        }

        // Iterative scanline flood fill on an exact RGBA match (no recursion)
        function floodFill(p, color) {
            if (!inBounds(p)) return;
            const img = ctx.getImageData(0, 0, W, H);
            const d = img.data;
            const start = (p.y * W + p.x) * 4;
            const tr = d[start], tg = d[start + 1], tb = d[start + 2], ta = d[start + 3];
            const [nr, ng, nb] = hexRgb(color);
            if (tr === nr && tg === ng && tb === nb && ta === 255) return;
            pushUndo();
            const match = i => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta;
            const stack = [[p.x, p.y]];
            while (stack.length) {
                let [x, y] = stack.pop();
                let i = (y * W + x) * 4;
                while (x >= 0 && match(i)) { x--; i -= 4; }
                x++; i += 4;
                let up = false, down = false;
                while (x < W && match(i)) {
                    d[i] = nr; d[i + 1] = ng; d[i + 2] = nb; d[i + 3] = 255;
                    if (y > 0) {
                        if (match(i - W * 4)) { if (!up) { stack.push([x, y - 1]); up = true; } }
                        else up = false;
                    }
                    if (y < H - 1) {
                        if (match(i + W * 4)) { if (!down) { stack.push([x, y + 1]); down = true; } }
                        else down = false;
                    }
                    x++; i += 4;
                }
            }
            ctx.putImageData(img, 0, 0);
        }

        // -----------------------------------------------------------
        // Pointer handling (mouse + touch + pen)
        // -----------------------------------------------------------
        canvas.addEventListener('pointerdown', (e) => {
            if (stroke || (e.button !== 0 && e.button !== 2)) return;
            e.preventDefault();
            canvas.setPointerCapture(e.pointerId);
            const p = pos(e);
            const right = e.button === 2;
            const color = right ? bg : fg;

            if (tool === 'picker') {
                pickColor(p, right);
                stroke = { mode: 'pick', right };
                return;
            }
            if (tool === 'fill') {
                floodFill(p, color);
                return;
            }
            pushUndo();
            if (tool === 'line' || tool === 'rect' || tool === 'ellipse') {
                stroke = { mode: 'shape', color, start: p, snapshot: ctx.getImageData(0, 0, W, H) };
                drawShape(tool, p, p, color);
            } else {
                const width = tool === 'pencil' ? size
                    : tool === 'brush' ? size * 2 + 2
                        : size * 2 + 4;   // eraser
                const drawColor = tool === 'eraser' ? (right ? fg : bg) : color;
                stroke = { mode: 'free', color: drawColor, width, last: p };
                dot(p, drawColor, width);
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            const p = pos(e);
            coordsEl.textContent = inBounds(p) ? `${p.x}, ${p.y}` : '';
            if (!stroke) return;
            if (stroke.mode === 'pick') {
                pickColor(p, stroke.right);
            } else if (stroke.mode === 'free') {
                segment(stroke.last, p, stroke.color, stroke.width);
                stroke.last = p;
            } else if (stroke.mode === 'shape') {
                ctx.putImageData(stroke.snapshot, 0, 0);
                drawShape(tool, stroke.start, p, stroke.color);
            }
        });

        function endStroke(e) {
            if (!stroke) return;
            if (stroke.mode === 'shape') {
                ctx.putImageData(stroke.snapshot, 0, 0);
                if (e.type === 'pointerup') drawShape(tool, stroke.start, pos(e), stroke.color);
                stroke.snapshot = null;
            }
            stroke = null;
        }
        canvas.addEventListener('pointerup', endStroke);
        canvas.addEventListener('pointercancel', endStroke);
        canvas.addEventListener('pointerleave', () => {
            if (!stroke) coordsEl.textContent = '';
        });

        // right-click draws with the background color / sets bg in the palette
        root.addEventListener('contextmenu', e => e.preventDefault());

        // -----------------------------------------------------------
        // Keyboard: Ctrl+Z undo (only while this window is active)
        // -----------------------------------------------------------
        function onKey(e) {
            if (closed || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
            if (e.key !== 'z' && e.key !== 'Z') return;
            if (!entry || entry.win.classList.contains('inactive') || entry.win.classList.contains('minimized')) return;
            const t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
            e.preventDefault();
            undo();
        }
        document.addEventListener('keydown', onKey);

        // -----------------------------------------------------------
        // Window
        // -----------------------------------------------------------
        entry = openWindow({
            id: ID,
            title: 'untitled - Paint',
            icon: XP.icons.paint,
            content: root,
            width: 760,
            height: 580,
            resizable: true,
            onClose: () => {
                closed = true;
                session = null;
                stroke = null;
                undoStack.length = 0;
                document.removeEventListener('keydown', onKey);
                XP.closeMenus();
            }
        });

        session = { entry };
    }

    XP.register(ID, { name: 'Paint', icon: XP.icons.paint, open });
})();
