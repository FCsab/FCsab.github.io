// ===== Windows Task Manager =====
// Applications / Processes / Performance. Ending the wrong process has
// consequences (see eggs.js). All timers are cleaned up on close.

(() => {
    const ID = 'taskmgr';
    const HIST = 60;

    // window id -> image name (explorer windows share explorer.exe)
    const EXE = {
        notepad: 'notepad.exe',
        mediaplayer: 'wmplayer.exe',
        paint: 'mspaint.exe',
        minesweeper: 'winmine.exe',
        solitaire: 'sol.exe',
        calculator: 'calc.exe',
        cmd: 'cmd.exe',
        ie: 'iexplore.exe',
        messenger: 'msmsgs.exe',
        taskmgr: 'taskmgr.exe',
        snake: 'snake.exe',
        japanese: 'iexplore.exe',
        charmap: 'charmap.exe',
        display: 'rundll32.exe',
        help: 'helpctr.exe',
        run: 'rundll32.exe',
        clock: 'timedate.cpl',
        about: 'rundll32.exe'
    };

    const exeFor = (id) => EXE[id] || (/^explorer/.test(id) ? 'explorer.exe' : `${id}.exe`);

    // fake system processes: [name, mem base in K, critical?]
    const SYSTEM = [
        ['System Idle Process', 16],
        ['System', 236],
        ['smss.exe', 388],
        ['csrss.exe', 3940, true],
        ['winlogon.exe', 2412, true],
        ['explorer.exe', 12840],
        ['svchost.exe', 4904],
        ['svchost.exe', 3608],
        ['svchost.exe', 2976],
        ['lsass.exe', 1204],
        ['spoolsv.exe', 3120],
        ['alg.exe', 1068]
    ];

    const APP_MEM = {
        'notepad.exe': 2344, 'wmplayer.exe': 14208, 'mspaint.exe': 6032,
        'winmine.exe': 1892, 'sol.exe': 3456, 'calc.exe': 1608,
        'cmd.exe': 1440, 'iexplore.exe': 18344, 'msmsgs.exe': 8120,
        'taskmgr.exe': 3939, 'snake.exe': 2039, 'explorer.exe': 12840,
        'charmap.exe': 2160, 'helpctr.exe': 9216, 'rundll32.exe': 3120,
        'timedate.cpl': 2680
    };

    const fmtK = (n) => `${Math.round(n).toLocaleString('en-US')} K`;

    function open() {
        if (openWindows.has(ID)) { focusWindow(ID); return; }
        const root = document.createElement('div');
        root.className = 'tm-root';

        let tab = 'apps';
        let appSel = null;          // window id
        let procSel = null;         // row key
        let explorerHiddenUntil = 0;
        let timer = null;
        let rows = [];
        let cpuUsage = 2;
        let pfUsage = 39;
        const cpuHist = new Array(HIST).fill(0);
        const pfHist = new Array(HIST).fill(0);

        // ----- menu bar -----
        root.appendChild(XP.menuBar([
            {
                label: 'File', items: [
                    { label: 'New Task (Run...)', action: () => XP.launch('run') },
                    { sep: true },
                    { label: 'Exit', action: () => closeWindow(ID) }
                ]
            },
            {
                label: 'Options', items: [
                    { label: 'Always On Top', checked: () => true, action: () => { /* decorative */ } }
                ]
            },
            {
                label: 'View', items: [
                    { label: 'Refresh Now', shortcut: 'F5', action: () => refresh() }
                ]
            }
        ]));

        // ----- tab strip -----
        const strip = document.createElement('div');
        strip.className = 'tm-tabs';
        const panels = {};
        const tabBtns = {};
        const setTab = (name) => {
            tab = name;
            Object.keys(panels).forEach(k => {
                panels[k].classList.toggle('active', k === name);
                tabBtns[k].classList.toggle('active', k === name);
            });
            if (name === 'perf') drawGraphs();
        };
        [['apps', 'Applications'], ['proc', 'Processes'], ['perf', 'Performance']].forEach(([key, label]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'tm-tab';
            b.textContent = label;
            b.addEventListener('click', () => setTab(key));
            strip.appendChild(b);
            tabBtns[key] = b;
            const p = document.createElement('div');
            p.className = 'tm-panel';
            panels[key] = p;
        });
        root.appendChild(strip);
        Object.values(panels).forEach(p => root.appendChild(p));

        // ----- Applications tab -----
        const appList = document.createElement('div');
        appList.className = 'tm-list';
        appList.innerHTML = '<table><thead><tr><th>Task</th><th>Status</th></tr></thead><tbody></tbody></table>';
        panels.apps.appendChild(appList);
        const appBody = appList.querySelector('tbody');

        const appButtons = document.createElement('div');
        appButtons.className = 'tm-buttons';
        const mkBtn = (label, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'xp-btn';
            b.textContent = label;
            b.addEventListener('click', fn);
            appButtons.appendChild(b);
            return b;
        };
        const endTaskBtn = mkBtn('End Task', () => { if (appSel) closeWindow(appSel); });
        const switchBtn = mkBtn('Switch To', () => { if (appSel) focusWindow(appSel); });
        mkBtn('New Task...', () => XP.launch('run'));
        panels.apps.appendChild(appButtons);

        // ----- Processes tab -----
        const procList = document.createElement('div');
        procList.className = 'tm-list';
        procList.innerHTML = '<table><thead><tr><th>Image Name</th><th class="tm-num">CPU</th><th class="tm-num">Mem Usage</th></tr></thead><tbody></tbody></table>';
        panels.proc.appendChild(procList);
        const procBody = procList.querySelector('tbody');

        const procButtons = document.createElement('div');
        procButtons.className = 'tm-buttons';
        const endProcBtn = document.createElement('button');
        endProcBtn.type = 'button';
        endProcBtn.className = 'xp-btn';
        endProcBtn.textContent = 'End Process';
        endProcBtn.addEventListener('click', endProcess);
        procButtons.appendChild(endProcBtn);
        panels.proc.appendChild(procButtons);

        // ----- Performance tab -----
        panels.perf.classList.add('tm-perf');
        panels.perf.innerHTML = `
            <div class="tm-graphrow">
                <div class="tm-graph"><label>CPU Usage</label><canvas data-g="cpu"></canvas></div>
                <div class="tm-graph"><label>CPU Usage History</label><canvas data-g="hist"></canvas></div>
            </div>
            <div class="tm-graphrow">
                <div class="tm-graph"><label>PF Usage</label><div class="tm-pf"><div class="tm-pf-fill"></div></div></div>
                <div class="tm-graph"><label>Page File Usage History</label><canvas data-g="pf"></canvas></div>
            </div>
            <div class="tm-totals">
                <div class="tm-totalbox"><h4>Totals</h4>
                    <div class="tm-row"><span>Handles</span><b data-t="handles">0</b></div>
                    <div class="tm-row"><span>Threads</span><b data-t="threads">0</b></div>
                    <div class="tm-row"><span>Processes</span><b data-t="procs">0</b></div>
                </div>
                <div class="tm-totalbox"><h4>Commit Charge (K)</h4>
                    <div class="tm-row"><span>Total</span><b data-t="total">0</b></div>
                    <div class="tm-row"><span>Limit</span><b>524,288</b></div>
                    <div class="tm-row"><span>Peak</span><b data-t="peak">0</b></div>
                </div>
                <div class="tm-totalbox"><h4>Physical Memory (K)</h4>
                    <div class="tm-row"><span>Total</span><b>524,288</b></div>
                    <div class="tm-row"><span>Available</span><b data-t="avail">0</b></div>
                    <div class="tm-row"><span>System Cache</span><b data-t="cache">0</b></div>
                </div>
            </div>`;
        const cpuCanvas = panels.perf.querySelector('[data-g="cpu"]');
        const histCanvas = panels.perf.querySelector('[data-g="hist"]');
        const pfCanvas = panels.perf.querySelector('[data-g="pf"]');
        const pfFill = panels.perf.querySelector('.tm-pf-fill');
        const tot = (name) => panels.perf.querySelector(`[data-t="${name}"]`);

        // ----- status bar -----
        const status = document.createElement('div');
        status.className = 'xp-statusbar';
        status.innerHTML = '<span data-s="procs">Processes: 0</span><span data-s="cpu">CPU Usage: 0%</span><span class="grow" data-s="commit">Commit Charge: 39M / 512M</span>';
        root.appendChild(status);

        // ----- data -----
        function buildRows() {
            const list = [];
            SYSTEM.forEach(([name, mem, critical], i) => {
                if (name === 'explorer.exe' && Date.now() < explorerHiddenUntil) return;
                list.push({
                    key: `sys-${i}`, name, critical,
                    cpu: name === 'System Idle Process' ? 0 : (Math.random() < 0.15 ? 1 + Math.floor(Math.random() * 2) : 0),
                    mem: mem * (0.97 + Math.random() * 0.06)
                });
            });
            const seen = new Set(list.map(r => r.name));
            openWindows.forEach((entry, id) => {
                const name = exeFor(id);
                if (name === 'explorer.exe') {
                    if (Date.now() < explorerHiddenUntil) return;
                    if (seen.has(name)) return;   // one explorer.exe row is enough
                }
                seen.add(name);
                list.push({
                    key: `app-${id}`, name, winId: id,
                    cpu: Math.random() < 0.25 ? 1 + Math.floor(Math.random() * 3) : 0,
                    mem: (APP_MEM[name] || 3000) * (0.97 + Math.random() * 0.06)
                });
            });
            const busy = list.reduce((s, r) => s + r.cpu, 0);
            const idle = list.find(r => r.name === 'System Idle Process');
            if (idle) idle.cpu = Math.max(90, Math.min(99, 100 - busy));
            cpuUsage = 100 - (idle ? idle.cpu : 95);
            pfUsage = 37 + Math.random() * 6;
            return list;
        }

        function refresh() {
            rows = buildRows();

            // Applications
            appBody.replaceChildren();
            let appSelFound = false;
            openWindows.forEach((entry, id) => {
                const tr = document.createElement('tr');
                const title = entry.win.querySelector('.xp-title');
                const tdTask = document.createElement('td');
                tdTask.textContent = title ? title.textContent : id;
                const tdStatus = document.createElement('td');
                tdStatus.textContent = 'Running';
                tr.append(tdTask, tdStatus);
                if (id === appSel) { tr.classList.add('sel'); appSelFound = true; }
                tr.addEventListener('click', () => { appSel = id; refresh(); });
                tr.addEventListener('dblclick', () => focusWindow(id));
                appBody.appendChild(tr);
            });
            if (!appSelFound) appSel = null;
            endTaskBtn.disabled = !appSel;
            switchBtn.disabled = !appSel;

            // Processes
            procBody.replaceChildren();
            let procSelFound = false;
            rows.forEach(r => {
                const tr = document.createElement('tr');
                const tdName = document.createElement('td');
                tdName.textContent = r.name;
                const tdCpu = document.createElement('td');
                tdCpu.className = 'tm-num';
                tdCpu.textContent = String(r.cpu).padStart(2, '0');
                const tdMem = document.createElement('td');
                tdMem.className = 'tm-num';
                tdMem.textContent = fmtK(r.mem);
                tr.append(tdName, tdCpu, tdMem);
                if (r.key === procSel) { tr.classList.add('sel'); procSelFound = true; }
                tr.addEventListener('click', () => { procSel = r.key; refresh(); });
                procBody.appendChild(tr);
            });
            if (!procSelFound) procSel = null;
            endProcBtn.disabled = !procSel;

            // Performance
            cpuHist.push(cpuUsage); cpuHist.shift();
            pfHist.push(pfUsage / 512 * 100); pfHist.shift();
            pfFill.style.width = `${(pfUsage / 512 * 100).toFixed(1)}%`;
            tot('procs').textContent = rows.length;
            tot('handles').textContent = (3900 + Math.floor(Math.random() * 90)).toLocaleString('en-US');
            tot('threads').textContent = 380 + Math.floor(Math.random() * 30);
            tot('total').textContent = Math.round(pfUsage * 1024).toLocaleString('en-US');
            tot('peak').textContent = (40100 + Math.floor(Math.random() * 300)).toLocaleString('en-US');
            tot('avail').textContent = (290000 + Math.floor(Math.random() * 9000)).toLocaleString('en-US');
            tot('cache').textContent = (39000 + Math.floor(Math.random() * 900)).toLocaleString('en-US');
            drawGraphs();

            // Status bar
            status.querySelector('[data-s="procs"]').textContent = `Processes: ${rows.length}`;
            status.querySelector('[data-s="cpu"]').textContent = `CPU Usage: ${cpuUsage}%`;
            status.querySelector('[data-s="commit"]').textContent = `Commit Charge: ${Math.round(pfUsage)}M / 512M`;
        }

        function drawGraph(canvas, hist, max) {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            if (!w || !h) return;
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#0d3d0d';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = 0.5; x < w; x += 12) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
            for (let y = 0.5; y < h; y += h / 4) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
            ctx.stroke();
            ctx.strokeStyle = '#2ee82e';
            ctx.beginPath();
            hist.forEach((v, i) => {
                const x = i * (w / (HIST - 1));
                const y = h - 1 - (Math.min(v, max) / max) * (h - 2);
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            });
            ctx.stroke();
        }

        function drawGraphs() {
            drawGraph(cpuCanvas, cpuHist, 100);
            drawGraph(histCanvas, cpuHist, 100);
            drawGraph(pfCanvas, pfHist, 100);
        }

        async function endProcess() {
            const r = rows.find(x => x.key === procSel);
            if (!r) return;
            if (r.critical) {
                const answer = await XP.messageBox('Windows Task Manager',
                    'WARNING: Terminating this process will cause the system to become unstable. Continue?',
                    { icon: 'warn', buttons: ['Yes', 'No'] });
                if (answer === 'Yes') Eggs.bsod();
                return;
            }
            if (r.name === 'explorer.exe') {
                Eggs.restartExplorer();
                explorerHiddenUntil = Date.now() + 3000;
                procSel = null;
                refresh();
                return;
            }
            if (r.winId) {
                closeWindow(r.winId);
                procSel = null;
                refresh();
                return;
            }
            if (r.name === 'System Idle Process' || r.name === 'System') {
                XP.messageBox('Windows Task Manager',
                    'This is a critical system process. Task Manager cannot end this process.',
                    { icon: 'error' });
                return;
            }
            XP.messageBox('Windows Task Manager', `Unable to terminate process.\nAccess is denied.`, { icon: 'error' });
        }

        root.addEventListener('keydown', (e) => { if (e.key === 'F5') { e.preventDefault(); refresh(); } });

        setTab('apps');
        refresh();
        timer = setInterval(refresh, 1000);

        openWindow({
            id: ID,
            title: 'Windows Task Manager',
            icon: XP.icons.taskmgr,
            content: root,
            width: 440,
            height: 500,
            onClose: () => {
                if (timer) { clearInterval(timer); timer = null; }
            }
        });
    }

    XP.register(ID, { name: 'Task Manager', icon: XP.icons.taskmgr, open });
})();
