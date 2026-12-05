// ===== Windows Messenger 4.x (tribute) =====
// Loaded before main/script.js; calls openWindow/closeWindow only at run time.
// All bot lines are original — no lyrics, no official art.

(() => {
    const ID = 'msmsgs';
    let main = null;
    const chats = new Map();   // contact key -> chat state

    const contacts = [
        { key: 'miku', name: 'Miku', status: 'Online', dot: 'online', color: '#3ec6c0', say: '#008080' },
        { key: 'teto', name: 'Teto', status: 'Away – baking', dot: 'away', color: '#d9455f', say: '#b03050' },
        { key: 'neru', name: 'Neru', status: 'Busy – texting', dot: 'busy', color: '#ffc42e', say: '#9a7b00' },
        { key: 'csabi', name: 'csabi', status: 'Online', dot: 'online', color: '#2f7de1', say: '#0000cc', self: true }
    ];

    const lines = {
        miku: [
            '39!', 'want to hear my new song?', 'leek spin is a lifestyle',
            'I hit a high note today. 39/39.', 'the leek says hi',
            'mi-ku mi-ku! (that means thank you)', 'new song loading... 39%',
            'do you like leeks? be honest.'
        ],
        teto: [
            'the baguettes are rising', '31 is just a number', 'drill hair? aerodynamic.',
            'I am not a fake, I am a chimera', 'fresh bread in 5 minutes',
            'oven timer go brrr', 'baguette break~'
        ],
        neru: ['...', 'k', 'busy', '*typing*', 'read']
    };

    const greetings = { miku: '39! you found me', teto: 'hi! mind the flour', neru: 'what' };
    const nudgeChance = { miku: 0.3, teto: 0.15, neru: 0 };

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    function personIcon(color) {
        return `<svg viewBox="0 0 24 24" aria-hidden="true">` +
            `<circle cx="12" cy="8" r="5" fill="${color}" stroke="rgba(0,0,0,.45)" stroke-width="1"/>` +
            `<path d="M3 23c0-6 4-9 9-9s9 3 9 9z" fill="${color}" stroke="rgba(0,0,0,.45)" stroke-width="1"/></svg>`;
    }

    function dotEl(kind) {
        const d = document.createElement('span');
        d.className = `msg-dot ${kind}`;
        return d;
    }

    // tracked timeouts so closing a chat cancels pending replies
    function later(s, fn, ms) {
        const t = setTimeout(() => { s.timers.delete(t); fn(); }, ms);
        s.timers.add(t);
    }

    function buzz() {
        try { Chip.beep([['A3', 0.12], ['A3', 0.12]], 'square', 0.2); } catch { /* audio blocked */ }
    }

    function shake(entry) {
        entry.win.classList.remove('msg-nudge');
        void entry.win.offsetWidth;   // restart the animation
        entry.win.classList.add('msg-nudge');
        setTimeout(() => entry.win.classList.remove('msg-nudge'), 650);
    }

    // ---------------------------------------------------------------
    // Conversation windows
    // ---------------------------------------------------------------
    function appendLine(s, who, text, color) {
        const line = document.createElement('div');
        line.className = 'msg-line';
        const b = document.createElement('b');
        b.style.color = color;
        b.textContent = `${who} says:`;
        line.appendChild(b);
        line.appendChild(document.createTextNode(' ' + text));
        s.log.appendChild(line);
        s.log.scrollTop = s.log.scrollHeight;
    }

    function botReply(s, contact) {
        const delay = contact.key === 'neru' ? 2000 + Math.random() * 2000 : 600 + Math.random() * 1400;
        later(s, () => { s.typing.textContent = `${contact.name} is typing...`; }, 250);
        later(s, () => {
            s.typing.textContent = '';
            const count = contact.key === 'neru' ? 1 : (Math.random() < 0.3 ? 2 : 1);
            for (let i = 0; i < count; i++) {
                later(s, () => appendLine(s, contact.name, pick(lines[contact.key]), contact.say), i * 450);
            }
        }, delay);
    }

    function send(s, contact) {
        const text = s.input.value.trim();
        if (!text) return;
        s.input.value = '';
        appendLine(s, 'csabi', text, '#0000cc');
        botReply(s, contact);
        s.input.focus();
    }

    function nudge(s, contact) {
        shake(s.entry);
        buzz();
        later(s, () => {
            if (contact.key === 'neru') {
                appendLine(s, contact.name, 'stop nudging.', contact.say);
            } else if (Math.random() < nudgeChance[contact.key]) {
                shake(s.entry);
                buzz();
                appendLine(s, contact.name, '*nudge*', contact.say);
            }
        }, 900 + Math.random() * 800);
    }

    function openChat(contact) {
        const id = 'msg-' + contact.name;
        if (chats.has(contact.key)) { focusWindow(id); return; }

        const root = document.createElement('div');
        root.className = 'msg-chat';

        const to = document.createElement('div');
        to.className = 'msg-to';
        to.innerHTML = personIcon(contact.color);
        const toText = document.createElement('span');
        toText.textContent = `To: ${contact.name} (${contact.status})`;
        to.appendChild(toText);
        root.appendChild(to);

        const log = document.createElement('div');
        log.className = 'msg-log';
        const sys = document.createElement('div');
        sys.className = 'msg-sys';
        sys.textContent = `You are now chatting with ${contact.name}.`;
        log.appendChild(sys);
        root.appendChild(log);

        const typing = document.createElement('div');
        typing.className = 'msg-typing';
        root.appendChild(typing);

        const inputRow = document.createElement('div');
        inputRow.className = 'msg-input-row';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'msg-input';
        input.setAttribute('aria-label', 'Message');
        input.autocomplete = 'off';
        const sendBtn = document.createElement('button');
        sendBtn.type = 'button';
        sendBtn.className = 'xp-btn msg-send';
        sendBtn.textContent = 'Send';
        const nudgeBtn = document.createElement('button');
        nudgeBtn.type = 'button';
        nudgeBtn.className = 'xp-btn msg-nudge-btn';
        nudgeBtn.textContent = 'Nudge';
        inputRow.append(input, sendBtn, nudgeBtn);
        root.appendChild(inputRow);

        const s = { entry: null, log, typing, input, timers: new Set() };

        const entry = openWindow({
            id,
            title: `${contact.name} - Conversation`,
            icon: XP.icons.messenger,
            content: root,
            width: 360,
            height: 420,
            onClose: () => {
                s.timers.forEach(clearTimeout);
                s.timers.clear();
                chats.delete(contact.key);
            }
        });
        s.entry = entry;
        chats.set(contact.key, s);

        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(s, contact); });
        sendBtn.addEventListener('click', () => send(s, contact));
        nudgeBtn.addEventListener('click', () => nudge(s, contact));

        later(s, () => { typing.textContent = `${contact.name} is typing...`; }, 300);
        later(s, () => {
            typing.textContent = '';
            appendLine(s, contact.name, greetings[contact.key], contact.say);
        }, 1100);
        setTimeout(() => input.focus(), 0);
    }

    // ---------------------------------------------------------------
    // Contact list window
    // ---------------------------------------------------------------
    function buildMain() {
        const root = document.createElement('div');
        root.className = 'msg-app';

        const header = document.createElement('div');
        header.className = 'msg-header';
        const avatar = document.createElement('img');
        avatar.src = XP.icons.messenger;
        avatar.alt = '';
        const me = document.createElement('div');
        me.className = 'msg-me';
        const name = document.createElement('b');
        name.textContent = 'csabi';
        const statusRow = document.createElement('div');
        statusRow.className = 'msg-status-row';
        const ownDot = dotEl('online');
        const select = document.createElement('select');
        select.className = 'msg-status';
        select.setAttribute('aria-label', 'My status');
        ['Online', 'Busy', 'Away'].forEach(label => {
            const opt = document.createElement('option');
            opt.value = label.toLowerCase();
            opt.textContent = label;
            select.appendChild(opt);
        });
        statusRow.append(ownDot, select);
        me.append(name, statusRow);
        header.append(avatar, me);
        root.appendChild(header);

        const list = document.createElement('div');
        list.className = 'msg-list';
        const head = document.createElement('div');
        head.className = 'msg-list-head';
        head.textContent = `Contacts (${contacts.length})`;
        list.appendChild(head);

        const selfRow = { dot: null, statusEl: null };
        contacts.forEach(contact => {
            const row = document.createElement('div');
            row.className = 'msg-contact';
            row.tabIndex = 0;
            row.innerHTML = personIcon(contact.color);
            const dot = dotEl(contact.dot);
            const text = document.createElement('span');
            text.className = 'msg-ctext';
            const cname = document.createElement('span');
            cname.className = 'msg-cname';
            cname.textContent = contact.name;
            const cstatus = document.createElement('span');
            cstatus.className = 'msg-cstatus';
            cstatus.textContent = ` (${contact.status})`;
            text.append(cname, cstatus);
            row.append(dot, text);

            if (contact.self) {
                selfRow.dot = dot;
                selfRow.statusEl = cstatus;
            } else {
                row.title = `Double-click to chat with ${contact.name}`;
                row.addEventListener('dblclick', () => openChat(contact));
                // touch screens: a single tap opens (no double-tap needed),
                // but a scroll gesture should not
                let tapStart = null;
                row.addEventListener('pointerdown', (e) => {
                    if (e.pointerType !== 'mouse') tapStart = { x: e.clientX, y: e.clientY };
                });
                row.addEventListener('pointerup', (e) => {
                    if (e.pointerType === 'mouse' || !tapStart) return;
                    const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 8;
                    tapStart = null;
                    if (!moved) openChat(contact);
                });
                row.addEventListener('keydown', (e) => { if (e.key === 'Enter') openChat(contact); });
            }
            list.appendChild(row);
        });
        root.appendChild(list);

        select.addEventListener('change', () => {
            const kind = select.value;
            ownDot.className = `msg-dot ${kind}`;
            selfRow.dot.className = `msg-dot ${kind}`;
            const label = select.options[select.selectedIndex].textContent;
            selfRow.statusEl.textContent = ` (${label})`;
        });

        const bottom = document.createElement('div');
        bottom.className = 'msg-bottom';
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'xp-btn msg-add';
        add.textContent = 'Add a Contact';
        add.addEventListener('click', () => XP.messageBox('Windows Messenger',
            'This is a tribute — the trio is already here.', { icon: 'info' }));
        bottom.appendChild(add);
        root.appendChild(bottom);

        const entry = openWindow({
            id: ID,
            title: 'Windows Messenger',
            icon: XP.icons.messenger,
            content: root,
            width: 300,
            height: 480,
            onClose: () => { main = null; }
        });
        main = { entry };
    }

    function open() {
        if (!main) buildMain();
        else focusWindow(ID);
    }

    XP.register(ID, { name: 'Windows Messenger', icon: XP.icons.messenger, open });
})();
