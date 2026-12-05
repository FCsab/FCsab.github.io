// ===== Windows Explorer — My Computer, My Documents, Recycle Bin =====
// One window factory, three registered programs. Loaded before main/script.js;
// openWindow/closeWindow are only called at run time (inside open handlers).

(() => {
    // ---------------------------------------------------------------
    // Virtual filesystem (paths are plain strings)
    // ---------------------------------------------------------------
    const PARENT = {
        'C:\\': 'My Computer',
        'D:\\': 'My Computer',
        'My Documents': 'My Computer',
        'Recycle Bin': 'My Computer',
        'C:\\Program Files': 'C:\\',
        'C:\\WINDOWS': 'C:\\',
        'C:\\Documents and Settings': 'C:\\',
        'C:\\WINDOWS\\system32': 'C:\\WINDOWS',
        'C:\\Documents and Settings\\csabi': 'C:\\Documents and Settings'
    };

    // lowercase, slash-normalized, no trailing backslash -> canonical path
    const ALIASES = {
        'my computer': 'My Computer',
        'my documents': 'My Documents',
        'recycle bin': 'Recycle Bin',
        'c:': 'C:\\',
        'd:': 'D:\\',
        'c:\\program files': 'C:\\Program Files',
        'c:\\windows': 'C:\\WINDOWS',
        'c:\\windows\\system32': 'C:\\WINDOWS\\system32',
        'c:\\documents and settings': 'C:\\Documents and Settings',
        'c:\\documents and settings\\csabi': 'C:\\Documents and Settings\\csabi'
    };

    const TITLES = { 'C:\\': 'Local Disk (C:)', 'D:\\': 'BAKA_X3 (D:)' };
    const titleFor = (path) => TITLES[path] || path;

    function resolvePath(input) {
        if (typeof input !== 'string') return null;
        const key = input.trim().replace(/\//g, '\\').replace(/\\+/g, '\\').replace(/\\+$/, '').toLowerCase();
        return ALIASES[key] || null;
    }

    function pathIcon(path) {
        if (path === 'My Computer') return XP.icons.computer;
        if (path === 'My Documents') return XP.icons.mydocs;
        if (path === 'Recycle Bin') return XP.docs.trash().length ? XP.icons.recycleFull : XP.icons.recycle;
        if (path === 'C:\\') return XP.icons.disk;
        if (path === 'D:\\') return XP.icons.cd;
        return XP.icons.folder;
    }

    // Original little configuration files (shown in a message box, never written to docs)
    const WIN_INI = [
        '[windows]', 'load=', 'run=', 'NullPort=None', '',
        '[Desktop]', 'Wallpaper=bliss.bmp', 'TileWallpaper=0', '',
        '[intl]', 'sCountry=Hungary', 'iCountry=36'
    ].join('\r\n');

    const SYSTEM_INI = [
        '[boot]', 'shell=Explorer.exe', 'system.drv=system.drv', '',
        '[386Enh]', 'device=*vcd', 'LocalLoadHigh=1'
    ].join('\r\n');

    const DLLS = [
        { name: 'kernel32.dll', info: 'This file is protected by Windows File Protection.' },
        { name: 'user32.dll', info: 'This file is protected by Windows File Protection.' },
        { name: 'gdi32.dll', info: 'This file is protected by Windows File Protection.' },
        { name: 'shell32.dll', info: 'This file is protected by Windows File Protection.' },
        { name: 'leek32.dll', info: 'leek32.dll\n\nDescription: Leek Spin Helper Library\nCompany: csabi.zip\nSize: 39,390 bytes\nVersion: 3.9.0.0' },
        { name: 'baka3.dll', info: 'baka3.dll\n\nDescription: Triple Baka Runtime\nCompany: csabi.zip\nSize: 401 bytes\nVersion: 3.3.3.3' }
    ];

    // ---------------------------------------------------------------
    // Folder contents. Entries: { name, icon, type, details?, open(), kind?, index? }
    // Section headers: { section: '...' }. `nav` navigates the owning window.
    // ---------------------------------------------------------------
    function entriesFor(path, nav) {
        const folder = (name, target, icon) => ({
            name, icon: icon || XP.icons.folder, type: 'File Folder', open: () => nav(target)
        });

        switch (path) {
            case 'My Computer':
                return [
                    { section: 'Files Stored on This Computer' },
                    { name: 'My Documents', icon: XP.icons.mydocs, type: 'File Folder', open: () => nav('My Documents') },
                    { section: 'Hard Disk Drives' },
                    {
                        name: 'Local Disk (C:)', icon: XP.icons.disk, type: 'Local Disk',
                        details: 'Free Space: 1.39 GB\nTotal Size: 9.99 GB', open: () => nav('C:\\')
                    },
                    { section: 'Devices with Removable Storage' },
                    {
                        name: 'BAKA_X3 (D:)', icon: XP.icons.cd, type: 'CD Drive',
                        details: 'BAKA_X3\nAudio CD', open: () => nav('D:\\')
                    },
                    { section: 'Other Places' },
                    { name: 'Control Panel', icon: XP.icons.display, type: 'System Folder', open: () => XP.launch('display') }
                ];

            case 'C:\\':
                return [
                    folder('Program Files', 'C:\\Program Files'),
                    folder('WINDOWS', 'C:\\WINDOWS'),
                    folder('Documents and Settings', 'C:\\Documents and Settings')
                ];

            case 'C:\\Program Files': {
                const list = Object.keys(XP.programs)
                    .sort((a, b) => XP.programs[a].name.localeCompare(XP.programs[b].name))
                    .map(id => ({
                        name: XP.programs[id].name,
                        icon: XP.programs[id].icon || XP.icons.exe,
                        type: 'Application',
                        open: () => XP.launch(id)
                    }));
                if (!list.some(e => e.name === 'Internet Explorer')) {
                    list.push({
                        name: 'Internet Explorer', icon: XP.icons.ie, type: 'File Folder',
                        open: () => {
                            if (XP.programs.iexplore) XP.launch('iexplore');
                            else XP.messageBox('Internet Explorer', 'Internet Explorer is not installed on this computer.', { icon: 'warn' });
                        }
                    });
                }
                return list;
            }

            case 'C:\\WINDOWS':
                return [
                    folder('system32', 'C:\\WINDOWS\\system32'),
                    { name: 'win.ini', icon: XP.icons.file, type: 'Configuration Settings', open: () => XP.messageBox('win.ini', WIN_INI) },
                    { name: 'system.ini', icon: XP.icons.file, type: 'Configuration Settings', open: () => XP.messageBox('system.ini', SYSTEM_INI) }
                ];

            case 'C:\\WINDOWS\\system32':
                return DLLS.map(d => ({
                    name: d.name, icon: XP.icons.dll, type: 'Application Extension',
                    open: () => XP.messageBox(d.name, d.info)
                }));

            case 'C:\\Documents and Settings':
                return [folder('csabi', 'C:\\Documents and Settings\\csabi')];

            case 'C:\\Documents and Settings\\csabi':
                return [{ name: 'My Documents', icon: XP.icons.mydocs, type: 'File Folder', open: () => nav('My Documents') }];

            case 'D:\\':
                return Chip.songs.map((song, i) => ({
                    name: `${String(i + 1).padStart(2, '0')} ${song.title}.cda`,
                    icon: XP.icons.cd, type: 'CD Audio Track',
                    details: `${song.title}\n${song.artist}`,
                    open: () => XP.launch('wmplayer', song.id)
                }));

            case 'My Documents':
                return XP.docs.list().map(name => ({
                    name, icon: XP.icons.txt, type: 'Text Document', kind: 'doc',
                    open: () => XP.launch('notepad', name)
                }));

            case 'Recycle Bin':
                return XP.docs.trash().map((item, index) => ({
                    name: item.name, icon: XP.icons.txt, type: 'Text Document', kind: 'bin', index,
                    details: `Deleted: ${new Date(item.deleted).toLocaleString()}`,
                    open: () => showProperties({ name: item.name, kind: 'bin', index })
                }));

            default:
                return [];
        }
    }

    // ---------------------------------------------------------------
    // Shared file operations
    // ---------------------------------------------------------------
    function showProperties(entry) {
        let text;
        if (entry.kind === 'doc') {
            const size = new Blob([XP.docs.read(entry.name) || '']).size;
            text = `${entry.name}\n\nType of file: Text Document\nSize: ${size} bytes\nLocation: My Documents`;
        } else if (entry.kind === 'bin') {
            const item = XP.docs.trash()[entry.index];
            if (!item) return;
            text = `${item.name}\n\nType of file: Text Document\nSize: ${new Blob([item.text]).size} bytes\nLocation: Recycle Bin\nDeleted: ${new Date(item.deleted).toLocaleString()}`;
        } else {
            text = `${entry.name}\n\nType: ${entry.type || 'File'}${entry.details ? '\n' + entry.details : ''}`;
        }
        XP.messageBox(`${entry.name} Properties`, text);
    }

    async function renameDoc(name) {
        const to = await XP.prompt('Rename', 'New name:', name);
        if (!to || to === name) return;
        if (!XP.docs.rename(name, to)) {
            XP.messageBox('Rename', `Cannot rename ${name}: a file with that name already exists.`, { icon: 'error' });
        }
    }

    async function deleteDoc(name) {
        const ok = await XP.messageBox('Confirm Delete File',
            `Are you sure you want to send '${name}' to the Recycle Bin?`,
            { icon: 'question', buttons: ['Yes', 'No'] });
        if (ok === 'Yes') XP.docs.remove(name);
    }

    async function newDoc(selectAfter) {
        const name = await XP.prompt('New Text File', 'File name:', 'New Text File.txt');
        if (!name) return;
        if (/[\\/:*?"<>|]/.test(name)) {
            XP.messageBox('New Text File', 'A file name can\'t contain any of the following characters:\n\\ / : * ? " < > |', { icon: 'error' });
            return;
        }
        if (XP.docs.exists(name)) {
            XP.messageBox('New Text File', `${name} already exists. Choose another name.`, { icon: 'error' });
            return;
        }
        XP.docs.write(name, '');
        if (selectAfter) selectAfter(name);
    }

    async function deleteBinItem(entry) {
        const ok = await XP.messageBox('Confirm Delete File',
            `Are you sure you want to permanently delete '${entry.name}'?`,
            { icon: 'question', buttons: ['Yes', 'No'] });
        if (ok === 'Yes') XP.docs.emptyTrash(entry.index);
    }

    async function emptyBin() {
        const ok = await XP.messageBox('Confirm Delete Multiple Items',
            'Are you sure you want to permanently delete all items in the Recycle Bin?',
            { icon: 'question', buttons: ['Yes', 'No'] });
        if (ok === 'Yes') XP.docs.emptyTrash();
    }

    function restoreAll() {
        while (XP.docs.trash().length) XP.docs.restore(0);
    }

    function menuFor(entry) {
        if (entry.kind === 'doc') {
            return [
                { label: 'Open', bold: true, action: () => entry.open() },
                { sep: true },
                { label: 'Rename', action: () => renameDoc(entry.name) },
                { label: 'Delete', action: () => deleteDoc(entry.name) },
                { sep: true },
                { label: 'Properties', action: () => showProperties(entry) }
            ];
        }
        if (entry.kind === 'bin') {
            return [
                { label: 'Restore', bold: true, action: () => XP.docs.restore(entry.index) },
                { label: 'Delete', action: () => deleteBinItem(entry) },
                { sep: true },
                { label: 'Properties', action: () => showProperties(entry) }
            ];
        }
        return [
            { label: 'Open', bold: true, action: () => entry.open() },
            { sep: true },
            { label: 'Properties', action: () => showProperties(entry) }
        ];
    }

    // ---------------------------------------------------------------
    // Toolbar arrow SVGs (drawn from scratch)
    // ---------------------------------------------------------------
    const ARROW = {
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4.5 3.5 12l7 7.5v-4.8h3.8c3 0 5.2 1.3 6.7 3.8-.4-6.2-3.7-9.3-10.5-9.3z" fill="#43a047" stroke="#1d6b1d" stroke-width="1" stroke-linejoin="round"/></svg>',
        forward: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.5 20.5 12l-7 7.5v-4.8H9.7c-3 0-5.2 1.3-6.7 3.8.4-6.2 3.7-9.3 10.5-9.3z" fill="#43a047" stroke="#1d6b1d" stroke-width="1" stroke-linejoin="round"/></svg>',
        up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 4.5 12h4.3v8h6.4v-8h4.3z" fill="#43a047" stroke="#1d6b1d" stroke-width="1" stroke-linejoin="round"/></svg>',
        go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h11M12 6l6 6-6 6" fill="none" stroke="#2f9a3a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    // ---------------------------------------------------------------
    // The one window factory
    // ---------------------------------------------------------------
    const instances = {};

    function createExplorer(id, startPath) {
        const state = { path: null, history: [], hindex: -1, selected: null, entries: [] };
        let closed = false;
        let winEntry = null;
        let paneVisible = true;
        let statusVisible = true;

        // --- skeleton ---
        const root = document.createElement('div');
        root.className = 'ex-root';

        const toolbar = document.createElement('div');
        toolbar.className = 'ex-toolbar';

        const addrRow = document.createElement('div');
        addrRow.className = 'ex-addrrow';

        const main = document.createElement('div');
        main.className = 'ex-main';
        const pane = document.createElement('div');
        pane.className = 'ex-pane';
        const view = document.createElement('div');
        view.className = 'ex-view';
        view.tabIndex = 0;
        main.append(pane, view);

        const status = document.createElement('div');
        status.className = 'xp-statusbar ex-status';
        const statusCount = document.createElement('span');
        statusCount.className = 'grow';
        const statusSel = document.createElement('span');
        const statusLoc = document.createElement('span');
        status.append(statusCount, statusSel, statusLoc);

        root.append(toolbar, addrRow, main, status);

        // --- navigation ---
        function navigate(path, push = true) {
            if (closed) return;
            if (push) {
                state.history = state.history.slice(0, state.hindex + 1);
                state.history.push(path);
                state.hindex = state.history.length - 1;
            }
            state.path = path;
            render();
        }

        function navButton(label, svg, onClick) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'ex-navbtn';
            b.innerHTML = svg;
            const s = document.createElement('span');
            s.textContent = label;
            b.appendChild(s);
            b.addEventListener('click', onClick);
            toolbar.appendChild(b);
            return b;
        }

        const backBtn = navButton('Back', ARROW.back, () => {
            if (state.hindex > 0) navigate(state.history[--state.hindex], false);
        });
        const fwdBtn = navButton('Forward', ARROW.forward, () => {
            if (state.hindex < state.history.length - 1) navigate(state.history[++state.hindex], false);
        });
        const upBtn = navButton('Up', ARROW.up, () => {
            const parent = PARENT[state.path];
            if (parent) navigate(parent);
        });
        const sep = document.createElement('span');
        sep.className = 'ex-sep';
        toolbar.appendChild(sep);

        // --- address bar ---
        const addrLabel = document.createElement('span');
        addrLabel.className = 'ex-addrlabel';
        addrLabel.textContent = 'Address';
        const addrWrap = document.createElement('div');
        addrWrap.className = 'ex-addrwrap';
        const addrIcon = document.createElement('img');
        addrIcon.className = 'ex-addricon';
        addrIcon.alt = '';
        const addrInput = document.createElement('input');
        addrInput.className = 'ex-addr';
        addrInput.type = 'text';
        addrInput.spellcheck = false;
        addrInput.setAttribute('aria-label', 'Address');
        addrWrap.append(addrIcon, addrInput);
        const goBtn = document.createElement('button');
        goBtn.type = 'button';
        goBtn.className = 'ex-go';
        goBtn.innerHTML = ARROW.go;
        const goLabel = document.createElement('span');
        goLabel.textContent = 'Go';
        goBtn.appendChild(goLabel);
        addrRow.append(addrLabel, addrWrap, goBtn);

        function goAddress() {
            const target = resolvePath(addrInput.value);
            if (target) navigate(target);
            else XP.messageBox('Windows Explorer',
                `Windows cannot find '${addrInput.value.trim()}'. Make sure you typed the name correctly, and then try again.`,
                { icon: 'error' });
        }
        goBtn.addEventListener('click', goAddress);
        addrInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') goAddress(); });

        // --- context menu (one per window, removed on close) ---
        const ctx = document.createElement('div');
        ctx.className = 'xp-menu ex-context';
        ctx.hidden = true;
        document.body.appendChild(ctx);

        function hideCtx() { ctx.hidden = true; }

        function showCtx(x, y, items) {
            if (closed) return;
            ctx.replaceChildren();
            items.forEach(item => {
                if (item.sep) {
                    const s = document.createElement('div');
                    s.className = 'xp-menu-sep';
                    ctx.appendChild(s);
                    return;
                }
                const row = document.createElement('div');
                row.className = 'xp-menu-item';
                row.textContent = item.label;
                if (item.bold) row.style.fontWeight = 'bold';
                row.addEventListener('click', () => { hideCtx(); item.action(); });
                ctx.appendChild(row);
            });
            ctx.hidden = false;
            ctx.style.left = `${Math.min(x, window.innerWidth - ctx.offsetWidth - 2)}px`;
            ctx.style.top = `${Math.min(y, window.innerHeight - ctx.offsetHeight - 2)}px`;
        }

        const onDocPointerDown = (e) => { if (!ctx.contains(e.target)) hideCtx(); };
        const onDocKey = (e) => { if (e.key === 'Escape') hideCtx(); };
        document.addEventListener('pointerdown', onDocPointerDown);
        document.addEventListener('keydown', onDocKey);
        view.addEventListener('scroll', hideCtx);

        // --- selection ---
        function select(entry) {
            if (closed) return;
            state.selected = entry;
            updateSelectionUI();
        }

        function updateSelectionUI() {
            state.entries.forEach(e => { if (e.el) e.el.classList.toggle('sel', e === state.selected); });
            statusSel.textContent = state.selected ? state.selected.name : '';
            buildPane();
        }

        // --- icon view items ---
        function makeItem(entry) {
            const el = document.createElement('div');
            el.className = 'ex-item';
            el.tabIndex = 0;

            const wrap = document.createElement('div');
            wrap.className = 'ex-imgwrap';
            const img = document.createElement('img');
            img.src = entry.icon;
            img.alt = '';
            img.draggable = false;
            const tint = document.createElement('div');
            tint.className = 'ex-tint';
            tint.style.webkitMaskImage = `url("${entry.icon}")`;
            tint.style.maskImage = `url("${entry.icon}")`;
            wrap.append(img, tint);

            const label = document.createElement('div');
            label.className = 'ex-label';
            label.textContent = entry.name;
            el.append(wrap, label);
            entry.el = el;

            let pressTimer = null;
            let longPressed = false;
            let suppressClick = false;
            let sx = 0, sy = 0, lastTap = 0;

            el.addEventListener('pointerdown', (e) => {
                hideCtx();
                suppressClick = false;
                if (e.pointerType === 'mouse') return;
                longPressed = false;
                sx = e.clientX;
                sy = e.clientY;
                clearTimeout(pressTimer);
                pressTimer = setTimeout(() => {
                    pressTimer = null;
                    if (closed) return;
                    longPressed = true;
                    select(entry);
                    showCtx(sx, sy, menuFor(entry));
                }, 500);
            });
            el.addEventListener('pointermove', (e) => {
                if (pressTimer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) {
                    clearTimeout(pressTimer);
                    pressTimer = null;
                }
            });
            el.addEventListener('pointerup', (e) => {
                clearTimeout(pressTimer);
                pressTimer = null;
                if (e.pointerType === 'mouse') return;
                if (longPressed) { suppressClick = true; return; }
                // touch: tap selects, a second tap on the selected icon opens
                const now = Date.now();
                if (state.selected === entry && now - lastTap < 600) {
                    lastTap = 0;
                    entry.open();
                } else {
                    lastTap = now;
                    select(entry);
                }
            });
            el.addEventListener('pointercancel', () => {
                clearTimeout(pressTimer);
                pressTimer = null;
            });
            el.addEventListener('click', () => {
                if (suppressClick) { suppressClick = false; return; }
                if (!el.isConnected) return;
                select(entry);
            });
            el.addEventListener('dblclick', () => entry.open());
            el.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
                select(entry);
                showCtx(e.clientX, e.clientY, menuFor(entry));
            });
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') entry.open();
                if (e.key === 'Delete') {
                    if (entry.kind === 'doc') deleteDoc(entry.name);
                    if (entry.kind === 'bin') deleteBinItem(entry);
                }
            });
            return el;
        }

        // click on empty space clears the selection
        view.addEventListener('pointerdown', (e) => {
            if (e.target === view || e.target.classList.contains('ex-section') || e.target.classList.contains('ex-empty')) {
                state.selected = null;
                updateSelectionUI();
                hideCtx();
            }
        });
        view.addEventListener('contextmenu', (e) => {
            if (e.target.closest('.ex-item')) return;
            e.preventDefault();
            const items = [{ label: 'Refresh', action: render }];
            if (state.path === 'My Documents') {
                items.unshift({ label: 'New Text File...', action: () => newDoc(selectByName) });
            }
            if (state.path === 'Recycle Bin' && XP.docs.trash().length) {
                items.unshift({ label: 'Empty Recycle Bin', action: emptyBin });
            }
            showCtx(e.clientX, e.clientY, items);
        });

        function selectByName(name) {
            const entry = state.entries.find(e => e.name === name);
            if (entry) select(entry);
        }

        // --- blue task pane ---
        function panel(title, items, withIcons) {
            const p = document.createElement('div');
            p.className = 'ex-panel';
            const head = document.createElement('div');
            head.className = 'ex-panel-head';
            const t = document.createElement('span');
            t.textContent = title;
            const chev = document.createElement('span');
            chev.className = 'ex-chev';
            head.append(t, chev);
            head.addEventListener('click', () => p.classList.toggle('collapsed'));
            const body = document.createElement('div');
            body.className = 'ex-panel-body';
            items.forEach(item => {
                const a = document.createElement('button');
                a.type = 'button';
                a.className = 'ex-task';
                if (withIcons && item.icon) {
                    const im = document.createElement('img');
                    im.src = item.icon;
                    im.alt = '';
                    a.appendChild(im);
                }
                const s = document.createElement('span');
                s.textContent = item.label;
                a.appendChild(s);
                a.addEventListener('click', item.action);
                body.appendChild(a);
            });
            p.append(head, body);
            return p;
        }

        function detailsPanel() {
            const lines = [];
            const sel = state.selected;
            if (sel) {
                lines.push({ text: sel.name, bold: true });
                lines.push({ text: sel.type || 'File' });
                if (sel.kind === 'doc') {
                    lines.push({ text: `Size: ${new Blob([XP.docs.read(sel.name) || '']).size} bytes` });
                }
                if (sel.details) sel.details.split('\n').forEach(l => lines.push({ text: l }));
            } else {
                lines.push({ text: titleFor(state.path), bold: true });
                lines.push({ text: state.path === 'My Computer' ? 'System Folder' : 'File Folder' });
            }
            const p = document.createElement('div');
            p.className = 'ex-panel';
            const head = document.createElement('div');
            head.className = 'ex-panel-head';
            const t = document.createElement('span');
            t.textContent = 'Details';
            const chev = document.createElement('span');
            chev.className = 'ex-chev';
            head.append(t, chev);
            head.addEventListener('click', () => p.classList.toggle('collapsed'));
            const body = document.createElement('div');
            body.className = 'ex-panel-body';
            lines.forEach(line => {
                const d = document.createElement('div');
                d.className = 'ex-detail';
                if (line.bold) {
                    const b = document.createElement('b');
                    b.textContent = line.text;
                    d.appendChild(b);
                } else {
                    d.textContent = line.text;
                }
                body.appendChild(d);
            });
            p.append(head, body);
            return p;
        }

        function buildPane() {
            pane.replaceChildren();

            const tasks = [];
            let taskTitle = 'File and Folder Tasks';
            if (state.path === 'My Documents') {
                tasks.push({ label: 'Make a new text file', action: () => newDoc(selectByName) });
                if (state.selected && state.selected.kind === 'doc') {
                    tasks.push({ label: 'Rename this file', action: () => renameDoc(state.selected.name) });
                    tasks.push({ label: 'Delete this file', action: () => deleteDoc(state.selected.name) });
                }
            } else if (state.path === 'Recycle Bin') {
                taskTitle = 'Recycle Bin Tasks';
                if (state.selected && state.selected.kind === 'bin') {
                    tasks.push({ label: 'Restore this item', action: () => XP.docs.restore(state.selected.index) });
                }
                if (XP.docs.trash().length) {
                    tasks.push({ label: 'Restore all items', action: restoreAll });
                    tasks.push({ label: 'Empty Recycle Bin', action: emptyBin });
                }
            } else if (state.path === 'My Computer') {
                taskTitle = 'System Tasks';
                tasks.push({
                    label: 'View system information',
                    action: () => XP.messageBox('System Properties',
                        'Microsoft Windows XP\nMedia Center Edition\nVersion 2005, Service Pack 2\n\nRegistered to: csabi')
                });
                tasks.push({ label: 'Add or remove programs', action: () => navigate('C:\\Program Files') });
            }
            if (tasks.length) pane.appendChild(panel(taskTitle, tasks));

            const places = [];
            const parent = PARENT[state.path];
            if (parent) places.push({ label: titleFor(parent), icon: pathIcon(parent), action: () => navigate(parent) });
            if (state.path !== 'My Computer') {
                places.push({ label: 'My Computer', icon: XP.icons.computer, action: () => navigate('My Computer') });
            }
            if (state.path !== 'My Documents') {
                places.push({ label: 'My Documents', icon: XP.icons.mydocs, action: () => navigate('My Documents') });
            }
            if (state.path === 'My Computer') {
                places.push({ label: 'Recycle Bin', icon: XP.icons.recycle, action: () => navigate('Recycle Bin') });
            }
            pane.appendChild(panel('Other Places', places, true));
            pane.appendChild(detailsPanel());
        }

        // --- render the current folder ---
        function render() {
            if (closed) return;
            const prevName = state.selected && state.selected.name;
            state.entries = entriesFor(state.path, p => navigate(p));
            state.selected = null;
            view.replaceChildren();

            let count = 0;
            state.entries.forEach(entry => {
                if (entry.section) {
                    const h = document.createElement('div');
                    h.className = 'ex-section';
                    h.textContent = entry.section;
                    view.appendChild(h);
                    return;
                }
                count++;
                view.appendChild(makeItem(entry));
            });
            if (!count) {
                const empty = document.createElement('div');
                empty.className = 'ex-empty';
                empty.textContent = state.path === 'Recycle Bin' ? 'The Recycle Bin is empty.' : 'This folder is empty.';
                view.appendChild(empty);
            }
            if (prevName) {
                const again = state.entries.find(e => e.name === prevName);
                if (again) state.selected = again;
            }

            addrInput.value = state.path;
            addrIcon.src = pathIcon(state.path);
            backBtn.disabled = state.hindex <= 0;
            fwdBtn.disabled = state.hindex >= state.history.length - 1;
            upBtn.disabled = !PARENT[state.path];
            statusCount.textContent = `${count} object(s)`;
            statusLoc.textContent = titleFor(state.path);

            if (winEntry) {
                const titleEl = winEntry.win.querySelector('.xp-title');
                if (titleEl) titleEl.textContent = titleFor(state.path);
                if (winEntry.task) {
                    winEntry.task.title = titleFor(state.path);
                    const label = winEntry.task.querySelector('span');
                    if (label) label.textContent = titleFor(state.path);
                }
            }
            updateSelectionUI();
        }

        // --- menu bar ---
        const menuSpec = [
            {
                label: 'File', items: [
                    { label: 'New Text File...', disabled: () => state.path !== 'My Documents', action: () => newDoc(selectByName) },
                    { label: 'Empty Recycle Bin', disabled: () => state.path !== 'Recycle Bin' || !XP.docs.trash().length, action: emptyBin },
                    { sep: true },
                    { label: 'Close', action: () => closeWindow(id) }
                ]
            },
            {
                label: 'Edit', items: [
                    { label: 'Undo', shortcut: 'Ctrl+Z', disabled: () => true },
                    { sep: true },
                    { label: 'Cut', shortcut: 'Ctrl+X', disabled: () => true },
                    { label: 'Copy', shortcut: 'Ctrl+C', disabled: () => true },
                    { label: 'Paste', shortcut: 'Ctrl+V', disabled: () => true },
                    { sep: true },
                    { label: 'Select All', shortcut: 'Ctrl+A', disabled: () => true }
                ]
            },
            {
                label: 'View', items: [
                    { label: 'Refresh', action: render },
                    { sep: true },
                    { label: 'Toolbars', disabled: () => true },
                    {
                        label: 'Status Bar', checked: () => statusVisible,
                        action: () => { statusVisible = !statusVisible; status.style.display = statusVisible ? '' : 'none'; }
                    },
                    {
                        label: 'Task Pane', checked: () => paneVisible,
                        action: () => { paneVisible = !paneVisible; pane.classList.toggle('ex-hidden', !paneVisible); }
                    },
                    { sep: true },
                    { label: 'Icons', checked: () => true, disabled: () => true },
                    { label: 'Details', disabled: () => true }
                ]
            },
            {
                label: 'Favorites', items: [
                    { label: 'My Computer', action: () => navigate('My Computer') },
                    { label: 'My Documents', action: () => navigate('My Documents') },
                    { label: 'Recycle Bin', action: () => navigate('Recycle Bin') },
                    { sep: true },
                    { label: 'Add to Favorites...', disabled: () => true }
                ]
            },
            {
                label: 'Tools', items: [
                    { label: 'Map Network Drive...', disabled: () => true },
                    { label: 'Disconnect Network Drive...', disabled: () => true },
                    { sep: true },
                    { label: 'Synchronize...', disabled: () => true },
                    { label: 'Folder Options...', disabled: () => true }
                ]
            },
            {
                label: 'Help', items: [
                    {
                        label: 'Help and Support Center',
                        action: () => {
                            if (XP.programs.help) XP.launch('help');
                            else XP.messageBox('Help and Support', 'Help and Support is not installed yet.\nTry readme.txt in My Documents.');
                        }
                    },
                    { sep: true },
                    {
                        label: 'About Windows',
                        action: () => XP.messageBox('About Windows',
                            'Microsoft Windows XP\nVersion 2005 (Build 2600)\n\nThis desktop is an original browser tribute by csabi.')
                    }
                ]
            }
        ];
        root.prepend(XP.menuBar(menuSpec));

        // --- live refresh when documents / bin change elsewhere ---
        const onDocsChanged = () => {
            if (closed) return;
            if (state.path === 'My Documents' || state.path === 'Recycle Bin') render();
        };
        window.addEventListener('xp-docs-changed', onDocsChanged);

        function cleanup() {
            closed = true;
            window.removeEventListener('xp-docs-changed', onDocsChanged);
            document.removeEventListener('pointerdown', onDocPointerDown);
            document.removeEventListener('keydown', onDocKey);
            ctx.remove();
            delete instances[id];
        }

        winEntry = openWindow({
            id,
            title: titleFor(startPath),
            icon: pathIcon(startPath),
            content: root,
            width: 780,
            height: 540,
            resizable: true,
            onClose: cleanup
        });

        instances[id] = {
            navigate: (path) => {
                const target = resolvePath(path);
                if (target) navigate(target);
            },
            focus: () => openWindow({ id })
        };

        navigate(startPath);
        return winEntry;
    }

    // ---------------------------------------------------------------
    // Registration: three programs, one factory
    // ---------------------------------------------------------------
    const DEFAULTS = { mycomputer: 'My Computer', mydocuments: 'My Documents', recyclebin: 'Recycle Bin' };

    function openProgram(id, path) {
        const inst = instances[id];
        if (inst) {
            inst.focus();
            const target = resolvePath(path);
            if (target) inst.navigate(target);
            return;
        }
        createExplorer(id, resolvePath(path) || DEFAULTS[id]);
    }

    XP.register('mycomputer', {
        name: 'My Computer', icon: XP.icons.computer,
        open: (path) => openProgram('mycomputer', path)
    });
    XP.register('mydocuments', {
        name: 'My Documents', icon: XP.icons.mydocs,
        open: (path) => openProgram('mydocuments', path)
    });
    XP.register('recyclebin', {
        name: 'Recycle Bin', icon: XP.icons.recycle,
        open: (path) => openProgram('recyclebin', path)
    });
})();
