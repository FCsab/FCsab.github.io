// ===== Help and Support Center =====
// Original help topics, a search box that filters them, and a Secrets page
// with spoiler-blurred hints (click a hint to reveal it).

(() => {
    const ID = 'help';

    const TOPICS = [
        {
            id: 'welcome',
            title: 'Welcome to csabi.zip',
            html: `
                <h2>Welcome to csabi.zip</h2>
                <p>This desktop is a little Windows XP tribute that runs entirely in your
                browser. No installers, no updates, no "your PC will restart in 15 minutes".</p>
                <h3>Pick a task</h3>
                <ul class="hs-tasks">
                    <li><a href="#" data-launch="notepad">Write something in Notepad</a></li>
                    <li><a href="#" data-launch="cmd">Open a Command Prompt</a></li>
                    <li><a href="#" data-launch="display">Change the wallpaper or screen saver</a></li>
                    <li><a href="#" data-launch="taskmgr">See what is running in Task Manager</a></li>
                </ul>
                <p>Everything here is hand-made: the icons, the tunes, even the leeks.
                If you get lost, the topics on the left explain the basics — and the
                <b>Secrets</b> topic explains everything else.</p>`
        },
        {
            id: 'desktop',
            title: 'Using the desktop',
            html: `
                <h2>Using the desktop</h2>
                <h3>Icons</h3>
                <p>Double-click an icon to open it (on a touch screen, a single tap does the
                job). Drag icons anywhere; they snap back onto the grid. Drag on an empty
                part of the desktop to draw a selection box around several icons.</p>
                <h3>Windows</h3>
                <p>Drag a window by its blue title bar. The three buttons at the top right
                minimize, maximize and close it. Grab the bottom-right corner to resize.
                Double-click the title bar to maximize. The taskbar keeps one button per
                open window — click it to switch, click again to minimize.</p>
                <h3>Start menu</h3>
                <p>The green <b>start</b> button opens the Start menu: programs on the left,
                places like My Documents and My Computer on the right. Right-click the
                desktop for a shortcut menu, including <b>Properties</b>.</p>`
        },
        {
            id: 'documents',
            title: 'My Documents & Notepad',
            html: `
                <h2>My Documents &amp; Notepad</h2>
                <p>Files you save in Notepad live in <b>My Documents</b>, which is stored in
                your browser (localStorage). They survive reloads and restarts, but they
                stay on this device and in this browser — clearing site data clears them too.</p>
                <p>Deleting a file moves it to the <b>Recycle Bin</b>, where you can restore
                it or delete it for good. Notepad can also download a file as a real .txt
                if you want to keep it outside the browser.</p>
                <p>Notepad has a quiet little diary feature: if a file begins with a certain
                four-character magic word, Notepad stamps the current time at the bottom
                every time you open it. The <b>Secrets</b> topic knows the word.</p>`
        },
        {
            id: 'media',
            title: 'Windows Media Player',
            html: `
                <h2>Windows Media Player</h2>
                <p>The player ships with a handful of original chiptunes composed for this
                site, plus an <b>Open file...</b> option for audio and video files from your
                own computer. Nothing is uploaded anywhere — local files stay local.</p>
                <p>The visualizer dances along with whatever is playing. Some of the bundled
                songs are known to attract... visitors. Keep an eye on the taskbar.</p>`
        },
        {
            id: 'games',
            title: 'Games',
            html: `
                <h2>Games</h2>
                <h3>Minesweeper</h3>
                <p>Left-click to reveal a cell, right-click (or long-press) to flag a mine.
                Click a revealed number with the right count of flags around it to clear
                the rest. The smiley restarts the game; the LED counters show mines left
                and your time.</p>
                <h3>Solitaire</h3>
                <p>Classic Klondike, draw one card at a time. Drag cards between piles,
                double-click to send a card to the foundations, and stack all four suits
                from Ace to King to win. There is a scoring system and an undo.</p>
                <p>And if you feel stuck... old-school gamers know a certain code. Up, up,
                down, down... you know the rest. It does not work inside the games
                themselves — try it on the desktop.</p>`
        },
        {
            id: 'cmd',
            title: 'Command Prompt',
            html: `
                <h2>Command Prompt</h2>
                <p>Open it from Start &gt; All Programs &gt; Accessories, or type
                <b>cmd</b> in Run. The first command to try is <b>help</b> — it lists
                everything the prompt understands: dir, type, echo, ver, tree, ping,
                ipconfig, systeminfo, tasklist and more.</p>
                <p>It also understands a few words that appear in no manual. Some of them
                are harmless. One of them is <i>not</i>. The Secrets page has the list,
                blurred for your own protection.</p>`
        },
        {
            id: 'secrets',
            title: 'Secrets (spoilers)',
            html: `
                <h2>Secrets</h2>
                <p>This page is blurred on purpose. <b>Click a hint to reveal it</b> —
                consider yourself spoiled.</p>
                <div class="hs-hints">
                    <p class="hs-hint" tabindex="0">The Konami code on the desktop: &uarr;&uarr;&darr;&darr;&larr;&rarr;&larr;&rarr; B A, then Enter. Something slithers in.</p>
                    <p class="hs-hint" tabindex="0">Type miku, teto, neru or baka anywhere on the desktop (not in a text box) and the triple baka trio shows up.</p>
                    <p class="hs-hint" tabindex="0">Calculator: a result of 39 is a tribute (mi-ku). 3939 summons Miku herself; 401 brings Teto.</p>
                    <p class="hs-hint" tabindex="0">Minesweeper: type xyzzy, then press Shift+Enter. Watch the top-left pixel of the screen while you hover over cells.</p>
                    <p class="hs-hint" tabindex="0">Solitaire: Alt+Shift+2 wins the game instantly, cascade animation included.</p>
                    <p class="hs-hint" tabindex="0">Command Prompt extras: sudo, hack, matrix, and format c: (the last one is exactly as bad an idea as it sounds).</p>
                    <p class="hs-hint" tabindex="0">The D: drive in My Computer is labelled BAKA_X3 and holds four very suspicious .cda tracks.</p>
                    <p class="hs-hint" tabindex="0">Notepad: start a file with .LOG on its own first line and it becomes a timestamped diary.</p>
                    <p class="hs-hint" tabindex="0">Task Manager: end csrss.exe or winlogon.exe if you dare. Ending explorer.exe just hides the taskbar for a few seconds.</p>
                </div>`
        }
    ];

    function open() {
        if (openWindows.has(ID)) { focusWindow(ID); return; }

        const root = document.createElement('div');
        root.className = 'hs-root';

        // ----- blue header -----
        const header = document.createElement('div');
        header.className = 'hs-header';
        header.innerHTML = `
            <span class="hs-header-title">Help and Support Center</span>
            <span class="hs-header-site">csabi.zip</span>`;
        root.appendChild(header);

        // ----- search bar -----
        const searchRow = document.createElement('div');
        searchRow.className = 'hs-searchrow';
        searchRow.innerHTML = `
            <input class="xp-input hs-search" type="text" placeholder="Search" spellcheck="false" aria-label="Search help topics">
            <button type="button" class="xp-btn hs-searchbtn" aria-label="Search">&#8594;</button>`;
        const searchInput = searchRow.querySelector('.hs-search');
        root.appendChild(searchRow);

        // ----- body: topic list + content -----
        const body = document.createElement('div');
        body.className = 'hs-body';
        const list = document.createElement('div');
        list.className = 'hs-topics';
        const listTitle = document.createElement('div');
        listTitle.className = 'hs-topics-title';
        listTitle.textContent = 'Help Topics';
        list.appendChild(listTitle);
        const content = document.createElement('div');
        content.className = 'hs-content';
        body.append(list, content);
        root.appendChild(body);

        // plain-text version of each topic for searching
        const tmp = document.createElement('div');
        const searchText = TOPICS.map(t => {
            tmp.innerHTML = t.html;
            return `${t.title} ${tmp.textContent}`.toLowerCase();
        });

        let current = null;
        const items = [];

        function show(topic) {
            current = topic;
            content.innerHTML = topic.html;
            content.scrollTop = 0;
            items.forEach(it => it.el.classList.toggle('sel', it.topic === topic));
            content.querySelectorAll('[data-launch]').forEach(a => {
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    XP.launch(a.dataset.launch);
                });
            });
            content.querySelectorAll('.hs-hint').forEach(hint => {
                const reveal = () => hint.classList.toggle('hs-revealed');
                hint.addEventListener('click', reveal);
                hint.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
            });
        }

        TOPICS.forEach(topic => {
            const el = document.createElement('button');
            el.type = 'button';
            el.className = 'hs-topic';
            el.textContent = topic.title;
            el.addEventListener('click', () => show(topic));
            list.appendChild(el);
            items.push({ topic, el });
        });

        function filter() {
            const q = searchInput.value.trim().toLowerCase();
            let first = null;
            items.forEach((it, i) => {
                const hit = !q || searchText[i].includes(q);
                it.el.style.display = hit ? '' : 'none';
                if (hit && !first) first = it.topic;
            });
            return first;
        }

        searchInput.addEventListener('input', filter);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const first = filter();
                if (first) show(first);
            }
        });
        searchRow.querySelector('.hs-searchbtn').addEventListener('click', () => {
            const first = filter();
            if (first) show(first);
        });

        show(TOPICS[0]);

        openWindow({
            id: ID,
            title: 'Help and Support Center',
            icon: XP.icons.help,
            content: root,
            width: 660,
            height: 480
        });
    }

    XP.register(ID, { name: 'Help and Support', icon: XP.icons.help, open });
})();
