// ===== Easter eggs =====
// The triple baka trio: original little SVG chibis (no official art, no lyrics).
// Also: BSOD, matrix rain, explorer "restart". Apps call Eggs.* at run time.

const Eggs = (() => {
    // ---------------------------------------------------------------
    // Chibi SVGs — drawn from scratch, kept deliberately simple
    // ---------------------------------------------------------------
    const chibi = {
        miku: `
            <svg viewBox="0 0 44 62">
                <g class="egg-body">
                    <path d="M8 12 Q4 30 7 46 L12 46 Q10 30 13 14 Z" fill="#3ec6c0"/>
                    <path d="M36 12 Q40 30 37 46 L32 46 Q34 30 31 14 Z" fill="#3ec6c0"/>
                    <rect x="14" y="30" width="16" height="16" rx="3" fill="#dfe5ee" stroke="#5a6478" stroke-width="1"/>
                    <path d="M20 30h4l-1 9h-2z" fill="#3ec6c0"/>
                    <rect x="15" y="46" width="5" height="10" rx="2" fill="#3a3f4d"/>
                    <rect x="24" y="46" width="5" height="10" rx="2" fill="#3a3f4d"/>
                    <circle cx="22" cy="17" r="11" fill="#ffe3d0" stroke="#c99b7d" stroke-width="1"/>
                    <path d="M11 15 Q12 5 22 6 Q32 5 33 15 Q28 10 22 11 Q16 10 11 15 Z" fill="#3ec6c0"/>
                    <circle cx="18" cy="18" r="1.6" fill="#234"/>
                    <circle cx="26" cy="18" r="1.6" fill="#234"/>
                    <path d="M20 23 Q22 24.5 24 23" stroke="#b06a4a" stroke-width="1" fill="none"/>
                    <g class="leek-spin">
                        <rect x="31.6" y="18" width="2.8" height="13" rx="1.4" fill="#f4f7ec" stroke="#9aa77e" stroke-width=".7"/>
                        <path d="M31.6 19 L30 10 L33 16 L34.5 8 L35.5 16 L38 11 L34.4 19 Z" fill="#5fae3f"/>
                    </g>
                </g>
            </svg>`,
        teto: `
            <svg viewBox="0 0 44 62">
                <g class="egg-body">
                    <g fill="#d9455f">
                        <circle cx="8" cy="18" r="4.5"/><circle cx="7" cy="26" r="3.6"/><circle cx="6.4" cy="33" r="2.8"/><circle cx="6" cy="39" r="2"/>
                        <circle cx="36" cy="18" r="4.5"/><circle cx="37" cy="26" r="3.6"/><circle cx="37.6" cy="33" r="2.8"/><circle cx="38" cy="39" r="2"/>
                    </g>
                    <rect x="14" y="30" width="16" height="16" rx="3" fill="#4a3040" stroke="#2c1c26" stroke-width="1"/>
                    <path d="M14 33h16" stroke="#d9455f" stroke-width="1.6"/>
                    <rect x="15" y="46" width="5" height="10" rx="2" fill="#2c1c26"/>
                    <rect x="24" y="46" width="5" height="10" rx="2" fill="#2c1c26"/>
                    <circle cx="22" cy="17" r="11" fill="#ffe3d0" stroke="#c99b7d" stroke-width="1"/>
                    <path d="M11 15 Q12 4 22 5 Q32 4 33 15 Q28 9 22 10 Q16 9 11 15 Z" fill="#d9455f"/>
                    <circle cx="18" cy="18" r="1.6" fill="#412"/>
                    <circle cx="26" cy="18" r="1.6" fill="#412"/>
                    <path d="M19.5 22.5 Q22 25 24.5 22.5" stroke="#b06a4a" stroke-width="1" fill="none"/>
                    <g transform="rotate(-24 33 34)">
                        <rect x="30" y="24" width="5.5" height="20" rx="2.7" fill="#e0b060" stroke="#a87c34" stroke-width=".8"/>
                        <path d="M31 28l3.4 1.4M31 33l3.4 1.4M31 38l3.4 1.4" stroke="#a87c34" stroke-width=".8"/>
                    </g>
                </g>
            </svg>`,
        neru: `
            <svg viewBox="0 0 44 62">
                <g class="egg-body">
                    <path d="M33 10 Q42 16 40 34 L35 34 Q37 20 30 14 Z" fill="#ffc42e"/>
                    <rect x="14" y="30" width="16" height="16" rx="3" fill="#3c4250" stroke="#23272f" stroke-width="1"/>
                    <path d="M20 30h4l-1 8h-2z" fill="#ffc42e"/>
                    <rect x="15" y="46" width="5" height="10" rx="2" fill="#23272f"/>
                    <rect x="24" y="46" width="5" height="10" rx="2" fill="#23272f"/>
                    <circle cx="22" cy="18" r="11" fill="#ffe3d0" stroke="#c99b7d" stroke-width="1"/>
                    <path d="M11 16 Q12 5 22 6 Q32 5 33 16 Q27 11 20 12 Q14 12 11 16 Z" fill="#ffc42e"/>
                    <path d="M16 20h4M24 20h4" stroke="#234" stroke-width="1.6" stroke-linecap="round"/>
                    <path d="M21 24.5h3" stroke="#b06a4a" stroke-width="1"/>
                    <g>
                        <rect x="18" y="33" width="8" height="6" rx="1" fill="#c8ccd4" stroke="#5a6478" stroke-width=".8"/>
                        <rect x="19" y="34" width="6" height="3" fill="#9fe8ff"/>
                        <rect x="18" y="39" width="8" height="5" rx="1" fill="#aab0bc" stroke="#5a6478" stroke-width=".8"/>
                    </g>
                </g>
            </svg>`
    };

    const lines = {
        miku: ['39!', 'Leek power!', 'Do you like leeks?', 'Want to hear a song?', 'Mi-ku-mi-ku!'],
        teto: ['Freshly baked!', 'Baguette break~', 'I am NOT a fake!', 'Drills are aerodynamic.', 'Kasane territory!'],
        neru: ['...', 'k.', 'busy.', '*texting*', 'read 12:04', 'do not disturb.']
    };

    const names = ['miku', 'teto', 'neru'];
    const stage = document.createElement('div');
    stage.className = 'egg-stage';
    document.body.appendChild(stage);

    const active = new Map();   // name -> walker
    let raf = null;
    let lastT = 0;

    function tick(t) {
        raf = null;
        const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
        lastT = t;
        const now = Date.now();
        for (const [name, w] of active) {
            if (now > w.until) { remove(name); continue; }
            if (w.mode === 'walk') {
                w.x += w.dir * w.speed * dt;
                const maxX = window.innerWidth - 48;
                if (w.x < 4) { w.x = 4; w.dir = 1; }
                if (w.x > maxX) { w.x = maxX; w.dir = -1; }
                w.el.classList.toggle('flip', w.dir < 0);
                w.el.style.left = `${w.x}px`;
            }
        }
        if (active.size) raf = requestAnimationFrame(tick);
    }

    function remove(name) {
        const w = active.get(name);
        if (!w) return;
        active.delete(name);
        w.el.remove();
    }

    function spawn(name, mode, until) {
        let w = active.get(name);
        if (w) {
            w.mode = mode;
            w.until = until;
            w.el.classList.toggle('dance', mode === 'dance');
            return;
        }
        const el = document.createElement('div');
        el.className = 'egg-char' + (mode === 'dance' ? ' dance' : '');
        el.innerHTML = chibi[name];
        el.title = name;
        const x = 20 + Math.random() * Math.max(40, window.innerWidth - 120);
        el.style.left = `${x}px`;
        el.addEventListener('click', () => talk(name, el));
        stage.appendChild(el);
        w = { el, x, dir: Math.random() < 0.5 ? -1 : 1, speed: 42 + Math.random() * 26, mode, until };
        active.set(name, w);
        if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    }

    function talk(name, el) {
        el.querySelectorAll('.egg-bubble').forEach(b => b.remove());
        const b = document.createElement('div');
        b.className = 'egg-bubble';
        b.textContent = lines[name][Math.floor(Math.random() * lines[name].length)];
        el.appendChild(b);
        setTimeout(() => b.remove(), 2600);
        const chirp = { miku: [['E6', 0.06], ['A6', 0.09]], teto: [['C5', 0.06], ['F5', 0.09]], neru: [['A4', 0.05]] }[name];
        try { Chip.beep(chirp, 'square', 0.06); } catch { /* audio blocked */ }
        const w = active.get(name);
        if (w && w.mode === 'walk') w.until = Date.now() + 18000;
    }

    // who: 'miku' | 'teto' | 'neru' | 'trio' | 'baka'
    function summon(who) {
        const list = (who === 'trio' || who === 'baka') ? names : [who];
        list.forEach((name, i) => {
            if (!chibi[name]) return;
            setTimeout(() => spawn(name, 'walk', Date.now() + 18000), i * 350);
        });
    }

    // Media Player tells us what is playing; the matching chibi dances.
    const songChar = { leek: ['miku'], baguette: ['teto'], receipts: ['neru'], baka: names };
    window.addEventListener('xp-song', (e) => {
        const who = songChar[e.detail];
        if (who) {
            who.forEach(name => spawn(name, 'dance', Infinity));
        } else {
            for (const [name, w] of active) {
                if (w.mode === 'dance') w.until = Date.now() + 1500;
            }
        }
    });

    // Typing their names on the desktop summons them (not inside text fields).
    let buffer = '';
    document.addEventListener('keydown', (e) => {
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
        buffer = (buffer + e.key.toLowerCase()).slice(-8);
        for (const name of [...names, 'baka']) {
            if (buffer.endsWith(name)) { summon(name); buffer = ''; break; }
        }
    });

    // ---------------------------------------------------------------
    // BSOD — any key or click reboots
    // ---------------------------------------------------------------
    function bsod() {
        if (document.querySelector('.bsod')) return;
        const screen = document.createElement('div');
        screen.className = 'bsod';
        screen.innerHTML = `
            <span class="bsod-title">csabi.zip</span>
            <p>A problem has been detected and the desktop has been shut down to prevent
damage to your vibe.</p>
            <p>BAKA_OVERFLOW_IN_NONPAGED_AREA</p>
            <p>Technical information:</p>
            <p>*** STOP: 0x00000039 (0x00000393, 0x00000040, 0x00000001, 0x00000000)</p>
            <p>Beginning dump of physical leeks...
Physical leek dump complete.</p>
            <p>Press any key or click to restart your computer.</p>`;
        const reboot = () => location.reload();
        screen.addEventListener('click', reboot);
        document.addEventListener('keydown', reboot, { once: true });
        document.body.appendChild(screen);
    }

    // ---------------------------------------------------------------
    // explorer.exe "crash": taskbar + icons vanish, then come back
    // ---------------------------------------------------------------
    function restartExplorer() {
        const taskbar = document.getElementById('taskbar');
        const icons = document.getElementById('icon-container');
        taskbar.style.visibility = 'hidden';
        icons.style.visibility = 'hidden';
        setTimeout(() => {
            taskbar.style.visibility = '';
            icons.style.visibility = '';
        }, 2800);
    }

    // ---------------------------------------------------------------
    // Matrix rain (original canvas effect)
    // ---------------------------------------------------------------
    function matrix() {
        if (document.querySelector('.matrix-canvas')) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'matrix-canvas';
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        document.body.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        const glyphs = 'アイウエオカキクケコサシスセソタチツテト0123456789';
        const size = 16;
        const cols = Math.ceil(canvas.width / size);
        const drops = Array.from({ length: cols }, () => Math.random() * -40);
        let stop = false;
        const close = () => { stop = true; canvas.remove(); document.removeEventListener('keydown', onKey); };
        const onKey = (e) => { if (e.key === 'Escape') close(); };
        canvas.addEventListener('click', close);
        document.addEventListener('keydown', onKey);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const step = () => {
            if (stop) return;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.font = `${size}px monospace`;
            for (let i = 0; i < cols; i++) {
                const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
                ctx.fillStyle = Math.random() < 0.08 ? '#baffba' : '#0f0';
                ctx.fillText(ch, i * size, drops[i] * size);
                if (drops[i] * size > canvas.height && Math.random() > 0.975) drops[i] = 0;
                drops[i]++;
            }
            setTimeout(() => requestAnimationFrame(step), 50);
        };
        step();
    }

    // ---------------------------------------------------------------
    // Birthdays & the Recycle Bin seed
    // ---------------------------------------------------------------
    const today = new Date();
    if (today.getMonth() === 7 && today.getDate() === 31) {
        setTimeout(() => {
            summon('miku');
            Taskbar.balloon('Happy birthday, Miku!', 'August 31 — the leek queen turns another year older.');
        }, 2500);
    }
    if (today.getMonth() === 3 && today.getDate() === 1) {
        setTimeout(() => {
            summon('teto');
            Taskbar.balloon('April Fools!', 'Teto started as an April Fools\' joke in 2008. She stayed.');
        }, 2500);
    }

    try {
        if (!localStorage.getItem('xp-eggs-seeded')) {
            const bin = XP.docs.trash();
            bin.push({
                name: 'neru_phone_backup.txt',
                text: [
                    'NERU PHONE BACKUP (do not read)',
                    '--------------------------------',
                    'Drafts: 4,211',
                    'Sent:   3',
                    '',
                    'Sent messages:',
                    '  1. "k"',
                    '  2. "..."',
                    '  3. "busy"',
                    '',
                    'Unsent draft #4212:',
                    '  "maybe i will reply tomorrow"',
                    '',
                    'Battery: 3% (she never charges it)'
                ].join('\r\n'),
                deleted: Date.now()
            });
            XP.docs._saveTrash(bin);
            localStorage.setItem('xp-eggs-seeded', '1');
        }
    } catch { /* storage unavailable */ }

    return { summon, bsod, restartExplorer, matrix };
})();
