// ===== Character Map =====
// Pick characters from a few Unicode ranges, collect them, copy to clipboard.

(() => {
    const ID = 'charmap';

    const GROUPS = [
        { name: 'Latin', ranges: [[0x20, 0xFF]] },
        { name: 'Greek', ranges: [[0x391, 0x3C9]] },
        { name: 'Hiragana', ranges: [[0x3041, 0x3096]] },
        { name: 'Katakana', ranges: [[0x30A1, 0x30FA]] },
        { name: 'Box Drawing', ranges: [[0x2500, 0x257F]] },
        { name: 'Arrows + Symbols', ranges: [[0x2190, 0x21FF], [0x2600, 0x26FF]] }
    ];

    const hex = ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');

    function legacyCopy(text) {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        helper.remove();
        return ok;
    }

    function open() {
        let selected = null;
        let selectedCell = null;

        // ----- UI -----
        const root = document.createElement('div');
        root.className = 'cm-root';

        const groupRow = document.createElement('label');
        groupRow.className = 'xp-field inline';
        const groupLabel = document.createElement('span');
        groupLabel.textContent = 'Group:';
        const groupSelect = document.createElement('select');
        groupSelect.className = 'xp-input cm-select';
        GROUPS.forEach((g, i) => {
            const opt = document.createElement('option');
            opt.value = String(i);
            opt.textContent = g.name;
            groupSelect.appendChild(opt);
        });
        groupRow.append(groupLabel, groupSelect);

        const grid = document.createElement('div');
        grid.className = 'cm-grid';

        const mid = document.createElement('div');
        mid.className = 'cm-mid';

        const previewBox = document.createElement('div');
        previewBox.className = 'cm-preview-box';
        const preview = document.createElement('div');
        preview.className = 'cm-preview';
        preview.textContent = ' ';
        const code = document.createElement('div');
        code.className = 'cm-code';
        code.textContent = hex(' ');
        previewBox.append(preview, code);

        const copyCol = document.createElement('div');
        copyCol.className = 'cm-copycol';
        const copyLabel = document.createElement('span');
        copyLabel.textContent = 'Characters to copy:';
        const copyRow = document.createElement('div');
        copyRow.className = 'cm-copyrow';
        const copyInput = document.createElement('input');
        copyInput.type = 'text';
        copyInput.className = 'xp-input cm-copy';
        copyInput.spellcheck = false;
        const selectBtn = document.createElement('button');
        selectBtn.type = 'button';
        selectBtn.className = 'xp-btn cm-selectbtn';
        selectBtn.textContent = 'Select';
        selectBtn.disabled = true;
        copyRow.append(copyInput, selectBtn);
        copyCol.append(copyLabel, copyRow);

        mid.append(previewBox, copyCol);

        const buttons = document.createElement('div');
        buttons.className = 'cm-buttons';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'xp-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.disabled = true;
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'xp-btn';
        closeBtn.textContent = 'Close';
        buttons.append(copyBtn, closeBtn);

        root.append(groupRow, grid, mid, buttons);

        // ----- behaviour -----
        function setPreview(ch) {
            preview.textContent = ch;
            code.textContent = hex(ch);
        }

        function appendChar(ch) {
            copyInput.value += ch;
            copyBtn.disabled = false;
        }

        function renderGroup(index) {
            grid.replaceChildren();
            selected = null;
            selectedCell = null;
            selectBtn.disabled = true;
            setPreview(' ');
            GROUPS[index].ranges.forEach(([from, to]) => {
                for (let cp = from; cp <= to; cp++) {
                    const ch = String.fromCodePoint(cp);
                    const cell = document.createElement('button');
                    cell.type = 'button';
                    cell.className = 'cm-cell';
                    cell.textContent = ch;
                    cell.title = hex(ch);
                    cell.addEventListener('pointerenter', () => setPreview(ch));
                    cell.addEventListener('click', () => {
                        if (selectedCell) selectedCell.classList.remove('sel');
                        selectedCell = cell;
                        cell.classList.add('sel');
                        selected = ch;
                        setPreview(ch);
                        selectBtn.disabled = false;
                    });
                    cell.addEventListener('dblclick', () => appendChar(ch));
                    grid.appendChild(cell);
                }
            });
            grid.scrollTop = 0;
        }

        groupSelect.addEventListener('change', () => renderGroup(Number(groupSelect.value)));
        grid.addEventListener('pointerleave', () => setPreview(selected || ' '));
        selectBtn.addEventListener('click', () => { if (selected) appendChar(selected); });
        copyInput.addEventListener('input', () => { copyBtn.disabled = !copyInput.value; });
        closeBtn.addEventListener('click', () => closeWindow(ID));

        copyBtn.addEventListener('click', async () => {
            const text = copyInput.value;
            if (!text) return;
            let ok = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                    ok = true;
                }
            } catch { ok = false; }
            if (!ok) ok = legacyCopy(text);
            if (ok) XP.messageBox('Character Map', 'Copied', { icon: 'info' });
            else XP.messageBox('Character Map', 'Could not copy to the clipboard.', { icon: 'warn' });
        });

        renderGroup(0);

        const entry = openWindow({
            id: ID, title: 'Character Map', icon: XP.icons.charmap,
            content: root, width: 440, height: 470,
            resizable: false, maximizeOnSmall: true
        });
        XP.autoSize(entry);
    }

    XP.register(ID, { name: 'Character Map', icon: XP.icons.charmap, open });
})();
