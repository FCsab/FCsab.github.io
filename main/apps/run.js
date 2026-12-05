// ===== Run =====
// The classic Run box: program aliases, winver, and a few secret commands.

(() => {
    const ID = 'run';

    const ALIASES = {
        notepad: 'notepad',
        calc: 'calc',
        cmd: 'cmd',
        mspaint: 'mspaint', paint: 'mspaint',
        winmine: 'winmine', minesweeper: 'winmine',
        sol: 'sol', solitaire: 'sol',
        taskmgr: 'taskmgr',
        wmplayer: 'wmplayer', mplayer: 'wmplayer',
        iexplore: 'iexplore', ie: 'iexplore',
        msmsgs: 'msmsgs', messenger: 'msmsgs',
        control: 'display', 'desk.cpl': 'display',
        'timedate.cpl': 'datetime',
        charmap: 'charmap',
        help: 'help',
        explorer: 'mycomputer', mycomputer: 'mycomputer',
        mydocs: 'mydocuments', documents: 'mydocuments',
        recycle: 'recyclebin'
    };

    const history = [];      // MRU list for the dropdown arrow
    let currentInput = null;

    function remember(cmd) {
        const i = history.findIndex(x => x.toLowerCase() === cmd.toLowerCase());
        if (i !== -1) history.splice(i, 1);
        history.unshift(cmd);
        if (history.length > 8) history.pop();
    }

    function submit(raw) {
        const cmd = raw.toLowerCase();
        remember(raw);

        if (cmd === 'snake') {
            closeWindow(ID);
            if (window.openSnake) window.openSnake();
            return;
        }
        if (cmd === 'winver') {
            closeWindow(ID);
            XP.messageBox('About Windows',
                'csabi.zip\nWindows XP tribute edition\nVersion 2005 (Build 2600 : Service Pack 2)');
            return;
        }
        if (cmd === 'miku' || cmd === 'teto' || cmd === 'neru') {
            closeWindow(ID);
            Eggs.summon(cmd);
            return;
        }
        if (cmd === 'baka' || cmd === '39') {
            closeWindow(ID);
            Eggs.summon('trio');
            return;
        }
        if (cmd === 'bsod') {
            closeWindow(ID);
            Eggs.bsod();
            return;
        }
        if (cmd === 'matrix') {
            closeWindow(ID);
            Eggs.matrix();
            return;
        }
        const target = ALIASES[cmd];
        if (target) {
            closeWindow(ID);
            XP.launch(target);
            return;
        }
        XP.messageBox('Run',
            `Windows cannot find '${raw}'. Make sure you typed the name correctly, and then try again.`,
            { icon: 'error' });
    }

    function open(arg) {
        // ----- UI -----
        const root = document.createElement('form');
        root.className = 'run-root';

        const top = document.createElement('div');
        top.className = 'run-top';
        const icon = document.createElement('img');
        icon.className = 'run-icon';
        icon.src = XP.icons.run;
        icon.alt = '';
        const text = document.createElement('p');
        text.className = 'run-text';
        text.textContent = 'Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.';
        top.append(icon, text);

        const field = document.createElement('div');
        field.className = 'xp-field inline';
        const openLabel = document.createElement('span');
        openLabel.textContent = 'Open:';

        const combo = document.createElement('div');
        combo.className = 'run-combo';
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'xp-input run-input';
        input.spellcheck = false;
        input.setAttribute('autocorrect', 'off');
        input.setAttribute('autocapitalize', 'off');
        input.setAttribute('aria-label', 'Open');
        const arrow = document.createElement('button');
        arrow.type = 'button';
        arrow.className = 'run-arrow';
        arrow.tabIndex = -1;
        arrow.setAttribute('aria-label', 'Previous commands');
        arrow.textContent = '▼';
        const list = document.createElement('ul');
        list.className = 'run-list';
        list.hidden = true;
        combo.append(input, arrow, list);
        field.append(openLabel, combo);

        const buttons = document.createElement('div');
        buttons.className = 'xp-dialog-buttons run-buttons';
        const okBtn = document.createElement('button');
        okBtn.type = 'submit';
        okBtn.className = 'xp-btn';
        okBtn.textContent = 'OK';
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'xp-btn';
        cancelBtn.textContent = 'Cancel';
        buttons.append(okBtn, cancelBtn);

        root.append(top, field, buttons);

        // ----- MRU dropdown -----
        let outside = null;

        function hideList() {
            list.hidden = true;
            if (outside) {
                document.removeEventListener('pointerdown', outside);
                outside = null;
            }
        }

        function showList() {
            if (!history.length) { input.focus(); return; }
            list.replaceChildren();
            history.forEach(cmd => {
                const li = document.createElement('li');
                li.textContent = cmd;
                li.addEventListener('click', () => {
                    input.value = cmd;
                    hideList();
                    input.focus();
                });
                list.appendChild(li);
            });
            list.hidden = false;
            outside = (e) => { if (!combo.contains(e.target)) hideList(); };
            document.addEventListener('pointerdown', outside);
        }

        arrow.addEventListener('click', () => { list.hidden ? showList() : hideList(); });

        // ----- events -----
        root.addEventListener('submit', (e) => {
            e.preventDefault();
            const raw = input.value.trim();
            if (raw) submit(raw);
        });
        cancelBtn.addEventListener('click', () => closeWindow(ID));
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.preventDefault(); closeWindow(ID); }
        });

        const entry = openWindow({
            id: ID, title: 'Run', icon: XP.icons.run,
            content: root, width: 360, height: 200,
            resizable: false, maximizeOnSmall: true,
            onClose: () => { currentInput = null; hideList(); }
        });
        XP.autoSize(entry);
        // If Run was already open, openWindow returned the existing window and
        // the form built above was discarded — prefill the live input instead.
        const live = entry.win.contains(input) ? input : currentInput;
        currentInput = live;
        if (live) {
            if (arg) live.value = String(arg);
            setTimeout(() => { live.focus(); live.select(); }, 0);
        }
    }

    XP.register(ID, { name: 'Run', icon: XP.icons.run, open });
})();
