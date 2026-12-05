// ===== Calculator (calc.exe) — XP standard calculator =====
// Loaded before main/script.js; calls its globals only at run time.

(() => {
    const ID = 'calc';

    function open() {
        if (openWindows.has(ID)) {
            focusWindow(ID);
            return;
        }

        // ----- state (immediate-execution logic) -----
        let cur = '0';          // display string
        let acc = null;         // pending accumulator
        let op = null;          // pending operator
        let repOp = null;       // last operator (for repeated '=')
        let repVal = null;      // last operand (for repeated '=')
        let fresh = true;       // next digit starts a new entry
        let mem = 0;
        let err = false;

        const value = () => parseFloat(cur);

        function fmt(n) {
            if (!isFinite(n)) return null;
            if (n === 0) return '0';
            const abs = Math.abs(n);
            if (abs >= 1e16 || abs < 1e-9) {
                return n.toExponential(9).replace(/\.?0+e/, 'e');
            }
            return String(parseFloat(n.toPrecision(16)));
        }

        function compute(a, o, b) {
            if (o === '+') return a + b;
            if (o === '-') return a - b;
            if (o === '*') return a * b;
            if (o === '/') {
                if (b === 0) return 'Cannot divide by zero.';
                return a / b;
            }
            return b;
        }

        function showError(msg) {
            err = true;
            cur = msg;
            acc = null;
            op = null;
            render();
        }

        function setResult(n) {
            const s = fmt(n);
            if (s === null) { showError('Overflow.'); return false; }
            cur = s;
            return true;
        }

        // ----- operations -----
        function digit(d) {
            if (err) return;
            if (fresh) {
                cur = d;
                fresh = false;
            } else {
                if (cur.replace(/[-.]/g, '').length >= 16) return;
                cur = cur === '0' ? d : cur + d;
            }
            render();
        }

        function dot() {
            if (err) return;
            if (fresh) { cur = '0.'; fresh = false; }
            else if (!cur.includes('.')) cur += '.';
            render();
        }

        function operator(o) {
            if (err) return;
            if (op !== null && !fresh) {
                const r = compute(acc, op, value());
                if (typeof r === 'string') { showError(r); return; }
                acc = r;
                if (!setResult(r)) return;
            } else {
                acc = value();
            }
            op = o;
            fresh = true;
            render();
        }

        function equals() {
            if (err) return;
            let a, o, b;
            if (op !== null) {
                a = acc; o = op; b = value();
                repOp = o; repVal = b;
                acc = null; op = null;
            } else if (repOp !== null) {
                a = value(); o = repOp; b = repVal;
            } else {
                // just a number on the display: '=' confirms it
                const v = value();
                fresh = true;
                render();
                checkEggs(v);
                return;
            }
            const r = compute(a, o, b);
            if (typeof r === 'string') { showError(r); return; }
            if (!setResult(r)) return;
            fresh = true;
            render();
            checkEggs(r);
        }

        // musical numbers
        function checkEggs(r) {
            if (r === 39) flashMiku();
            else if (r === 3939) Eggs.summon('miku');
            else if (r === 401) Eggs.summon('teto');
        }

        function percent() {
            if (err) return;
            const v = value();
            if (op === '+' || op === '-') {
                if (!setResult(acc * v / 100)) return;
            } else if (op === '*' || op === '/') {
                const r = compute(acc, op, v / 100);
                if (typeof r === 'string') { showError(r); return; }
                repOp = op; repVal = v / 100;
                acc = null; op = null;
                if (!setResult(r)) return;
            } else {
                cur = '0';
            }
            fresh = true;
            render();
        }

        function sqrt() {
            if (err) return;
            const v = value();
            if (v < 0) { showError('Invalid input for function.'); return; }
            if (!setResult(Math.sqrt(v))) return;
            fresh = true;
            render();
        }

        function recip() {
            if (err) return;
            const v = value();
            if (v === 0) { showError('Cannot divide by zero.'); return; }
            if (!setResult(1 / v)) return;
            fresh = true;
            render();
        }

        function negate() {
            if (err || cur === '0') return;
            cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur;
            render();
        }

        function backspace() {
            if (err || fresh) return;
            cur = cur.slice(0, -1);
            if (cur === '' || cur === '-') cur = '0';
            render();
        }

        function ce() {
            err = false;
            cur = '0';
            fresh = true;
            render();
        }

        function clearAll() {
            err = false;
            cur = '0';
            acc = null; op = null;
            repOp = null; repVal = null;
            fresh = true;
            render();
        }

        function memClear() { if (!err) { mem = 0; render(); } }
        function memRecall() { if (!err) { cur = fmt(mem); fresh = true; render(); } }
        function memStore() { if (!err) { mem = value(); render(); } }
        function memAdd() { if (!err) { mem += value(); render(); } }

        // ----- clipboard -----
        function legacyCopy(text) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch { /* ignore */ }
            ta.remove();
        }

        function copy() {
            const text = display.textContent;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
            } else {
                legacyCopy(text);
            }
        }

        function paste() {
            if (err) return;
            const applyText = (text) => {
                if (err) return;
                const t = String(text).trim();
                if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return;
                const n = parseFloat(t);
                if (!isFinite(n)) return;
                cur = fmt(n);
                fresh = true;
                render();
            };
            if (navigator.clipboard && navigator.clipboard.readText) {
                navigator.clipboard.readText().then(applyText).catch(() => { /* blocked */ });
            }
        }

        // ----- UI -----
        const app = document.createElement('div');
        app.className = 'calc-app';

        const menu = XP.menuBar([
            {
                label: 'Edit', items: [
                    { label: 'Copy', shortcut: 'Ctrl+C', action: copy },
                    { label: 'Paste', shortcut: 'Ctrl+V', action: paste }
                ]
            },
            {
                label: 'View', items: [
                    { label: 'Standard', checked: () => true }
                ]
            },
            {
                label: 'Help', items: [
                    {
                        label: 'About Calculator', action: () => XP.messageBox(
                            'About Calculator',
                            'csabi.zip Calculator\nA tiny tribute to the XP standard calculator.\nSome results are more musical than others.',
                            { icon: 'info' })
                    }
                ]
            }
        ]);
        app.appendChild(menu);

        const displayWrap = document.createElement('div');
        displayWrap.className = 'calc-display-wrap';
        const display = document.createElement('div');
        display.className = 'calc-display';
        display.textContent = '0';
        displayWrap.appendChild(display);
        app.appendChild(displayWrap);

        function flashMiku() {
            displayWrap.querySelectorAll('.calc-flash').forEach(f => f.remove());
            const flash = document.createElement('div');
            flash.className = 'calc-flash';
            flash.textContent = 'ミク';
            displayWrap.appendChild(flash);
            setTimeout(() => flash.remove(), 1000);
        }

        const memRow = document.createElement('div');
        memRow.className = 'calc-memrow';
        const memBox = document.createElement('div');
        memBox.className = 'calc-mem';
        memRow.appendChild(memBox);
        app.appendChild(memRow);

        function render() {
            display.textContent = cur;
            display.classList.toggle('error', err);
            memBox.textContent = mem !== 0 ? 'M' : '';
        }

        // [label, css class, action]
        const keys = [
            ['Backspace', 'wide', backspace], ['CE', 'wide', ce], ['C', 'wide', clearAll],
            ['MC', '', memClear], ['7', 'digit', () => digit('7')], ['8', 'digit', () => digit('8')], ['9', 'digit', () => digit('9')], ['/', 'op', () => operator('/')], ['sqrt', '', sqrt],
            ['MR', '', memRecall], ['4', 'digit', () => digit('4')], ['5', 'digit', () => digit('5')], ['6', 'digit', () => digit('6')], ['*', 'op', () => operator('*')], ['%', '', percent],
            ['MS', '', memStore], ['1', 'digit', () => digit('1')], ['2', 'digit', () => digit('2')], ['3', 'digit', () => digit('3')], ['-', 'op', () => operator('-')], ['1/x', '', recip],
            ['M+', '', memAdd], ['0', 'digit', () => digit('0')], ['+/-', '', negate], ['.', '', dot], ['+', 'op', () => operator('+')], ['=', 'op', equals]
        ];

        const grid = document.createElement('div');
        grid.className = 'calc-grid';
        keys.forEach(([label, cls, action]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'calc-btn' + (cls ? ' ' + cls : '');
            b.textContent = label;
            b.setAttribute('aria-label', label);
            b.addEventListener('click', action);
            grid.appendChild(b);
        });
        app.appendChild(grid);

        // ----- keyboard (only while this window is focused) -----
        function onKey(e) {
            if (!openWindows.has(ID) || !isFocused(ID)) return;
            if (e.ctrlKey || e.metaKey) {
                const k = e.key.toLowerCase();
                if (k === 'c') { copy(); e.preventDefault(); }
                else if (k === 'v') { paste(); e.preventDefault(); }
                return;
            }
            if (e.altKey) return;
            const t = e.target;
            if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
            const k = e.key;
            if (/^[0-9]$/.test(k)) digit(k);
            else if (k === '.' || k === ',') dot();
            else if (k === '+' || k === '-' || k === '*' || k === '/') operator(k);
            else if (k === 'Enter' || k === '=') equals();
            else if (k === 'Escape') clearAll();
            else if (k === 'Backspace') backspace();
            else if (k === 'Delete') ce();
            else if (k === '%') percent();
            else return;
            e.preventDefault();
        }
        document.addEventListener('keydown', onKey);

        const entry = openWindow({
            id: ID,
            title: 'Calculator',
            icon: XP.icons.calculator,
            content: app,
            width: 260,
            height: 280,
            resizable: false,
            onClose: () => document.removeEventListener('keydown', onKey)
        });
        XP.autoSize(entry);
        render();
    }

    XP.register(ID, { name: 'Calculator', icon: XP.icons.calculator, open });
})();
