// ===== Date and Time Properties =====
// Analog XP-style clock + digital readout beside a month calendar.
// Marks the trio's special days: Aug 31 (Miku) and Apr 1 (Teto).

(() => {
    const ID = 'datetime';
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    // month index -> day -> marker
    const SPECIAL = {
        '7-31': { color: '#3ec6c0', label: "Miku's birthday" },
        '3-1': { color: '#d9455f', label: 'Teto day' }
    };

    let st = null;   // { timer, year, month, canvas, digital, dateLine, calTitle, calGrid }

    // ---------------------------------------------------------------
    // Analog clock
    // ---------------------------------------------------------------
    function drawClock(now) {
        const canvas = st.canvas;
        const size = 150;
        const dpr = window.devicePixelRatio || 1;
        if (canvas.width !== size * dpr) {
            canvas.width = size * dpr;
            canvas.height = size * dpr;
        }
        const g = canvas.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, size, size);
        const cx = size / 2, cy = size / 2, r = size / 2 - 4;

        // rim + white face
        const rim = g.createLinearGradient(0, 0, size, size);
        rim.addColorStop(0, '#9db8e0');
        rim.addColorStop(0.5, '#3b5ca8');
        rim.addColorStop(1, '#1e3a70');
        g.fillStyle = rim;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(cx, cy, r - 4, 0, Math.PI * 2);
        g.fill();

        // tick marks
        for (let i = 0; i < 12; i++) {
            const a = i / 12 * Math.PI * 2;
            const major = i % 3 === 0;
            const r1 = r - (major ? 13 : 9), r2 = r - 6;
            g.strokeStyle = major ? '#1c3d73' : '#7d94bd';
            g.lineWidth = major ? 2.5 : 1.5;
            g.beginPath();
            g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
            g.lineTo(cx + Math.sin(a) * r2, cy - Math.cos(a) * r2);
            g.stroke();
        }

        const hand = (angle, len, width, color) => {
            g.strokeStyle = color;
            g.lineWidth = width;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(cx - Math.sin(angle) * 8, cy + Math.cos(angle) * 8);
            g.lineTo(cx + Math.sin(angle) * len, cy - Math.cos(angle) * len);
            g.stroke();
        };
        const s = now.getSeconds();
        const m = now.getMinutes() + s / 60;
        const h = (now.getHours() % 12) + m / 60;
        hand(h / 12 * Math.PI * 2, r * 0.48, 4, '#1c3d73');
        hand(m / 60 * Math.PI * 2, r * 0.72, 3, '#1c3d73');
        hand(s / 60 * Math.PI * 2, r * 0.8, 1.2, '#c42b1c');

        g.fillStyle = '#1c3d73';
        g.beginPath();
        g.arc(cx, cy, 3.5, 0, Math.PI * 2);
        g.fill();
        g.lineCap = 'butt';
    }

    function tick() {
        const now = new Date();
        drawClock(now);
        const pad = (n) => String(n).padStart(2, '0');
        st.digital.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        st.dateLine.textContent = now.toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    }

    // ---------------------------------------------------------------
    // Calendar
    // ---------------------------------------------------------------
    function renderCalendar() {
        st.calTitle.textContent = `${MONTHS[st.month]} ${st.year}`;
        const grid = st.calGrid;
        grid.replaceChildren();
        WEEKDAYS.forEach(w => {
            const cell = document.createElement('div');
            cell.className = 'dt-wd';
            cell.textContent = w;
            grid.appendChild(cell);
        });
        const today = new Date();
        const first = new Date(st.year, st.month, 1).getDay();
        const days = new Date(st.year, st.month + 1, 0).getDate();
        for (let i = 0; i < first; i++) {
            grid.appendChild(document.createElement('div'));
        }
        for (let d = 1; d <= days; d++) {
            const cell = document.createElement('div');
            cell.className = 'dt-day';
            cell.textContent = d;
            if (d === today.getDate() && st.month === today.getMonth() && st.year === today.getFullYear()) {
                cell.classList.add('today');
            }
            const special = SPECIAL[`${st.month}-${d}`];
            if (special) {
                cell.title = special.label;
                const dot = document.createElement('span');
                dot.className = 'dt-dot';
                dot.style.background = special.color;
                cell.appendChild(dot);
            }
            grid.appendChild(cell);
        }
    }

    function navMonth(dir) {
        st.month += dir;
        if (st.month < 0) { st.month = 11; st.year--; }
        if (st.month > 11) { st.month = 0; st.year++; }
        renderCalendar();
    }

    // ---------------------------------------------------------------
    // Window
    // ---------------------------------------------------------------
    function cleanup() {
        if (!st) return;
        clearInterval(st.timer);
        st = null;
    }

    function build() {
        const root = document.createElement('div');
        root.className = 'dt';

        const main = document.createElement('div');
        main.className = 'dt-main';

        const clockBox = document.createElement('div');
        clockBox.className = 'dt-clockbox';
        const canvas = document.createElement('canvas');
        canvas.className = 'dt-face';
        const digital = document.createElement('div');
        digital.className = 'dt-digital';
        const dateLine = document.createElement('div');
        dateLine.className = 'dt-date';
        clockBox.append(canvas, digital, dateLine);

        const cal = document.createElement('div');
        cal.className = 'dt-cal';
        const head = document.createElement('div');
        head.className = 'dt-cal-head';
        const mkNav = (glyph, label, dir) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'dt-nav';
            b.textContent = glyph;
            b.title = label;
            b.setAttribute('aria-label', label);
            b.addEventListener('click', () => navMonth(dir));
            return b;
        };
        const calTitle = document.createElement('span');
        calTitle.className = 'dt-cal-title';
        head.append(mkNav('◀', 'Previous month', -1), calTitle, mkNav('▶', 'Next month', 1));
        const calGrid = document.createElement('div');
        calGrid.className = 'dt-grid';
        cal.append(head, calGrid);

        main.append(clockBox, cal);

        const buttons = document.createElement('div');
        buttons.className = 'dt-buttons';
        const ok = document.createElement('button');
        ok.type = 'button';
        ok.className = 'xp-btn';
        ok.textContent = 'OK';
        ok.addEventListener('click', () => closeWindow(ID));
        buttons.appendChild(ok);

        root.append(main, buttons);

        const now = new Date();
        st = {
            timer: 0,
            year: now.getFullYear(),
            month: now.getMonth(),
            canvas, digital, dateLine, calTitle, calGrid
        };

        const entry = openWindow({
            id: ID,
            title: 'Date and Time Properties',
            icon: XP.icons.clock,
            content: root,
            width: 420,
            height: 300,
            resizable: false,
            onClose: cleanup
        });
        renderCalendar();
        tick();
        XP.autoSize(entry);
        st.timer = setInterval(tick, 1000);
    }

    function open() {
        if (openWindows.has(ID)) {
            focusWindow(ID);
            return;
        }
        build();
    }

    XP.register(ID, { name: 'Date and Time Properties', icon: XP.icons.clock, open });
})();
