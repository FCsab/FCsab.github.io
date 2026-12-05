// ===== Shared helpers for the built-in XP programs =====
// Loaded before main/script.js; uses its window functions (openWindow, closeWindow, ...)
// only at call time.

const XP = (() => {
    // ---------------------------------------------------------------
    // Icons (inline SVG, so no extra image files are needed)
    // ---------------------------------------------------------------
    const svg = (body, vb = 32) =>
        'data:image/svg+xml,' + encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}">${body}</svg>`);

    const icons = {
        notepad: svg(`
            <defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfe9f5"/></linearGradient></defs>
            <path d="M7 4h15l4 4v21H7z" fill="url(#p)" stroke="#4d6185" stroke-width="1.2"/>
            <path d="M7 4h15v4H7z" fill="#7fb5ea" stroke="#4d6185" stroke-width="1.2"/>
            <g stroke="#9db1cc" stroke-width="1.2"><path d="M10 12h13M10 15h13M10 18h13M10 21h13M10 24h9"/></g>
            <g fill="#8a8a8a"><circle cx="10" cy="4" r="1.3"/><circle cx="14" cy="4" r="1.3"/><circle cx="18" cy="4" r="1.3"/></g>`),
        mediaplayer: svg(`
            <defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#f59a1b"/><stop offset="1" stop-color="#b34d00"/></radialGradient>
            <linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ac2ff"/><stop offset="1" stop-color="#1456b8"/></linearGradient></defs>
            <circle cx="16" cy="16" r="13.5" fill="url(#b)" stroke="#0b3a80" stroke-width="1"/>
            <circle cx="16" cy="16" r="9" fill="url(#g)"/>
            <path d="M13.5 11.5v9l7.5-4.5z" fill="#fff" stroke="#8a3a00" stroke-width=".8" stroke-linejoin="round"/>`),
        paint: svg(`
            <path d="M5 23c0-8 5-15 13-15 6 0 10 3 10 8 0 3-2 4-4 4h-3c-2 0-3 1-3 3 0 2-2 4-5 4-5 0-8-1-8-4z" fill="#f4e2b8" stroke="#8a6a30" stroke-width="1"/>
            <circle cx="11" cy="18" r="2" fill="#e52b2b"/><circle cx="14" cy="13" r="2" fill="#2b7be5"/>
            <circle cx="20" cy="12" r="2" fill="#2bb34a"/><circle cx="24" cy="16" r="1.8" fill="#f2c80f"/>
            <path d="M27 3l2 2-11 13-3 1 1-3z" fill="#c98b3c" stroke="#6b4214" stroke-width=".8"/>
            <path d="M16 16l2 2-3 1z" fill="#333"/>`),
        minesweeper: svg(`
            <rect x="2" y="2" width="28" height="28" fill="#c0c0c0" stroke="#7b7b7b"/>
            <g stroke="#000" stroke-width="2.2" stroke-linecap="round"><path d="M16 5v22M5 16h22M8.5 8.5l15 15M23.5 8.5l-15 15"/></g>
            <circle cx="16" cy="16" r="7.5" fill="#000"/>
            <rect x="12" y="12" width="3" height="3" fill="#fff"/>`),
        calculator: svg(`
            <rect x="6" y="2.5" width="20" height="27" rx="2" fill="#d9d6cc" stroke="#55534c"/>
            <rect x="9" y="5.5" width="14" height="6" fill="#d4f0c8" stroke="#55534c" stroke-width=".8"/>
            <g fill="#4e6fa8"><rect x="9" y="14" width="4" height="3"/><rect x="14" y="14" width="4" height="3"/><rect x="9" y="19" width="4" height="3"/><rect x="14" y="19" width="4" height="3"/><rect x="9" y="24" width="4" height="3"/><rect x="14" y="24" width="4" height="3"/></g>
            <rect x="19" y="14" width="4" height="13" fill="#c84a2b"/>`),
        cmd: svg(`
            <rect x="2.5" y="4.5" width="27" height="23" fill="#000" stroke="#7a7a7a"/>
            <rect x="2.5" y="4.5" width="27" height="4" fill="#1d4fc4"/>
            <path d="M6 13l4 3-4 3" fill="none" stroke="#c0c0c0" stroke-width="1.8"/>
            <path d="M12 20h7" stroke="#c0c0c0" stroke-width="1.8"/>`),
        folder: svg(`
            <path d="M3 8h9l2 2h15v17H3z" fill="#f5d77a" stroke="#b48a1e"/>
            <path d="M3 12h26v15H3z" fill="#fbe39b" stroke="#b48a1e"/>`),
        txt: svg(`
            <path d="M8 3h12l5 5v21H8z" fill="#fff" stroke="#6d7a8c"/>
            <path d="M20 3v5h5" fill="#e3e9f2" stroke="#6d7a8c"/>
            <g stroke="#8a99ad"><path d="M11 13h11M11 16h11M11 19h11M11 22h8"/></g>`),
        file: svg(`
            <path d="M8 3h12l5 5v21H8z" fill="#fff" stroke="#6d7a8c"/>
            <path d="M20 3v5h5" fill="#e3e9f2" stroke="#6d7a8c"/>
            <rect x="11" y="13" width="11" height="10" fill="#c9d4e4"/>`),
        dll: svg(`
            <path d="M8 3h12l5 5v21H8z" fill="#fff" stroke="#6d7a8c"/>
            <path d="M20 3v5h5" fill="#e3e9f2" stroke="#6d7a8c"/>
            <circle cx="16.5" cy="18" r="4.5" fill="none" stroke="#7d7d7d" stroke-width="2.4" stroke-dasharray="2.2 1.3"/>`),
        exe: svg(`
            <rect x="4" y="6" width="24" height="20" fill="#fff" stroke="#55627a"/>
            <rect x="4" y="6" width="24" height="4" fill="#2a63d3"/>
            <rect x="7" y="13" width="18" height="10" fill="#e9eef7"/>`),
        computer: svg(`
            <defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd0ff"/><stop offset="1" stop-color="#1f5fcf"/></linearGradient></defs>
            <rect x="4" y="3" width="24" height="18" rx="1.5" fill="#e8e6dc" stroke="#5a5a52"/>
            <rect x="6.5" y="5.5" width="19" height="13" fill="url(#s)"/>
            <path d="M6.5 15c5-4 11-5 19-3v6.5h-19z" fill="#5bb346" opacity=".9"/>
            <path d="M12 21h8l2 4H10z" fill="#cfcdc2" stroke="#5a5a52"/>
            <rect x="6" y="25" width="20" height="4" rx="1" fill="#e8e6dc" stroke="#5a5a52"/>`),
        mydocs: svg(`
            <path d="M3 8h9l2 2h15v17H3z" fill="#f5d77a" stroke="#b48a1e"/>
            <path d="M8 6h13l3 3v14H8z" fill="#fff" stroke="#6d7a8c"/>
            <g stroke="#9db1cc"><path d="M11 11h10M11 14h10M11 17h8"/></g>
            <path d="M3 14h26v13H3z" fill="#fbe39b" stroke="#b48a1e"/>`),
        recycle: svg(`
            <path d="M8 9h16l-2 19H10z" fill="#d7e6f6" stroke="#5f7b99" stroke-width="1.1" opacity=".95"/>
            <ellipse cx="16" cy="9" rx="8.5" ry="2.4" fill="#eef5fc" stroke="#5f7b99" stroke-width="1.1"/>
            <path d="M13 15l2-3 2 3M19 19l-1 3h-3M12 20l-1-2 2-2" fill="none" stroke="#2f9a3a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`),
        recycleFull: svg(`
            <path d="M10 6l5 3-3 4zM17 4h6v6h-6zM21 9l3 2-4 3z" fill="#fff" stroke="#7d8a99" stroke-width=".8"/>
            <path d="M8 9h16l-2 19H10z" fill="#d7e6f6" stroke="#5f7b99" stroke-width="1.1"/>
            <ellipse cx="16" cy="9" rx="8.5" ry="2.4" fill="#eef5fc" stroke="#5f7b99" stroke-width="1.1"/>
            <path d="M13 15l2-3 2 3M19 19l-1 3h-3M12 20l-1-2 2-2" fill="none" stroke="#2f9a3a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`),
        ie: svg(`
            <defs><linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#1257c9"/></linearGradient></defs>
            <path d="M16 6.5c-5.5 0-9.5 4.2-9.5 9.5s4 9.5 9.5 9.5c4 0 7.3-2.2 8.8-5.6h-5.6c-.8 1-1.9 1.6-3.2 1.6-2.3 0-4-1.6-4.3-3.8H25.6c.1-.6.1-1.1.1-1.7 0-5.3-4.2-9.5-9.7-9.5zm-4.2 7.6c.4-2 2-3.5 4.1-3.5s3.7 1.5 4.1 3.5z" fill="url(#e)" stroke="#0b3a8a" stroke-width=".6"/>
            <path d="M27.5 5.5C25 3 17 6 10.5 13S2 26.5 4.5 28.5c2 1.6 7.6-1 12.4-5.5-4 2.6-8.4 4-9.6 2.8-1.6-1.6 1.6-7.9 7.3-13.4C20.6 6.6 25.6 4 27 5.6c.9 1-.2 3.8-2.6 7.1 2.6-3.4 4.6-5.7 3.1-7.2z" fill="#f2b51b" stroke="#a5700a" stroke-width=".5"/>`),
        messenger: svg(`
            <circle cx="12" cy="9" r="5" fill="#4caf50" stroke="#1b5e20"/>
            <path d="M3 27c0-6.5 4-10 9-10s9 3.5 9 10z" fill="#4caf50" stroke="#1b5e20"/>
            <circle cx="21" cy="10.5" r="4.5" fill="#2f7de1" stroke="#0d3c8a"/>
            <path d="M15 28c.4-5.6 2.8-8.8 6-8.8 4 0 7 3.2 7 8.8z" fill="#2f7de1" stroke="#0d3c8a"/>`),
        solitaire: svg(`
            <rect x="4" y="5" width="15" height="21" rx="2" fill="#fff" stroke="#444" transform="rotate(-12 11 15)"/>
            <rect x="12" y="5" width="15" height="21" rx="2" fill="#fff" stroke="#444"/>
            <path d="M19.5 10c-2 2.5-4.5 4-4.5 6a2.2 2.2 0 0 0 4 1.3l-.8 3h2.6l-.8-3a2.2 2.2 0 0 0 4-1.3c0-2-2.5-3.5-4.5-6z" fill="#111"/>
            <text x="13.5" y="11" font-size="5" font-family="Arial" font-weight="bold">A</text>`),
        taskmgr: svg(`
            <rect x="3" y="4" width="26" height="22" fill="#000" stroke="#555"/>
            <path d="M5 21l4-6 3 3 4-9 3 6 3-3 5 5" fill="none" stroke="#2ee82e" stroke-width="1.6"/>
            <g stroke="#0d4d0d" stroke-width=".6"><path d="M3 10h26M3 16h26M11 4v22M19 4v22"/></g>`),
        display: svg(`
            <defs><linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fd8ff"/><stop offset="1" stop-color="#3a6ed6"/></linearGradient></defs>
            <rect x="3" y="4" width="26" height="19" rx="1.5" fill="#dedbd0" stroke="#55534c"/>
            <rect x="5.5" y="6.5" width="21" height="14" fill="url(#d)"/>
            <path d="M5.5 17c6-4 13-4 21-1v4.5h-21z" fill="#58b04a"/>
            <path d="M12 23h8v3h3v2H9v-2h3z" fill="#cfcdc2" stroke="#55534c"/>`),
        clock: svg(`
            <circle cx="16" cy="16" r="13" fill="#fff" stroke="#3b5ca8" stroke-width="2"/>
            <g stroke="#3b5ca8" stroke-width="1.4"><path d="M16 5v2M16 25v2M5 16h2M25 16h2"/></g>
            <path d="M16 16V9M16 16l5 3" stroke="#111" stroke-width="1.8" stroke-linecap="round"/>`),
        run: svg(`
            <rect x="3" y="7" width="26" height="18" fill="#ece9d8" stroke="#55627a"/>
            <rect x="3" y="7" width="26" height="4" fill="#2a63d3"/>
            <rect x="6" y="16" width="20" height="5" fill="#fff" stroke="#7f9db9"/>
            <path d="M17 13l6 5-6 5z" fill="#2fa143"/>`),
        charmap: svg(`
            <rect x="3" y="4" width="26" height="24" fill="#fff" stroke="#55627a"/>
            <g stroke="#b5c2d6"><path d="M3 12h26M3 20h26M11.7 4v24M20.3 4v24"/></g>
            <text x="4.6" y="10.6" font-size="7" font-family="Georgia">A</text>
            <text x="13.4" y="18.6" font-size="7" font-family="Georgia">Ω</text>
            <text x="21.6" y="26.6" font-size="7" font-family="serif">あ</text>`),
        cd: svg(`
            <circle cx="16" cy="16" r="13" fill="#d9dee6" stroke="#6c7686"/>
            <circle cx="16" cy="16" r="13" fill="none" stroke="#b6e3ff" stroke-width="3" opacity=".5" stroke-dasharray="10 8"/>
            <circle cx="16" cy="16" r="4" fill="#fff" stroke="#6c7686"/>`),
        disk: svg(`
            <rect x="3" y="11" width="26" height="12" rx="2" fill="#dcdad0" stroke="#55534c"/>
            <rect x="5" y="19" width="22" height="2" fill="#a9a79d"/>
            <circle cx="25" cy="15" r="1.3" fill="#3cd13c"/>`),
        help: svg(`
            <circle cx="16" cy="16" r="13" fill="#2f7de1" stroke="#0d3c8a"/>
            <text x="16" y="22.5" font-size="17" font-family="Georgia" font-weight="bold" fill="#fff" text-anchor="middle">?</text>`),
    };

    // ---------------------------------------------------------------
    // "My Documents": tiny text-file store in localStorage
    // ---------------------------------------------------------------
    const DOCS_KEY = 'xp-documents';
    const SEED = {
        'readme.txt': [
            'Welcome to csabi.zip!',
            '',
            'This desktop is a little Windows XP tribute that runs in your browser.',
            '',
            'Things to try:',
            '  - Notepad saves into My Documents (stored in this browser).',
            '  - Media Player plays the built-in chiptunes or your own audio/video files.',
            '  - Start > All Programs has Paint, Minesweeper, Solitaire, Calculator,',
            '    Command Prompt, Character Map, Messenger and more.',
            '  - Right-click the desktop > Properties to change the wallpaper.',
            '  - Type "help" in Command Prompt, or use Run... from the Start menu.',
            '  - There is a secret. Old-school gamers might find it (try the Konami code).',
            '  - Three friends sometimes visit. Type their names on the desktop...',
            '',
            '- csabi'
        ].join('\r\n')
    };

    const docs = {
        _load() {
            try {
                const raw = localStorage.getItem(DOCS_KEY);
                if (raw) return JSON.parse(raw);
            } catch { /* ignore */ }
            return { ...SEED };
        },
        _save(all) {
            try { localStorage.setItem(DOCS_KEY, JSON.stringify(all)); } catch { /* ignore */ }
            window.dispatchEvent(new Event('xp-docs-changed'));
        },
        list() { return Object.keys(this._load()).sort((a, b) => a.localeCompare(b)); },
        exists(name) { return Object.prototype.hasOwnProperty.call(this._load(), name); },
        read(name) { const all = this._load(); return this.exists(name) ? all[name] : null; },
        write(name, text) { const all = this._load(); all[name] = text; this._save(all); },
        // deleting moves the file to the Recycle Bin
        remove(name) {
            const all = this._load();
            if (!(name in all)) return;
            const bin = this.trash();
            bin.push({ name, text: all[name], deleted: Date.now() });
            delete all[name];
            this._saveTrash(bin);
            this._save(all);
        },
        rename(from, to) {
            const all = this._load();
            if (!(from in all) || to in all) return false;
            all[to] = all[from];
            delete all[from];
            this._save(all);
            return true;
        },
        trash() {
            try { return JSON.parse(localStorage.getItem(DOCS_KEY + '-bin')) || []; } catch { return []; }
        },
        _saveTrash(bin) {
            try { localStorage.setItem(DOCS_KEY + '-bin', JSON.stringify(bin)); } catch { /* ignore */ }
            window.dispatchEvent(new Event('xp-docs-changed'));
        },
        restore(index) {
            const bin = this.trash();
            const item = bin.splice(index, 1)[0];
            if (!item) return;
            const all = this._load();
            let name = item.name;
            for (let n = 2; name in all; n++) name = item.name.replace(/(\.[^.]*)?$/, ` (${n})$1`);
            all[name] = item.text;
            this._saveTrash(bin);
            this._save(all);
        },
        emptyTrash(index) {
            const bin = this.trash();
            if (index === undefined) bin.length = 0;
            else bin.splice(index, 1);
            this._saveTrash(bin);
        },
        find(name) {
            const lower = name.toLowerCase();
            return this.list().find(n => n.toLowerCase() === lower) || null;
        }
    };

    // ---------------------------------------------------------------
    // Menu bar (File / Edit / ...) with XP-style drop-downs
    // spec: [{ label: 'File', items: [{ label, shortcut, action, checked: fn, disabled: fn } | { sep: true }] }]
    // ---------------------------------------------------------------
    let openMenu = null;

    function closeMenus() {
        if (!openMenu) return;
        openMenu.drop.remove();
        openMenu.btn.classList.remove('open');
        openMenu = null;
    }

    document.addEventListener('pointerdown', (e) => {
        if (openMenu && !openMenu.drop.contains(e.target) && !openMenu.bar.contains(e.target)) closeMenus();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });

    function menuBar(spec) {
        const bar = document.createElement('div');
        bar.className = 'xp-menubar';

        const show = (btn, menu) => {
            closeMenus();
            const drop = document.createElement('div');
            drop.className = 'xp-menu xp-dropdown';
            menu.items.forEach(item => {
                if (item.sep) {
                    const s = document.createElement('div');
                    s.className = 'xp-menu-sep';
                    drop.appendChild(s);
                    return;
                }
                const row = document.createElement('div');
                row.className = 'xp-menu-item';
                const disabled = item.disabled && item.disabled();
                if (disabled) row.classList.add('disabled');
                if (item.checked && item.checked()) row.classList.add('checked');
                const label = document.createElement('span');
                label.textContent = item.label;
                row.appendChild(label);
                if (item.shortcut) {
                    const k = document.createElement('span');
                    k.className = 'xp-menu-key';
                    k.textContent = item.shortcut;
                    row.appendChild(k);
                }
                row.addEventListener('click', () => {
                    if (disabled) return;
                    closeMenus();
                    item.action();
                });
                drop.appendChild(row);
            });
            document.body.appendChild(drop);
            const r = btn.getBoundingClientRect();
            drop.style.left = `${Math.min(r.left, window.innerWidth - drop.offsetWidth - 2)}px`;
            drop.style.top = `${r.bottom}px`;
            btn.classList.add('open');
            openMenu = { btn, drop, bar };
        };

        spec.forEach(menu => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'xp-menubar-btn';
            btn.textContent = menu.label;
            btn.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                if (openMenu && openMenu.btn === btn) closeMenus();
                else show(btn, menu);
            });
            // slide between menus while one is open, like real menus
            btn.addEventListener('pointerenter', () => {
                if (openMenu && openMenu.bar === bar && openMenu.btn !== btn) show(btn, menu);
            });
            bar.appendChild(btn);
        });
        return bar;
    }

    // ---------------------------------------------------------------
    // Small modal-ish dialogs built on XP windows
    // ---------------------------------------------------------------
    let dlgSeq = 0;

    function messageBox(title, text, { icon = 'info', buttons = ['OK'] } = {}) {
        return new Promise(resolve => {
            const id = `msgbox-${++dlgSeq}`;
            const box = document.createElement('div');
            box.className = 'xp-msgbox';
            const glyph = { info: 'i', warn: '!', error: '✕', question: '?' }[icon] || 'i';
            box.innerHTML = `<div class="xp-msgbox-row"><span class="xp-msgbox-icon ${icon}">${glyph}</span><p></p></div>
                <div class="xp-dialog-buttons"></div>`;
            box.querySelector('p').textContent = text;
            const row = box.querySelector('.xp-dialog-buttons');
            let done = false;
            const finish = (v) => { if (done) return; done = true; closeWindow(id); resolve(v); };
            buttons.forEach((label, i) => {
                const b = document.createElement('button');
                b.className = 'xp-btn';
                b.textContent = label;
                b.addEventListener('click', () => finish(label));
                row.appendChild(b);
                if (i === 0) setTimeout(() => b.focus(), 0);
            });
            const entry = openWindow({ id, title, content: box, width: 340, height: 150, resizable: false, onClose: () => finish(null) });
            autoSize(entry);
        });
    }

    function prompt(title, label, value = '') {
        return new Promise(resolve => {
            const id = `prompt-${++dlgSeq}`;
            const form = document.createElement('form');
            form.className = 'xp-dialog';
            form.innerHTML = `<label class="xp-field"><span></span><input class="xp-input" type="text" spellcheck="false"></label>
                <div class="xp-dialog-buttons"><button class="xp-btn" type="submit">OK</button><button class="xp-btn" type="button" data-cancel>Cancel</button></div>`;
            form.querySelector('span').textContent = label;
            const input = form.querySelector('input');
            input.value = value;
            let done = false;
            const finish = (v) => { if (done) return; done = true; closeWindow(id); resolve(v); };
            form.addEventListener('submit', (e) => { e.preventDefault(); finish(input.value.trim() || null); });
            form.querySelector('[data-cancel]').addEventListener('click', () => finish(null));
            input.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(null); });
            const entry = openWindow({ id, title, content: form, width: 320, height: 140, resizable: false, onClose: () => finish(null) });
            autoSize(entry);
            setTimeout(() => { input.focus(); input.select(); }, 0);
        });
    }

    // Open / Save As over "My Documents"
    function fileDialog(mode, suggested = '') {
        return new Promise(resolve => {
            const id = `filedlg-${++dlgSeq}`;
            const form = document.createElement('form');
            form.className = 'xp-dialog xp-filedlg';
            form.innerHTML = `
                <div class="xp-filedlg-look"><span>Look in:</span><span class="xp-filedlg-loc"><img alt=""> My Documents</span></div>
                <ul class="xp-filedlg-list" tabindex="0"></ul>
                <label class="xp-field inline"><span>File name:</span><input class="xp-input" type="text" spellcheck="false"></label>
                <div class="xp-dialog-buttons">
                    <button class="xp-btn" type="submit">${mode === 'save' ? 'Save' : 'Open'}</button>
                    <button class="xp-btn" type="button" data-cancel>Cancel</button>
                </div>`;
            form.querySelector('.xp-filedlg-loc img').src = icons.folder;
            const list = form.querySelector('ul');
            const input = form.querySelector('input');
            input.value = suggested;

            let done = false;
            const finish = (v) => { if (done) return; done = true; closeWindow(id); resolve(v); };

            docs.list().forEach(name => {
                const li = document.createElement('li');
                li.innerHTML = `<img alt=""><span></span>`;
                li.querySelector('img').src = icons.txt;
                li.querySelector('span').textContent = name;
                li.addEventListener('click', () => {
                    list.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
                    li.classList.add('sel');
                    input.value = name;
                });
                li.addEventListener('dblclick', () => { input.value = name; form.requestSubmit(); });
                list.appendChild(li);
            });
            if (!list.children.length) {
                const li = document.createElement('li');
                li.className = 'empty';
                li.textContent = '(empty)';
                list.appendChild(li);
            }

            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                let name = input.value.trim();
                if (!name) return;
                if (/[\\/:*?"<>|]/.test(name)) {
                    await messageBox(mode === 'save' ? 'Save As' : 'Open', 'A file name can\'t contain any of the following characters:\n\\ / : * ? " < > |', { icon: 'error' });
                    return;
                }
                if (!/\.[a-z0-9]+$/i.test(name)) name += '.txt';
                const existing = docs.find(name);
                if (mode === 'open') {
                    if (!existing) {
                        await messageBox('Open', `${name}\nFile not found.\nPlease verify the correct file name was given.`, { icon: 'warn' });
                        return;
                    }
                    finish(existing);
                } else {
                    if (existing) {
                        const ok = await messageBox('Save As', `${existing} already exists.\nDo you want to replace it?`, { icon: 'warn', buttons: ['Yes', 'No'] });
                        if (ok !== 'Yes') return;
                        finish(existing);
                        return;
                    }
                    finish(name);
                }
            });
            form.querySelector('[data-cancel]').addEventListener('click', () => finish(null));

            const entry = openWindow({
                id, title: mode === 'save' ? 'Save As' : 'Open', icon: icons.folder,
                content: form, width: 380, height: 330, resizable: false, onClose: () => finish(null)
            });
            autoSize(entry);
            setTimeout(() => { input.focus(); input.select(); }, 0);
        });
    }

    // Shrink a window to fit its content (for fixed-size programs and dialogs)
    function autoSize(entry) {
        if (!entry || entry.win.classList.contains('maximized')) return;
        const win = entry.win;
        win.style.width = 'auto';
        win.style.height = 'auto';
        const layer = document.getElementById('window-layer');
        const w = Math.min(win.offsetWidth, layer.clientWidth);
        const h = Math.min(win.offsetHeight, layer.clientHeight);
        win.style.width = `${w}px`;
        win.style.height = `${h}px`;
        win.style.left = `${Math.max(0, (layer.clientWidth - w) / 2)}px`;
        win.style.top = `${Math.max(0, (layer.clientHeight - h) / 2.5)}px`;
    }

    function download(filename, blobOrText, type = 'text/plain') {
        const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }

    function pickFile(accept, multiple = false) {
        return new Promise(resolve => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = accept;
            input.multiple = multiple;
            input.addEventListener('change', () => resolve([...input.files]));
            input.click();
        });
    }

    // ---------------------------------------------------------------
    // Registry of programs (filled in by each app file)
    // ---------------------------------------------------------------
    const programs = {};
    function register(id, def) { programs[id] = def; }
    function launch(id, ...args) {
        const p = programs[id];
        if (p) p.open(...args);
    }

    return { icons, docs, menuBar, closeMenus, messageBox, prompt, fileDialog, autoSize, download, pickFile, programs, register, launch };
})();
