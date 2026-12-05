// ===== Display Properties =====
// Desktop tab: wallpapers (persisted in localStorage, applied to #desktop).
// Screen Saver tab: original canvas savers + a single idle engine that keeps
// running after the dialog closes (by design).

(() => {
    const ID = 'display';
    const WALL_KEY = 'xp-wallpaper';
    const SAVER_KEY = 'xp-saver';

    // ---------------------------------------------------------------
    // Wallpapers
    // ---------------------------------------------------------------
    const WALLS = [
        { name: 'Bliss', css: '#3a6ea5 url("img/windows-xp.jpg") center / cover no-repeat' },
        { name: 'None', css: '#235ddc' },
        { name: 'Sunset', css: 'linear-gradient(to bottom, #3b1f5e 0%, #a34a6b 45%, #f2913d 80%, #ffd07a 100%)' },
        { name: 'Ocean', css: 'linear-gradient(to bottom, #0b2e6b 0%, #1656b0 50%, #2f9ad6 85%, #7fd4ef 100%)' },
        { name: 'Forest', css: 'linear-gradient(to bottom, #0e3a1c 0%, #1f6b2f 55%, #3f9e4a 85%, #8fce7a 100%)' },
        { name: 'Leek Field', css: 'repeating-linear-gradient(100deg, #2f7a24 0px, #5fae3f 14px, #a8d878 22px, #f4f7ec 26px, #5fae3f 34px, #2f7a24 48px)' }
    ];

    const wallByName = (name) => WALLS.find(w => w.name === name) || WALLS[0];

    function applyWallpaper(name) {
        const desktop = document.getElementById('desktop');
        if (desktop) desktop.style.background = wallByName(name).css;
    }

    function loadSaverSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SAVER_KEY));
            if (raw && typeof raw.name === 'string') {
                return { name: raw.name, wait: Math.max(1, Math.min(60, Number(raw.wait) || 1)) };
            }
        } catch { /* ignore */ }
        return { name: 'None', wait: 1 };
    }

    // Apply the saved wallpaper right away (DOM + localStorage only).
    let savedWall = 'Bliss';
    try { savedWall = localStorage.getItem(WALL_KEY) || 'Bliss'; } catch { /* ignore */ }
    applyWallpaper(savedWall);

    let settings = loadSaverSettings();

    // ---------------------------------------------------------------
    // Savers — each returns { step(ctx, dt), resize(w, h) }
    // ---------------------------------------------------------------
    const SAVER_NAMES = ['None', 'Mystify', 'Starfield', 'Marquee', 'Leek'];

    function makeSaver(name, w, h) {
        if (name === 'Mystify') {
            const mkPoly = (hue) => ({
                hue,
                pts: Array.from({ length: 4 }, () => ({
                    x: Math.random() * w, y: Math.random() * h,
                    vx: (60 + Math.random() * 90) * (Math.random() < 0.5 ? -1 : 1),
                    vy: (60 + Math.random() * 90) * (Math.random() < 0.5 ? -1 : 1)
                }))
            });
            const polys = [mkPoly(Math.random() * 360), mkPoly(Math.random() * 360)];
            return {
                step(ctx, dt) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.07)';
                    ctx.fillRect(0, 0, w, h);
                    polys.forEach(p => {
                        p.hue = (p.hue + dt * 25) % 360;
                        p.pts.forEach(pt => {
                            pt.x += pt.vx * dt;
                            pt.y += pt.vy * dt;
                            if (pt.x < 0) { pt.x = 0; pt.vx = Math.abs(pt.vx); }
                            if (pt.x > w) { pt.x = w; pt.vx = -Math.abs(pt.vx); }
                            if (pt.y < 0) { pt.y = 0; pt.vy = Math.abs(pt.vy); }
                            if (pt.y > h) { pt.y = h; pt.vy = -Math.abs(pt.vy); }
                        });
                        ctx.strokeStyle = `hsl(${p.hue}, 100%, 60%)`;
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        p.pts.forEach((pt, i) => { if (i) ctx.lineTo(pt.x, pt.y); else ctx.moveTo(pt.x, pt.y); });
                        ctx.closePath();
                        ctx.stroke();
                    });
                },
                resize(nw, nh) { w = nw; h = nh; }
            };
        }

        if (name === 'Starfield') {
            const mkStar = (fresh) => ({
                x: (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 2,
                z: fresh ? 1 : Math.random()
            });
            const stars = Array.from({ length: 220 }, () => mkStar(false));
            return {
                step(ctx, dt) {
                    ctx.fillStyle = '#000';
                    ctx.fillRect(0, 0, w, h);
                    const cx = w / 2;
                    const cy = h / 2;
                    stars.forEach(s => {
                        s.z -= dt * 0.35;
                        if (s.z <= 0.03) Object.assign(s, mkStar(true));
                        const sx = cx + (s.x / s.z) * cx * 0.9;
                        const sy = cy + (s.y / s.z) * cy * 0.9;
                        if (sx < 0 || sx > w || sy < 0 || sy > h) { Object.assign(s, mkStar(true)); return; }
                        const size = Math.max(0.5, (1 - s.z) * 2.6);
                        const bright = Math.round(90 + (1 - s.z) * 165);
                        ctx.fillStyle = `rgb(${bright}, ${bright}, ${bright})`;
                        ctx.fillRect(sx, sy, size, size);
                    });
                },
                resize(nw, nh) { w = nw; h = nh; }
            };
        }

        if (name === 'Marquee') {
            let x = Math.random() * Math.max(1, w - 160);
            let y = Math.random() * Math.max(1, h - 40);
            let vx = 130;
            let vy = 95;
            let hue = Math.random() * 360;
            const text = 'csabi.zip';
            const font = 'bold 30px Tahoma, Verdana, sans-serif';
            return {
                step(ctx, dt) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                    ctx.fillRect(0, 0, w, h);
                    ctx.font = font;
                    const tw = ctx.measureText(text).width;
                    const th = 32;
                    x += vx * dt;
                    y += vy * dt;
                    let bounced = false;
                    if (x < 0) { x = 0; vx = Math.abs(vx); bounced = true; }
                    if (x + tw > w) { x = Math.max(0, w - tw); vx = -Math.abs(vx); bounced = true; }
                    if (y < 0) { y = 0; vy = Math.abs(vy); bounced = true; }
                    if (y + th > h) { y = Math.max(0, h - th); vy = -Math.abs(vy); bounced = true; }
                    if (bounced) hue = Math.random() * 360;
                    ctx.fillStyle = `hsl(${hue}, 100%, 62%)`;
                    ctx.fillText(text, x, y + 26);
                },
                resize(nw, nh) {
                    w = nw; h = nh;
                    x = Math.min(x, Math.max(0, w - 40));
                    y = Math.min(y, Math.max(0, h - 40));
                }
            };
        }

        // Leek: a spinning leek, DVD-logo style
        let x = w / 2;
        let y = h / 2;
        let vx = 110;
        let vy = 80;
        let angle = 0;
        const halfW = 24;
        const halfH = 52;

        function drawLeek(ctx) {
            // white stalk
            ctx.fillStyle = '#f4f7ec';
            ctx.strokeStyle = '#9aa77e';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-5, -8);
            ctx.lineTo(-5, 20);
            ctx.quadraticCurveTo(-5, 26, 0, 26);
            ctx.quadraticCurveTo(5, 26, 5, 20);
            ctx.lineTo(5, -8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // roots
            ctx.beginPath();
            ctx.moveTo(-3, 26); ctx.lineTo(-4, 31);
            ctx.moveTo(0, 27); ctx.lineTo(0, 32);
            ctx.moveTo(3, 26); ctx.lineTo(4, 31);
            ctx.stroke();
            // green leaves
            ctx.fillStyle = '#5fae3f';
            ctx.beginPath();
            ctx.moveTo(-5, -6);
            ctx.quadraticCurveTo(-16, -22, -11, -38);
            ctx.quadraticCurveTo(-4, -24, -1, -6);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-1, -6);
            ctx.quadraticCurveTo(-2, -28, 2, -42);
            ctx.quadraticCurveTo(6, -26, 4, -6);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(4, -6);
            ctx.quadraticCurveTo(13, -20, 12, -33);
            ctx.quadraticCurveTo(6, -20, 5, -6);
            ctx.closePath();
            ctx.fill();
        }

        return {
            step(ctx, dt) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                ctx.fillRect(0, 0, w, h);
                x += vx * dt;
                y += vy * dt;
                if (x - halfW < 0) { x = halfW; vx = Math.abs(vx); }
                if (x + halfW > w) { x = Math.max(halfW, w - halfW); vx = -Math.abs(vx); }
                if (y - halfH < 0) { y = halfH; vy = Math.abs(vy); }
                if (y + halfH > h) { y = Math.max(halfH, h - halfH); vy = -Math.abs(vy); }
                angle += dt * 4;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(angle);
                ctx.scale(1.2, 1.2);
                drawLeek(ctx);
                ctx.restore();
            },
            resize(nw, nh) {
                w = nw; h = nh;
                x = Math.max(halfW, Math.min(w - halfW, x));
                y = Math.max(halfH, Math.min(h - halfH, y));
            }
        };
    }

    // ---------------------------------------------------------------
    // Fullscreen saver overlay (one at a time)
    // ---------------------------------------------------------------
    let active = null;

    function startFull(name, autoMs) {
        if (active || name === 'None') return;
        const overlay = document.createElement('div');
        overlay.className = 'dp-saver';
        const canvas = document.createElement('canvas');
        overlay.appendChild(canvas);
        document.body.appendChild(overlay);
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const saver = makeSaver(name, canvas.width, canvas.height);

        let raf = null;
        let last = performance.now();
        let autoTimer = null;
        let stopped = false;

        const onResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            saver.resize(canvas.width, canvas.height);
        };

        const stop = () => {
            if (stopped) return;
            stopped = true;
            if (raf) cancelAnimationFrame(raf);
            if (autoTimer) clearTimeout(autoTimer);
            document.removeEventListener('pointerdown', dismiss, true);
            document.removeEventListener('keydown', dismiss, true);
            window.removeEventListener('resize', onResize);
            overlay.remove();
            active = null;
            lastActivity = Date.now();
        };

        const dismiss = (e) => {
            e.stopPropagation();
            e.preventDefault();
            stop();
        };

        const loop = (t) => {
            const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
            last = t;
            saver.step(ctx, dt);
            raf = requestAnimationFrame(loop);
        };

        document.addEventListener('pointerdown', dismiss, true);
        document.addEventListener('keydown', dismiss, true);
        window.addEventListener('resize', onResize);
        if (autoMs) autoTimer = setTimeout(stop, autoMs);
        raf = requestAnimationFrame(loop);
        active = { stop };
    }

    // ---------------------------------------------------------------
    // Idle engine — exactly one, listeners registered once
    // ---------------------------------------------------------------
    let lastActivity = Date.now();
    let lastMove = 0;

    document.addEventListener('pointerdown', () => { lastActivity = Date.now(); });
    document.addEventListener('pointermove', () => {
        const now = Date.now();
        if (now - lastMove > 250) { lastMove = now; lastActivity = now; }
    });
    document.addEventListener('keydown', () => { lastActivity = Date.now(); });

    setInterval(() => {
        if (settings.name === 'None' || active) return;
        if (Date.now() - lastActivity >= settings.wait * 60000) startFull(settings.name, 0);
    }, 1000);

    // ---------------------------------------------------------------
    // The Display Properties dialog
    // ---------------------------------------------------------------
    function open() {
        if (openWindows.has(ID)) { focusWindow(ID); return; }
        const root = document.createElement('div');
        root.className = 'dp-root';

        let selWall = savedWall;
        let selSaver = { ...settings };
        let tab = 'desktop';
        let mini = null;
        let miniRaf = null;

        // ----- tabs -----
        const strip = document.createElement('div');
        strip.className = 'dp-tabs';
        const panels = {};
        const btns = {};
        [['desktop', 'Desktop'], ['saver', 'Screen Saver']].forEach(([key, label]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'dp-tab';
            b.textContent = label;
            b.addEventListener('click', () => { tab = key; sync(); });
            strip.appendChild(b);
            btns[key] = b;
            const p = document.createElement('div');
            p.className = 'dp-panel';
            panels[key] = p;
        });
        root.appendChild(strip);

        // ----- CRT monitor preview (shared between tabs) -----
        const monitor = document.createElement('div');
        monitor.className = 'dp-monitor';
        monitor.innerHTML = `
            <div class="dp-bezel">
                <div class="dp-screen"><div class="dp-wall"></div><canvas></canvas></div>
                <div class="dp-brand">csabi.zip</div>
            </div>
            <div class="dp-stand"></div>
            <div class="dp-base"></div>`;
        const wallDiv = monitor.querySelector('.dp-wall');
        const miniCanvas = monitor.querySelector('canvas');

        // monitor sits above the panels so both tabs share it
        root.appendChild(monitor);

        // ----- Desktop tab -----
        const wallLabel = document.createElement('div');
        wallLabel.className = 'dp-label';
        wallLabel.textContent = 'Background:';
        panels.desktop.appendChild(wallLabel);
        const wallList = document.createElement('ul');
        wallList.className = 'dp-walllist';
        WALLS.forEach(w => {
            const li = document.createElement('li');
            li.textContent = w.name;
            li.tabIndex = 0;
            const pick = () => { selWall = w.name; sync(); };
            li.addEventListener('click', pick);
            li.addEventListener('keydown', e => { if (e.key === 'Enter') pick(); });
            wallList.appendChild(li);
        });
        panels.desktop.appendChild(wallList);

        // ----- Screen Saver tab -----
        const saverRow = document.createElement('div');
        saverRow.className = 'dp-saverrow';
        saverRow.innerHTML = `
            <label class="dp-label" for="dp-saver-select">Screen saver:</label>
            <select class="dp-select" id="dp-saver-select"></select>
            <button type="button" class="xp-btn dp-preview">Preview</button>`;
        const saverSelect = saverRow.querySelector('select');
        SAVER_NAMES.forEach(n => {
            const o = document.createElement('option');
            o.value = n;
            o.textContent = n;
            saverSelect.appendChild(o);
        });
        saverSelect.value = selSaver.name;
        saverSelect.addEventListener('change', () => { selSaver.name = saverSelect.value; sync(); });
        saverRow.querySelector('.dp-preview').addEventListener('click', () => startFull(selSaver.name, 3000));
        panels.saver.appendChild(saverRow);

        const waitRow = document.createElement('div');
        waitRow.className = 'dp-saverrow';
        waitRow.innerHTML = `
            <label class="dp-label" for="dp-wait">Wait:</label>
            <input class="xp-input dp-wait" id="dp-wait" type="number" min="1" max="60" step="1">
            <span>minutes</span>`;
        const waitInput = waitRow.querySelector('input');
        waitInput.value = selSaver.wait;
        waitInput.addEventListener('change', () => {
            selSaver.wait = Math.max(1, Math.min(60, Math.round(Number(waitInput.value) || 1)));
            waitInput.value = selSaver.wait;
        });
        panels.saver.appendChild(waitRow);
        const saverNote = document.createElement('p');
        saverNote.className = 'dp-note';
        saverNote.textContent = 'The screen saver starts after the wait time with no mouse or keyboard activity. Move the mouse or press any key to bring the desktop back.';
        panels.saver.appendChild(saverNote);

        Object.values(panels).forEach(p => root.appendChild(p));

        // ----- OK / Cancel / Apply -----
        const buttons = document.createElement('div');
        buttons.className = 'dp-buttons';
        const mkBtn = (label, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'xp-btn';
            b.textContent = label;
            b.addEventListener('click', fn);
            buttons.appendChild(b);
        };
        const apply = () => {
            selSaver.wait = Math.max(1, Math.min(60, Math.round(Number(waitInput.value) || 1)));
            waitInput.value = selSaver.wait;
            savedWall = selWall;
            applyWallpaper(savedWall);
            settings = { ...selSaver };
            lastActivity = Date.now();
            try {
                localStorage.setItem(WALL_KEY, savedWall);
                localStorage.setItem(SAVER_KEY, JSON.stringify(settings));
            } catch { /* ignore */ }
        };
        mkBtn('OK', () => { apply(); closeWindow(ID); });
        mkBtn('Cancel', () => closeWindow(ID));
        mkBtn('Apply', apply);
        root.appendChild(buttons);

        // ----- preview rendering -----
        function stopMini() {
            if (miniRaf) { cancelAnimationFrame(miniRaf); miniRaf = null; }
            mini = null;
        }

        function sync() {
            Object.keys(panels).forEach(k => {
                panels[k].classList.toggle('active', k === tab);
                btns[k].classList.toggle('active', k === tab);
            });
            [...wallList.children].forEach((li, i) => li.classList.toggle('sel', WALLS[i].name === selWall));
            saverSelect.value = selSaver.name;

            stopMini();
            const showSaver = tab === 'saver' && selSaver.name !== 'None';
            wallDiv.style.display = showSaver ? 'none' : '';
            miniCanvas.style.display = showSaver ? '' : 'none';
            wallDiv.style.background = wallByName(tab === 'saver' ? savedWall : selWall).css;
            if (!showSaver) return;

            const w = miniCanvas.clientWidth || 168;
            const h = miniCanvas.clientHeight || 126;
            miniCanvas.width = w;
            miniCanvas.height = h;
            const ctx = miniCanvas.getContext('2d');
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, w, h);
            mini = makeSaver(selSaver.name, w, h);
            let last = performance.now();
            const loop = (t) => {
                const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
                last = t;
                mini.step(ctx, dt);
                miniRaf = requestAnimationFrame(loop);
            };
            miniRaf = requestAnimationFrame(loop);
        }

        openWindow({
            id: ID,
            title: 'Display Properties',
            icon: XP.icons.display,
            content: root,
            width: 380,
            height: 470,
            resizable: false,
            onClose: stopMini
        });
        sync();   // after mounting, so the preview canvas has a real size
    }

    XP.register(ID, { name: 'Display Properties', icon: XP.icons.display, open });
})();
