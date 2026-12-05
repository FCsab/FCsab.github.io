// ===== Internet Explorer 6 (tribute) =====
// Loaded before main/script.js; calls openWindow/closeWindow only at run time.
// The home page is an internal DOM "csabi.zip portal"; typed URLs load in an iframe.

(() => {
    const ID = 'iexplore';
    const HOME = 'about:portal';
    let state = null;

    // ---------------------------------------------------------------
    // Toolbar glyphs (original inline SVGs)
    // ---------------------------------------------------------------
    const icon = (body) => 'data:image/svg+xml,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`);

    const glyphs = {
        back: icon('<path d="M14 3L4 12l10 9v-6h7V9h-7z" fill="#2f9a3a" stroke="#1c5e24" stroke-width="1" stroke-linejoin="round"/>'),
        forward: icon('<path d="M10 3l10 9-10 9v-6H3V9h7z" fill="#2f9a3a" stroke="#1c5e24" stroke-width="1" stroke-linejoin="round"/>'),
        stop: icon('<circle cx="12" cy="12" r="9.5" fill="#d23b2b" stroke="#8a1f14"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
        refresh: icon('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" fill="none" stroke="#2f9a3a" stroke-width="2.4"/><path d="M19.8 2.8v4.6h-4.6" fill="none" stroke="#2f9a3a" stroke-width="2.2" stroke-linejoin="round"/>'),
        home: icon('<path d="M2.5 12L12 3.5 21.5 12" fill="none" stroke="#1c56c4" stroke-width="2.2" stroke-linecap="round"/><path d="M6 11.5V20h12v-8.5" fill="#fff" stroke="#1c56c4" stroke-width="1.6"/><rect x="10" y="14" width="4" height="6" fill="#3a6ea5"/>'),
        go: icon('<path d="M4 12h13M12 5l7 7-7 7" fill="none" stroke="#2f9a3a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')
    };

    // ---------------------------------------------------------------
    // Address handling
    // ---------------------------------------------------------------
    function normalize(raw) {
        let s = String(raw == null ? '' : raw).trim();
        if (!s) return null;
        if (s === HOME) return HOME;
        if (/^about:/i.test(s)) return s;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
            // internal pages stay relative, everything else gets https://
            if (!/\.html?$/i.test(s) && !/^(japan|oneletrajz)\//i.test(s)) s = 'https://' + s;
        }
        try {
            const u = new URL(s, location.href);
            if (/^(www\.)?csabi\.zip$/i.test(u.host)) return HOME;
        } catch { return null; }
        return s;
    }

    function absolute(addr) {
        try { return new URL(addr, location.href).href; } catch { return addr; }
    }

    // ---------------------------------------------------------------
    // Rendering / navigation
    // ---------------------------------------------------------------
    function setTitle(text) {
        const t = `${text} - Microsoft Internet Explorer`;
        state.entry.win.querySelector('.xp-title').textContent = t;
        state.entry.task.title = t;
        const label = state.entry.task.querySelector('span');
        if (label) label.textContent = t;
    }

    function updateButtons() {
        state.backBtn.disabled = state.hIndex <= 0;
        state.fwdBtn.disabled = state.hIndex >= state.hist.length - 1;
    }

    function render(addr) {
        state.current = addr;
        const home = addr === HOME;
        state.portal.style.display = home ? '' : 'none';
        state.frame.style.display = home ? 'none' : '';
        state.info.hidden = home;
        state.address.value = home ? 'http://www.csabi.zip/' : addr;
        if (!home && state.frame.getAttribute('src') !== absolute(addr)) {
            state.frame.src = absolute(addr);
        }
        state.status.textContent = home ? 'Done' : addr;
        setTitle(home ? 'csabi.zip portal' : addr);
        updateButtons();
    }

    function navigate(addr, push = true) {
        const target = normalize(addr);
        if (!target) return;
        if (push) {
            state.hist = state.hist.slice(0, state.hIndex + 1);
            state.hist.push(target);
            state.hIndex = state.hist.length - 1;
        }
        render(target);
    }

    function goHome() { navigate(HOME); }

    function refresh() {
        if (state.current === HOME) render(HOME);
        else state.frame.src = state.frame.src;
    }

    function stop() {
        if (state.current !== HOME) {
            state.frame.src = 'about:blank';
            state.status.textContent = 'Stopped';
        }
    }

    // ---------------------------------------------------------------
    // The csabi.zip portal (home page, pure DOM)
    // ---------------------------------------------------------------
    function buildPortal() {
        const portal = document.createElement('div');
        portal.className = 'ie-portal';

        const banner = document.createElement('div');
        banner.className = 'ie-banner';
        banner.innerHTML = '<h1>Welcome to csabi.zip</h1>' +
            '<p>Your gateway to the good stuff &mdash; est. 2004, permanently under construction</p>';
        portal.appendChild(banner);

        const about = document.createElement('div');
        about.className = 'ie-section';
        about.innerHTML = '<h2>&#x2605; Who is csabi?</h2>' +
            '<p class="ie-about">Hi, I\'m csabi. This is my little corner of the web: part shrine to ' +
            'Windows XP, part Japanese practice ground, part r&eacute;sum&eacute;. Everything here runs on ' +
            'nostalgia and vanilla JavaScript. Poke around, break nothing, and tell the leek I said hi.</p>';
        portal.appendChild(about);

        const links = document.createElement('div');
        links.className = 'ie-section';
        const h2 = document.createElement('h2');
        h2.innerHTML = '&#x2605; Cool Links';
        links.appendChild(h2);
        const cards = document.createElement('div');
        cards.className = 'ie-cards';

        const tiles = [
            {
                img: 'img/japan.png', title: 'Japanese Practice', desc: 'Kana &amp; kanji drills',
                action: () => openWindow({ id: 'japanese', title: '日本語 Practice', icon: 'img/japan.png', url: 'japan.html' })
            },
            {
                img: XP.icons.txt, title: '&Ouml;n&eacute;letrajz', desc: 'The official paperwork',
                action: () => openWindow({ id: 'oneletrajz', title: 'Önéletrajz', icon: XP.icons.txt, url: 'oneletrajz.html' })
            },
            {
                img: 'img/instagram.png', title: 'Instagram', desc: '@csabi.zip',
                action: () => window.open('https://www.instagram.com/csabi.zip', '_blank', 'noopener')
            },
            {
                img: 'img/spotify.png', title: 'Spotify', desc: 'What I listen to',
                action: () => window.open('https://open.spotify.com/user/31khlgxohmflp7tkwtbr4shpaidm', '_blank', 'noopener')
            },
            {
                img: 'img/steam.png', title: 'Steam', desc: 'csabidotzip',
                action: () => window.open('https://steamcommunity.com/id/csabidotzip/', '_blank', 'noopener')
            },
            {
                img: 'img/github.png', title: 'GitHub', desc: 'FCsab',
                action: () => window.open('https://github.com/FCsab', '_blank', 'noopener')
            },
            {
                img: XP.icons.computer, title: 'About this desktop', desc: 'System Properties',
                action: () => openAbout()
            }
        ];
        tiles.forEach(tile => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'ie-card';
            card.innerHTML = `<img alt="" src="${tile.img}"><span><b>${tile.title}</b><small>${tile.desc}</small></span>`;
            card.addEventListener('click', tile.action);
            cards.appendChild(card);
        });
        links.appendChild(cards);
        portal.appendChild(links);

        const counterRow = document.createElement('div');
        counterRow.className = 'ie-counter-row';
        counterRow.innerHTML = '<span>You are visitor</span><span class="ie-counter">#000039</span>' +
            '<span>(mostly me, refreshing)</span>';
        portal.appendChild(counterRow);

        const footer = document.createElement('div');
        footer.className = 'ie-footer';
        const guest = document.createElement('button');
        guest.type = 'button';
        guest.className = 'ie-link';
        guest.textContent = 'Sign the guestbook';
        guest.addEventListener('click', () => XP.messageBox('Guestbook',
            'The guestbook is full.\nIt has one entry: "first!" — Neru, 2004.', { icon: 'info' }));
        footer.appendChild(guest);
        footer.appendChild(document.createTextNode(' · © 2004 csabi.zip · Best viewed in IE6 at 1024×768'));
        portal.appendChild(footer);

        return portal;
    }

    // ---------------------------------------------------------------
    // Window chrome
    // ---------------------------------------------------------------
    function toolbarButton(glyph, label, action) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ie-tbtn';
        b.innerHTML = `<img alt="" src="${glyph}"><span></span>`;
        b.querySelector('span').textContent = label;
        b.title = label;
        b.addEventListener('click', action);
        return b;
    }

    function build() {
        const root = document.createElement('div');
        root.className = 'ie-app';

        const menu = XP.menuBar([
            {
                label: 'File', items: [
                    { label: 'New Window', action: () => open() },
                    { sep: true },
                    { label: 'Close', shortcut: 'Alt+F4', action: () => closeWindow(ID) }
                ]
            },
            {
                label: 'Edit', items: [
                    { label: 'Cut', shortcut: 'Ctrl+X', disabled: () => true },
                    { label: 'Copy', shortcut: 'Ctrl+C', disabled: () => true },
                    { label: 'Paste', shortcut: 'Ctrl+V', disabled: () => true },
                    { sep: true },
                    { label: 'Select All', shortcut: 'Ctrl+A', disabled: () => true }
                ]
            },
            {
                label: 'View', items: [
                    { label: 'Refresh', shortcut: 'F5', action: refresh },
                    { label: 'Stop', shortcut: 'Esc', action: stop },
                    { sep: true },
                    { label: 'Source', disabled: () => true }
                ]
            },
            {
                label: 'Favorites', items: [
                    { label: 'csabi.zip portal', action: goHome },
                    { label: 'Japanese Practice', action: () => navigate('japan.html') },
                    { label: 'Önéletrajz', action: () => navigate('oneletrajz.html') },
                    { sep: true },
                    {
                        label: 'Add to Favorites...', action: () => XP.messageBox('Add to Favorites',
                            'This page is already in your heart.', { icon: 'info' })
                    }
                ]
            },
            {
                label: 'Tools', items: [
                    {
                        label: 'Internet Options...', action: () => XP.messageBox('Internet Options',
                            'There is only one option: enjoy the nostalgia.', { icon: 'info' })
                    },
                    { sep: true },
                    { label: 'Pop-up Blocker', checked: () => true, disabled: () => true }
                ]
            },
            {
                label: 'Help', items: [
                    {
                        label: 'About Internet Explorer', action: () => XP.messageBox('About Internet Explorer',
                            'Microsoft Internet Explorer 6\nTribute edition — 100% original nostalgia.', { icon: 'info' })
                    }
                ]
            }
        ]);
        root.appendChild(menu);

        const toolbar = document.createElement('div');
        toolbar.className = 'ie-toolbar';
        const backBtn = toolbarButton(glyphs.back, 'Back', () => {
            if (state.hIndex > 0) { state.hIndex--; render(state.hist[state.hIndex]); }
        });
        const fwdBtn = toolbarButton(glyphs.forward, 'Forward', () => {
            if (state.hIndex < state.hist.length - 1) { state.hIndex++; render(state.hist[state.hIndex]); }
        });
        const sep = () => {
            const s = document.createElement('div');
            s.className = 'ie-sep';
            return s;
        };
        toolbar.append(backBtn, fwdBtn, sep(),
            toolbarButton(glyphs.stop, 'Stop', stop),
            toolbarButton(glyphs.refresh, 'Refresh', refresh), sep(),
            toolbarButton(glyphs.home, 'Home', goHome));
        root.appendChild(toolbar);

        const addressRow = document.createElement('div');
        addressRow.className = 'ie-address-row';
        const label = document.createElement('label');
        label.textContent = 'Address';
        label.htmlFor = 'ie-address-input';
        const address = document.createElement('input');
        address.type = 'text';
        address.id = 'ie-address-input';
        address.className = 'ie-address';
        address.spellcheck = false;
        address.autocomplete = 'off';
        address.setAttribute('aria-label', 'Address');
        address.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') navigate(address.value);
            if (e.key === 'Escape') address.value = state.current === HOME ? 'http://www.csabi.zip/' : state.current;
        });
        address.addEventListener('focus', () => address.select());
        const go = toolbarButton(glyphs.go, 'Go', () => navigate(address.value));
        go.classList.add('ie-go');
        addressRow.append(label, address, go);
        root.appendChild(addressRow);

        const content = document.createElement('div');
        content.className = 'ie-content';

        const info = document.createElement('div');
        info.className = 'ie-infobar';
        info.hidden = true;
        const infoText = document.createElement('span');
        infoText.textContent = 'Some pages refuse to load in a frame.';
        const infoOpen = document.createElement('button');
        infoOpen.type = 'button';
        infoOpen.textContent = 'Open in new window';
        infoOpen.addEventListener('click', () => window.open(absolute(state.current), '_blank', 'noopener'));
        info.append(infoText, infoOpen);
        content.appendChild(info);

        const portal = buildPortal();
        content.appendChild(portal);

        const frame = document.createElement('iframe');
        frame.className = 'ie-frame';
        frame.title = 'Web content';
        frame.style.display = 'none';
        content.appendChild(frame);
        root.appendChild(content);

        const statusbar = document.createElement('div');
        statusbar.className = 'xp-statusbar';
        const status = document.createElement('span');
        status.className = 'grow';
        status.textContent = 'Done';
        const zone = document.createElement('span');
        zone.innerHTML = `<img alt="" src="${XP.icons.ie}" style="width:14px;height:14px;vertical-align:-2px"> Internet`;
        statusbar.append(status, zone);
        root.appendChild(statusbar);

        const entry = openWindow({
            id: ID,
            title: 'csabi.zip portal - Microsoft Internet Explorer',
            icon: XP.icons.ie,
            content: root,
            width: 860,
            height: 600,
            onClose: () => { state = null; }
        });

        state = {
            entry, root, address, frame, portal, info, status, backBtn, fwdBtn,
            hist: [HOME], hIndex: 0, current: HOME
        };
        render(HOME);
    }

    function open(url) {
        if (!state) build();
        else focusWindow(ID);
        if (url != null && String(url).trim()) navigate(String(url));
    }

    XP.register(ID, { name: 'Internet Explorer', icon: XP.icons.ie, open });
})();
