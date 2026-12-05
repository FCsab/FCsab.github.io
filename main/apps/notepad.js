// ===== Notepad =====
// Classic XP Notepad over XP.docs ("My Documents"). Includes the real
// ".LOG" easter egg: such files get a timestamp line appended on every open.

(() => {
    const ID = 'notepad';
    let current = null;   // state of the open Notepad window (module-level api ref)

    const pad = n => String(n).padStart(2, '0');

    // "12:34 2026-12-05", like Notepad's Time/Date command
    function timeStamp() {
        const d = new Date();
        return `${pad(d.getHours())}:${pad(d.getMinutes())} ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    function open(filename) {
        if (current && openWindows.has(ID)) {
            focusWindow(ID);
            // use the open window's api, not this invocation's hoisted closures
            if (filename) current.openFile(filename);
            return;
        }

        // ----- UI -----
        const root = document.createElement('div');
        root.className = 'np-root';

        const ta = document.createElement('textarea');
        ta.className = 'np-text';
        ta.spellcheck = false;
        ta.wrap = 'off';
        ta.setAttribute('autocorrect', 'off');
        ta.setAttribute('autocapitalize', 'off');

        const status = document.createElement('div');
        status.className = 'xp-statusbar np-status';
        const grow = document.createElement('span');
        grow.className = 'grow';
        const pos = document.createElement('span');
        pos.className = 'np-pos';
        pos.textContent = 'Ln 1, Col 1';
        status.append(grow, pos);

        const state = {
            entry: null, filename: null, dirty: false,
            wrap: false, showStatus: true, lastFind: ''
        };

        // ----- helpers -----
        function updateTitle() {
            const title = `${state.dirty ? '*' : ''}${state.filename || 'Untitled'} - Notepad`;
            state.entry.win.querySelector('.xp-title').textContent = title;
            state.entry.task.title = title;
            state.entry.task.querySelector('span').textContent = title;
        }

        function setDirty(v) {
            state.dirty = v;
            updateTitle();
        }

        function updatePos() {
            const lines = ta.value.slice(0, ta.selectionStart).split('\n');
            pos.textContent = `Ln ${lines.length}, Col ${lines[lines.length - 1].length + 1}`;
        }

        async function save() {
            if (state.filename) {
                XP.docs.write(state.filename, ta.value);
                setDirty(false);
                return true;
            }
            return saveAs();
        }

        async function saveAs() {
            const name = await XP.fileDialog('save', state.filename || 'Untitled.txt');
            if (!name) return false;
            state.filename = name;
            XP.docs.write(name, ta.value);
            setDirty(false);
            return true;
        }

        // Returns true when it is ok to throw the current buffer away.
        async function confirmDiscard() {
            if (!state.dirty) return true;
            const answer = await XP.messageBox('Notepad',
                `The text in the ${state.filename || 'Untitled'} file has changed.\n\nDo you want to save the changes?`,
                { icon: 'warn', buttons: ['Yes', 'No', 'Cancel'] });
            if (answer === 'Yes') return save();
            return answer === 'No';
        }

        function loadFile(name) {
            const real = XP.docs.find(name);
            if (!real) {
                XP.messageBox('Notepad', `Cannot find the ${name} file.`, { icon: 'warn' });
                return;
            }
            let text = XP.docs.read(real) || '';
            state.filename = real;
            ta.value = text;
            setDirty(false);
            // Real Notepad feature: .LOG files get a timestamp on every open.
            if (/^\.LOG/i.test(text)) {
                ta.value = text.replace(/\s+$/, '') + '\r\n' + timeStamp() + '\r\n';
                setDirty(true);
            }
            ta.setSelectionRange(0, 0);
            ta.scrollTop = 0;
            updatePos();
        }

        async function openFile(name) {
            if (await confirmDiscard()) loadFile(name);
        }

        async function newFile() {
            if (!(await confirmDiscard())) return;
            state.filename = null;
            ta.value = '';
            setDirty(false);
            updatePos();
            ta.focus();
        }

        async function openDialog() {
            if (!(await confirmDiscard())) return;
            const name = await XP.fileDialog('open');
            if (name) loadFile(name);
        }

        async function exit() {
            if (await confirmDiscard()) closeWindow(ID);
        }

        function undo() {
            ta.focus();
            document.execCommand('undo');
        }

        function insertStamp() {
            ta.focus();
            const stamp = timeStamp();
            // insertText keeps the native undo stack; setRangeText is the fallback
            if (!document.execCommand('insertText', false, stamp)) {
                ta.setRangeText(stamp, ta.selectionStart, ta.selectionEnd, 'end');
                ta.dispatchEvent(new Event('input', { bubbles: true }));
            }
            updatePos();
        }

        function findNext(query) {
            const hay = ta.value.toLowerCase();
            const needle = query.toLowerCase();
            let idx = hay.indexOf(needle, ta.selectionEnd);
            if (idx === -1) idx = hay.indexOf(needle);   // wrap around
            if (idx === -1) {
                XP.messageBox('Notepad', `Cannot find "${query}".`, { icon: 'info' });
                return;
            }
            ta.focus();
            ta.setSelectionRange(idx, idx + needle.length);
            updatePos();
        }

        async function findDialog() {
            const query = await XP.prompt('Find', 'Find what:', state.lastFind);
            if (!query) return;
            state.lastFind = query;
            findNext(query);
        }

        function toggleWrap() {
            state.wrap = !state.wrap;
            ta.wrap = state.wrap ? 'soft' : 'off';
            ta.classList.toggle('np-wrap', state.wrap);
        }

        function toggleStatus() {
            state.showStatus = !state.showStatus;
            status.hidden = !state.showStatus;
        }

        // ----- menu -----
        const menu = XP.menuBar([
            {
                label: 'File', items: [
                    { label: 'New', shortcut: 'Ctrl+N', action: newFile },
                    { label: 'Open...', shortcut: 'Ctrl+O', action: openDialog },
                    { label: 'Save', shortcut: 'Ctrl+S', action: save },
                    { label: 'Save As...', action: saveAs },
                    { sep: true },
                    { label: 'Download as .txt', action: () => XP.download(state.filename || 'Untitled.txt', ta.value) },
                    { sep: true },
                    { label: 'Exit', action: exit }
                ]
            },
            {
                label: 'Edit', items: [
                    { label: 'Undo', shortcut: 'Ctrl+Z', action: undo },
                    { sep: true },
                    { label: 'Find...', shortcut: 'Ctrl+F', action: findDialog },
                    { label: 'Time/Date', shortcut: 'F5', action: insertStamp }
                ]
            },
            {
                label: 'Format', items: [
                    { label: 'Word Wrap', checked: () => state.wrap, action: toggleWrap }
                ]
            },
            {
                label: 'View', items: [
                    { label: 'Status Bar', checked: () => state.showStatus, action: toggleStatus }
                ]
            }
        ]);

        root.append(menu, ta, status);

        // ----- events (all on window content, so close cleans them up) -----
        ta.addEventListener('input', () => { setDirty(true); updatePos(); });
        ['keyup', 'click', 'select', 'focus'].forEach(ev => ta.addEventListener(ev, updatePos));

        root.addEventListener('keydown', (e) => {
            if (e.key === 'F5') { e.preventDefault(); insertStamp(); return; }
            if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
            const key = e.key.toLowerCase();
            if (key === 'f') { e.preventDefault(); findDialog(); }
            else if (key === 's') { e.preventDefault(); save(); }
            else if (key === 'n') { e.preventDefault(); newFile(); }
            else if (key === 'o') { e.preventDefault(); openDialog(); }
        });

        // ----- window -----
        state.entry = openWindow({
            id: ID, title: 'Untitled - Notepad', icon: XP.icons.notepad,
            content: root, width: 640, height: 480,
            onClose: () => { current = null; }
        });
        current = state;
        state.openFile = openFile;
        updateTitle();
        updatePos();
        if (filename) loadFile(filename);
        setTimeout(() => ta.focus(), 0);
    }

    XP.register(ID, { name: 'Notepad', icon: XP.icons.notepad, open });
})();
