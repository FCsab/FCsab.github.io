// ===== Minesweeper (winmine) — classic XP desktop tribute =====
// Loaded before main/script.js; uses openWindow/closeWindow/XP only at call time.

(() => {
    'use strict';

    const LEVELS = {
        beginner:     { name: 'Beginner',     cols: 9,  rows: 9,  mines: 10 },
        intermediate: { name: 'Intermediate', cols: 16, rows: 16, mines: 40 },
        expert:       { name: 'Expert',       cols: 30, rows: 16, mines: 99 }
    };

    // ---------------------------------------------------------------
    // Tiny inline SVGs (no image files, no emoji)
    // ---------------------------------------------------------------
    const SVG_MINE =
        '<svg viewBox="0 0 16 16" aria-hidden="true">' +
        '<g stroke="#000" stroke-width="1.4" stroke-linecap="round">' +
        '<path d="M8 1.5v13M1.5 8h13M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8"/></g>' +
        '<circle cx="8" cy="8" r="4.2" fill="#000"/>' +
        '<rect x="5.8" y="5.8" width="2" height="2" fill="#fff"/></svg>';

    const SVG_FLAG =
        '<svg viewBox="0 0 16 16" aria-hidden="true">' +
        '<path d="M9.5 2 4.5 4.5l5 2.5z" fill="#f00"/>' +
        '<path d="M9.5 2v9" stroke="#000" stroke-width="1.3"/>' +
        '<path d="M4 13h8M5.8 11h4.4" stroke="#000" stroke-width="1.6"/></svg>';

    const SVG_WRONG =
        '<svg viewBox="0 0 16 16" aria-hidden="true">' +
        '<g stroke="#000" stroke-width="1.4" stroke-linecap="round">' +
        '<path d="M8 1.5v13M1.5 8h13M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8"/></g>' +
        '<circle cx="8" cy="8" r="4.2" fill="#000"/>' +
        '<rect x="5.8" y="5.8" width="2" height="2" fill="#fff"/>' +
        '<path d="M2.5 2.5l11 11M13.5 2.5l-11 11" stroke="#f00" stroke-width="2"/></svg>';

    const face = (extra) =>
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="10" fill="#ff0" stroke="#000" stroke-width="1.2"/>' +
        extra + '</svg>';

    const FACES = {
        normal: face(
            '<circle cx="8.5" cy="9.5" r="1.5" fill="#000"/><circle cx="15.5" cy="9.5" r="1.5" fill="#000"/>' +
            '<path d="M7.5 13.5c1.5 3 7.5 3 9 0" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>'),
        pressed: face(
            '<circle cx="8.5" cy="9.5" r="1.5" fill="#000"/><circle cx="15.5" cy="9.5" r="1.5" fill="#000"/>' +
            '<circle cx="12" cy="15.5" r="2.4" fill="none" stroke="#000" stroke-width="1.3"/>'),
        win: face(
            '<path d="M4.5 8h15" stroke="#000" stroke-width="1.2"/>' +
            '<path d="M5.5 8h5.2v3.4a2.6 2.6 0 0 1-5.2 0zM13.3 8h5.2v3.4a2.6 2.6 0 0 1-5.2 0z" fill="#000"/>' +
            '<path d="M7.5 15c1.5 3 7.5 3 9 0" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>'),
        dead: face(
            '<path d="M6.8 7.8l3.4 3.4M10.2 7.8l-3.4 3.4M13.8 7.8l3.4 3.4M17.2 7.8l-3.4 3.4" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>' +
            '<path d="M7.5 17.5c1.5-3 7.5-3 9 0" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>')
    };

    const beep = (notes, wave, vol) => {
        if (typeof Chip !== 'undefined' && Chip.beep) Chip.beep(notes, wave, vol);
    };

    // ---------------------------------------------------------------
    // Session state (one window at a time, id 'winmine')
    // ---------------------------------------------------------------
    let S = null;

    // releasing outside the grid cancels the press (registered once)
    document.addEventListener('pointerup', () => { if (S) clearPress(); });

    function open() {
        if (S && S.entry.win.isConnected) {
            openWindow({ id: 'winmine', title: 'Minesweeper' });
            return;
        }

        const root = document.createElement('div');
        root.className = 'ms-root';

        const pixel = document.createElement('div');
        pixel.className = 'ms-pixel';
        root.appendChild(pixel);

        S = {
            entry: null, root, pixel,
            levelKey: 'beginner',
            cells: [], cols: 0, rows: 0, mines: 0,
            started: false, over: false, won: false,
            flags: 0, revealed: 0, seconds: 0, timer: null,
            flagMode: false,
            press: null, chord: false, lpTimer: null, lpFired: false,
            lastPointerType: 'mouse',
            typeBuf: '', cheatArmed: false, cheatOn: false
        };

        root.appendChild(XP.menuBar([{
            label: 'Game',
            items: [
                { label: 'New', shortcut: 'F2', action: () => newGame(S.levelKey) },
                { sep: true },
                ...Object.keys(LEVELS).map(key => ({
                    label: LEVELS[key].name,
                    checked: () => S.levelKey === key,
                    action: () => newGame(key)
                })),
                { sep: true },
                { label: 'Exit', action: () => closeWindow('winmine') }
            ]
        }]));

        const frame = document.createElement('div');
        frame.className = 'ms-frame';

        const panel = document.createElement('div');
        panel.className = 'ms-panel';

        const counter = document.createElement('div');
        counter.className = 'ms-led';
        counter.setAttribute('aria-label', 'Mines remaining');

        const faceBtn = document.createElement('button');
        faceBtn.type = 'button';
        faceBtn.className = 'ms-face';
        faceBtn.title = 'New game';
        faceBtn.setAttribute('aria-label', 'New game');
        faceBtn.addEventListener('click', () => newGame(S.levelKey));

        const flagBtn = document.createElement('button');
        flagBtn.type = 'button';
        flagBtn.className = 'ms-flagmode';
        flagBtn.title = 'Flag mode: tap cells to flag instead of reveal';
        flagBtn.setAttribute('aria-label', 'Toggle flag mode');
        flagBtn.innerHTML = SVG_FLAG;
        flagBtn.addEventListener('click', () => {
            S.flagMode = !S.flagMode;
            flagBtn.classList.toggle('on', S.flagMode);
        });

        const middle = document.createElement('div');
        middle.className = 'ms-panel-mid';
        middle.append(faceBtn, flagBtn);

        const timer = document.createElement('div');
        timer.className = 'ms-led';
        timer.setAttribute('aria-label', 'Time');

        panel.append(counter, middle, timer);

        const wrap = document.createElement('div');
        wrap.className = 'ms-gridwrap';
        const grid = document.createElement('div');
        grid.className = 'ms-grid';
        wrap.appendChild(grid);

        frame.append(panel, wrap);
        root.appendChild(frame);

        S.counter = counter;
        S.timerLed = timer;
        S.faceBtn = faceBtn;
        S.grid = grid;

        attachGridHandlers(grid);
        document.addEventListener('keydown', onKey);

        newGame('beginner');

        S.entry = openWindow({
            id: 'winmine',
            title: 'Minesweeper',
            icon: XP.icons.minesweeper,
            content: root,
            resizable: false,
            maximizeOnSmall: true,
            onClose: cleanup
        });
        XP.autoSize(S.entry);
    }

    function cleanup() {
        if (!S) return;
        stopTimer();
        clearTimeout(S.lpTimer);
        document.removeEventListener('keydown', onKey);
        S = null;
    }

    // ---------------------------------------------------------------
    // Game setup
    // ---------------------------------------------------------------
    function newGame(levelKey) {
        const level = LEVELS[levelKey];
        stopTimer();
        clearTimeout(S.lpTimer);
        S.levelKey = levelKey;
        S.cols = level.cols;
        S.rows = level.rows;
        S.mines = level.mines;
        S.started = false;
        S.over = false;
        S.won = false;
        S.flags = 0;
        S.revealed = 0;
        S.seconds = 0;
        S.press = null;
        S.chord = false;
        S.lpFired = false;

        S.cells = [];
        S.grid.replaceChildren();
        S.grid.style.gridTemplateColumns = `repeat(${S.cols}, 16px)`;
        for (let i = 0; i < S.cols * S.rows; i++) {
            const el = document.createElement('div');
            el.className = 'ms-cell';
            el.dataset.i = i;
            const cell = {
                i, x: i % S.cols, y: Math.floor(i / S.cols),
                mine: false, adj: 0, revealed: false, mark: 0, el
            };
            S.cells.push(cell);
            S.grid.appendChild(el);
        }

        setFace('normal');
        updateCounter();
        updateTimerLed();
        updatePixel(null);
        if (S.entry) XP.autoSize(S.entry);
    }

    function neighbors(cell) {
        const out = [];
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (!dx && !dy) continue;
                const x = cell.x + dx, y = cell.y + dy;
                if (x >= 0 && x < S.cols && y >= 0 && y < S.rows) {
                    out.push(S.cells[y * S.cols + x]);
                }
            }
        }
        return out;
    }

    // Mines are placed only after the first reveal, keeping the clicked
    // cell and its neighbors safe.
    function placeMines(safeCell) {
        const banned = new Set([safeCell.i, ...neighbors(safeCell).map(c => c.i)]);
        const pool = S.cells.filter(c => !banned.has(c.i));
        for (let placed = 0; placed < S.mines; placed++) {
            const j = Math.floor(Math.random() * pool.length);
            pool[j].mine = true;
            pool.splice(j, 1);
        }
        S.cells.forEach(c => {
            if (!c.mine) c.adj = neighbors(c).filter(n => n.mine).length;
        });
    }

    // ---------------------------------------------------------------
    // Actions
    // ---------------------------------------------------------------
    function reveal(cell) {
        if (S.over || cell.revealed || cell.mark === 1) return;
        if (!S.started) {
            S.started = true;
            placeMines(cell);
            startTimer();
        }
        if (cell.mine) {
            lose(cell);
            return;
        }
        // zero-flood
        const stack = [cell];
        while (stack.length) {
            const c = stack.pop();
            if (c.revealed || c.mark === 1 || c.mine) continue;
            c.revealed = true;
            c.mark = 0;
            S.revealed++;
            renderCell(c);
            if (c.adj === 0) stack.push(...neighbors(c));
        }
        checkWin();
    }

    function cycleMark(cell) {
        if (S.over || cell.revealed) return;
        cell.mark = (cell.mark + 1) % 3;
        S.flags += cell.mark === 1 ? 1 : (cell.mark === 2 ? -1 : 0);
        renderCell(cell);
        updateCounter();
        beep([[84, 0.04]], 'square', 0.06);
    }

    function chord(cell) {
        if (S.over || !cell.revealed || cell.adj === 0) return;
        const around = neighbors(cell);
        const flagged = around.filter(c => c.mark === 1).length;
        if (flagged !== cell.adj) return;
        const hit = around.find(c => !c.revealed && c.mark !== 1 && c.mine);
        if (hit) {
            lose(hit);
            return;
        }
        around.forEach(c => { if (!c.revealed && c.mark !== 1) reveal(c); });
        checkWin();
    }

    function checkWin() {
        if (S.over || S.revealed !== S.cols * S.rows - S.mines) return;
        S.over = true;
        S.won = true;
        stopTimer();
        S.cells.forEach(c => {
            if (c.mine && c.mark !== 1) {
                c.mark = 1;
                renderCell(c);
            }
        });
        S.flags = S.mines;
        updateCounter();
        setFace('win');
        beep([[72, 0.09], [76, 0.09], [79, 0.09], [84, 0.22]], 'square', 0.12);
    }

    function lose(hitCell) {
        S.over = true;
        stopTimer();
        S.cells.forEach(c => {
            if (c.mine && c.mark !== 1) {
                c.revealed = true;
                renderCell(c);
            } else if (!c.mine && c.mark === 1) {
                renderCell(c);
            }
        });
        hitCell.el.classList.add('boom');
        setFace('dead');
        beep([[45, 0.2], [38, 0.35]], 'sawtooth', 0.12);
    }

    // ---------------------------------------------------------------
    // Rendering
    // ---------------------------------------------------------------
    function renderCell(c) {
        const el = c.el;
        el.className = 'ms-cell';
        el.innerHTML = '';
        if (c.revealed) {
            el.classList.add('open');
            if (c.mine) {
                el.innerHTML = SVG_MINE;
            } else if (c.adj > 0) {
                el.classList.add('n' + c.adj);
                el.textContent = c.adj;
            }
        } else if (S.over && !c.mine && c.mark === 1) {
            el.innerHTML = SVG_WRONG;
        } else if (S.over && c.mine && c.mark !== 1) {
            el.classList.add('open');
            el.innerHTML = SVG_MINE;
        } else if (c.mark === 1) {
            el.innerHTML = SVG_FLAG;
        } else if (c.mark === 2) {
            el.textContent = '?';
            el.classList.add('question');
        }
    }

    function setFace(state) {
        S.faceBtn.innerHTML = FACES[state];
    }

    function ledText(n) {
        if (n < 0) return '-' + String(Math.min(99, -n)).padStart(2, '0');
        return String(Math.min(999, n)).padStart(3, '0');
    }

    function updateCounter() {
        S.counter.textContent = ledText(S.mines - S.flags);
    }

    function updateTimerLed() {
        S.timerLed.textContent = ledText(S.seconds);
    }

    function startTimer() {
        stopTimer();
        S.timer = setInterval(() => {
            if (S.seconds < 999) {
                S.seconds++;
                updateTimerLed();
            }
        }, 1000);
    }

    function stopTimer() {
        if (S && S.timer) {
            clearInterval(S.timer);
            S.timer = null;
        }
    }

    // ---------------------------------------------------------------
    // Pointer input: reveal, flag, chord, touch long-press
    // ---------------------------------------------------------------
    function cellFromEvent(e) {
        const el = e.target.closest && e.target.closest('.ms-cell');
        return el ? S.cells[Number(el.dataset.i)] : null;
    }

    function pressVisual(cell, on) {
        if (!cell || cell.revealed) return;
        if (cell.mark !== 1) cell.el.classList.toggle('press', on);
    }

    function chordVisual(cell, on) {
        if (!cell || !cell.revealed) return;
        neighbors(cell).forEach(c => pressVisual(c, on));
    }

    function clearPress() {
        if (!S) return;
        clearTimeout(S.lpTimer);
        S.lpTimer = null;
        if (S.press) {
            if (S.chord) chordVisual(S.press, false);
            else pressVisual(S.press, false);
        }
        S.press = null;
        S.chord = false;
        if (!S.over) setFace('normal');
    }

    function attachGridHandlers(grid) {
        grid.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (S.lastPointerType === 'touch') return; // long-press handles touch
            const cell = cellFromEvent(e);
            if (cell) cycleMark(cell);
        });

        grid.addEventListener('pointerdown', (e) => {
            if (S.over) return;
            S.lastPointerType = e.pointerType || 'mouse';
            const cell = cellFromEvent(e);
            if (!cell) return;

            if (e.buttons === 3 || e.button === 1) {
                // both buttons (or middle): chord
                S.chord = true;
                S.press = cell;
                chordVisual(cell, true);
                setFace('pressed');
                return;
            }
            if (e.button === 2) return; // handled by contextmenu

            S.press = cell;
            S.lpFired = false;
            if (S.flagMode) {
                // flag mode taps flag on release; no press dent
            } else {
                pressVisual(cell, true);
                setFace('pressed');
            }

            if (e.pointerType === 'touch') {
                S.lpStart = { x: e.clientX, y: e.clientY };
                clearTimeout(S.lpTimer);
                S.lpTimer = setTimeout(() => {
                    if (S.press === cell && !S.over) {
                        S.lpFired = true;
                        clearPress();
                        cycleMark(cell);
                    }
                }, 500);
            }
        });

        grid.addEventListener('pointermove', (e) => {
            if (S.cheatOn) updatePixel(cellFromEvent(e));
            if (S.lpTimer && S.lpStart &&
                Math.hypot(e.clientX - S.lpStart.x, e.clientY - S.lpStart.y) > 10) {
                clearTimeout(S.lpTimer);
                S.lpTimer = null;
            }
        });

        grid.addEventListener('pointerleave', () => {
            if (S.cheatOn) updatePixel(null);
        });

        grid.addEventListener('pointerup', (e) => {
            const cell = cellFromEvent(e);
            const wasChord = S.chord;
            const pressed = S.press;
            const lpFired = S.lpFired;
            clearPress();
            if (S.over || lpFired) return;
            if (wasChord) {
                if (cell && cell === pressed) chord(cell);
                return;
            }
            if (e.button !== 0 || !cell || cell !== pressed) return;
            if (S.flagMode && !cell.revealed) cycleMark(cell);
            else reveal(cell);
        });

        grid.addEventListener('pointercancel', clearPress);

        grid.addEventListener('dblclick', (e) => {
            const cell = cellFromEvent(e);
            if (cell && cell.revealed) chord(cell);
        });
    }

    // ---------------------------------------------------------------
    // Keyboard: F2 new game + the classic xyzzy cheat
    // ---------------------------------------------------------------
    function windowFocused() {
        return S && S.entry && S.entry.win.isConnected &&
            !S.entry.win.classList.contains('inactive') &&
            !S.entry.win.classList.contains('minimized');
    }

    function onKey(e) {
        if (!windowFocused()) return;
        if (e.key === 'F2') {
            e.preventDefault();
            newGame(S.levelKey);
            return;
        }
        if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
            S.typeBuf = (S.typeBuf + e.key.toLowerCase()).slice(-5);
            if (S.typeBuf === 'xyzzy') S.cheatArmed = true;
        }
        if (e.key === 'Enter' && e.shiftKey && S.cheatArmed) {
            S.cheatOn = !S.cheatOn;
            S.pixel.style.display = S.cheatOn ? 'block' : 'none';
            updatePixel(null);
        }
    }

    function updatePixel(cell) {
        if (!S) return;
        S.pixel.style.background = cell && cell.mine ? '#fff' : '#000';
    }

    XP.register('winmine', { name: 'Minesweeper', icon: XP.icons.minesweeper, open });
})();
