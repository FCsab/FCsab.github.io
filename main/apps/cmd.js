// ===== Command Prompt (cmd.exe) =====
// Loaded before main/script.js; calls its globals only at run time.

(() => {
    const DIR = 'C:\\Documents and Settings\\csabi';
    const PROMPT = DIR + '>';
    const BANNER = 'csabi.zip [Version 5.1.2600]\n(C) Copyright 1985-2001 csabi Corp.';
    let seq = 0;

    // start <name> → program id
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

    const EXE_NAMES = {
        calc: 'calc.exe', cmd: 'cmd.exe', notepad: 'notepad.exe', mspaint: 'mspaint.exe',
        winmine: 'winmine.exe', sol: 'sol.exe', taskmgr: 'taskmgr.exe',
        wmplayer: 'wmplayer.exe', iexplore: 'iexplore.exe', msmsgs: 'msmsgs.exe',
        display: 'rundll32.exe', datetime: 'rundll32.exe', charmap: 'charmap.exe',
        help: 'helpctr.exe', mycomputer: 'explorer.exe', mydocuments: 'explorer.exe',
        recyclebin: 'explorer.exe', japanese: 'iexplore.exe'
    };

    // fake folder tree of C:\
    const TREE = {
        'Documents and Settings': {
            csabi: { Desktop: {}, Favorites: {}, 'My Documents': {} }
        },
        'Program Files': {
            'Internet Explorer': {}, Messenger: {}, 'Windows NT': {}
        },
        RECYCLER: {},
        WINDOWS: { system32: {}, Web: {} }
    };

    const PALETTE = [
        '#000000', '#000080', '#008000', '#008080', '#800000', '#800080', '#808000', '#c0c0c0',
        '#808080', '#0000ff', '#00ff00', '#00ffff', '#ff0000', '#ff00ff', '#ffff00', '#ffffff'
    ];

    const HELP = [
        'Available commands:',
        '',
        'HELP        Shows this list.',
        'CLS         Clears the screen.',
        'DIR         Lists files and folders.',
        'TYPE        Prints a text file from My Documents.',
        'ECHO        Displays a message.',
        'VER         Shows the version.',
        'DATE        Shows the current date.',
        'TIME        Shows the current time.',
        'TITLE       Changes the window title.',
        'COLOR       Sets the console colors (try: color a).',
        'TREE        Draws the folder tree of C:\\.',
        'PING        Sends 4 packets to a host.',
        'IPCONFIG    Shows the network configuration.',
        'SYSTEMINFO  Shows the machine specs.',
        'TASKLIST    Lists running processes.',
        'DEL         Deletes a file (to the Recycle Bin).',
        'START       Starts a program (try: start calc).',
        'EXIT        Closes this window.',
        '',
        'Some commands are not listed here. Experiment.'
    ].join('\n');

    const SYSTEMINFO = [
        'Host Name:                 CSABI-ZIP',
        'OS Name:                   csabi.zip Professional',
        'OS Version:                5.1.2600 Service Pack 3 Build 2600',
        'OS Manufacturer:           csabi Corp.',
        'OS Configuration:          Standalone Workstation',
        'Registered Owner:          csabi',
        'Registered Organization:   Baka Industries',
        'Product ID:                39393-040-1000401-23939',
        'Original Install Date:     8/31/2001, 3:09:00 PM',
        'System Up Time:            0 Days, 3 Hours, 9 Minutes, 39 Seconds',
        'System Manufacturer:       Leek Systems',
        'System Model:              MIKU-39',
        'System Type:               X86-based PC',
        'Processor(s):              1 Processor(s) Installed.',
        '                           [01]: x86 Family 39 Model 4 Stepping 1 ~3900 Mhz',
        'BIOS Version:              BAKA - 420',
        'Total Physical Memory:     3,939 MB',
        'Available Physical Memory: 401 MB',
        'Virtual Memory: Max Size:  9,393 MB',
        'Domain:                    TRIPLEBAKA',
        'Logon Server:              \\\\TETO',
        'Hotfix(s):                 39 Hotfix(s) Installed.',
        'Network Card(s):           1 NIC(s) Installed.',
        '                           [01]: Realtek RTL8139 - Packet Scheduler Miniport'
    ].join('\n');

    const IPCONFIG = [
        'Windows IP Configuration',
        '',
        'Ethernet adapter Local Area Connection:',
        '',
        '   Connection-specific DNS Suffix  . : csabi.zip',
        '   IP Address. . . . . . . . . . . : 192.168.1.39',
        '   Subnet Mask . . . . . . . . . . : 255.255.255.0',
        '   Default Gateway . . . . . . . . : 192.168.1.1'
    ].join('\n');

    const SYSTEM_PROCS = [
        ['System Idle Process', 0, 28],
        ['System', 4, 236],
        ['smss.exe', 392, 404],
        ['csrss.exe', 440, 3939],
        ['winlogon.exe', 464, 4010],
        ['services.exe', 508, 3392],
        ['lsass.exe', 520, 1393],
        ['svchost.exe', 664, 4390],
        ['svchost.exe', 708, 39390],
        ['explorer.exe', 1039, 13939],
        ['spoolsv.exe', 1220, 3904],
        ['ctfmon.exe', 1392, 3939]
    ];

    function fakeIp(host) {
        let h = 0;
        for (const ch of host) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        return `39.${h % 256}.${(h >> 8) % 256}.${(h % 250) + 1}`;
    }

    function open(id = 'cmd') {
        if (openWindows.has(id)) {
            focusWindow(id);
            return;
        }

        const alive = () => openWindows.has(id);
        const history = [];
        let hIdx = 0;
        let pendingFormat = false;

        // ----- console UI -----
        const screen = document.createElement('div');
        screen.className = 'cmd-console';

        const line = document.createElement('div');
        line.className = 'cmd-line';
        const promptEl = document.createElement('span');
        promptEl.className = 'cmd-prompt';
        promptEl.textContent = PROMPT;
        const input = document.createElement('input');
        input.className = 'cmd-input';
        input.type = 'text';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.setAttribute('aria-label', 'Command prompt input');
        line.append(promptEl, input);
        screen.appendChild(line);

        function scroll() { screen.scrollTop = screen.scrollHeight; }

        function print(text) {
            const div = document.createElement('div');
            div.className = 'cmd-out';
            div.textContent = text === '' ? '\u00a0' : text;
            screen.insertBefore(div, line);
            scroll();
        }

        function focusInput() {
            const sel = window.getSelection();
            if (sel && sel.toString()) return;   // don't kill a text selection
            input.focus();
        }
        screen.addEventListener('click', focusInput);

        // ----- commands -----
        function dir() {
            const files = XP.docs.list();
            const date = '08/31/2001';
            const time = '03:09 PM';
            const row = (kind, name) => `${date}  ${time}    ${kind} ${name}`;
            const lines = [
                ' Volume in drive C is CSABI_ZIP',
                ' Volume Serial Number is 3939-0401',
                '',
                ` Directory of ${DIR}`,
                '',
                row('<DIR>         ', '.'),
                row('<DIR>         ', '..'),
                row('<DIR>         ', 'Desktop'),
                row('<DIR>         ', 'Favorites'),
                row('<DIR>         ', 'My Documents')
            ];
            let bytes = 0;
            files.forEach(name => {
                const size = new TextEncoder().encode(XP.docs.read(name) || '').length;
                bytes += size;
                lines.push(row(String(size).padStart(14), name));
            });
            lines.push(`               ${files.length} File(s)     ${bytes.toLocaleString('en-US')} bytes`);
            lines.push('               5 Dir(s)   3,939,393,939 bytes free');
            print(lines.join('\n'));
        }

        function tree() {
            const lines = [
                'Folder PATH listing for volume CSABI_ZIP',
                'Volume serial number is 3939-0401',
                'C:\\'
            ];
            const walk = (node, prefix) => {
                const names = Object.keys(node).sort((a, b) => a.localeCompare(b));
                names.forEach((name, i) => {
                    const last = i === names.length - 1;
                    lines.push(prefix + (last ? '\\---' : '+---') + name);
                    walk(node[name], prefix + (last ? '    ' : '|   '));
                });
            };
            walk(TREE, '');
            print(lines.join('\n'));
        }

        function ping(host) {
            if (!host) { print('Usage: ping <host>'); return; }
            const ip = fakeIp(host);
            print(`\nPinging ${host} [${ip}] with 32 bytes of data:\n`);
            const times = [];
            let i = 0;
            const step = () => {
                if (!alive()) return;
                const t = 12 + Math.floor(Math.random() * 27);
                times.push(t);
                print(`Reply from ${ip}: bytes=32 time=${t}ms TTL=52`);
                if (++i < 4) {
                    setTimeout(step, 350 + Math.random() * 250);
                } else {
                    const min = Math.min(...times);
                    const max = Math.max(...times);
                    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
                    print(`\nPing statistics for ${ip}:`);
                    print('    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),');
                    print('Approximate round trip times in milli-seconds:');
                    print(`    Minimum = ${min}ms, Maximum = ${max}ms, Average = ${avg}ms`);
                }
            };
            setTimeout(step, 200);
        }

        function tasklist() {
            const rows = SYSTEM_PROCS.map(p => [...p]);
            let pid = 2000;
            for (const [winId] of openWindows) {
                const base = winId.replace(/-\d+$/, '');
                const exe = EXE_NAMES[base] || base.replace(/[^a-z0-9]/gi, '') + '.exe';
                rows.push([exe, pid, 1000 + Math.floor(Math.random() * 38000)]);
                pid += 39;
            }
            const lines = [
                'Image Name                     PID Mem Usage',
                '========================= ======== ============'
            ];
            rows.forEach(([name, p, mem]) => {
                lines.push(name.padEnd(26) + String(p).padStart(8) + ' ' + (mem.toLocaleString('en-US') + ' K').padStart(12));
            });
            print(lines.join('\n'));
        }

        function typeFile(arg) {
            if (!arg) { print('The syntax of the command is incorrect.'); return; }
            const name = XP.docs.find(arg);
            if (!name) { print('The system cannot find the file specified.'); return; }
            print(XP.docs.read(name));
        }

        function del(arg) {
            if (!arg) { print('The syntax of the command is incorrect.'); return; }
            const name = XP.docs.find(arg);
            if (!name) { print(`Could Not Find ${DIR}\\${arg}`); return; }
            XP.docs.remove(name);
            print(`Deleted ${name} (moved to Recycle Bin).`);
        }

        function start(arg) {
            if (!arg) { open(`cmd-${++seq}`); return; }
            const key = arg.toLowerCase();
            if (key === 'snake') {
                if (window.openSnake) window.openSnake();
                return;
            }
            const prog = ALIASES[key];
            if (prog) { XP.launch(prog); return; }
            print(`The system cannot find the file ${arg}.`);
        }

        function color(arg) {
            if (!arg) {
                screen.style.background = '#000';
                screen.style.color = '#c0c0c0';
                return;
            }
            if (!/^[0-9a-f]{1,2}$/i.test(arg)) return;
            const bg = arg.length === 2 ? PALETTE[parseInt(arg[0], 16)] : '#000';
            const fg = PALETTE[parseInt(arg[arg.length - 1], 16)];
            if (bg === fg) return;
            screen.style.background = bg;
            screen.style.color = fg;
        }

        function hack() {
            const lines = [
                'Initializing hack sequence v3.9...',
                'Locating mainframe......... found it behind the sofa',
                'Bypassing firewall......... 39%',
                'Rerouting leeks............ done',
                'Guessing password.......... "12345"? rejected',
                'Uploading progress bar..... 99%'
            ];
            lines.forEach((text, i) => {
                setTimeout(() => { if (alive()) print(text); }, i * 330);
            });
            setTimeout(() => { if (alive()) print('Access denied. Nice try.'); }, lines.length * 330);
        }

        function run(raw) {
            print(PROMPT + raw);
            const lineText = raw.trim();

            if (pendingFormat) {
                pendingFormat = false;
                if (/^y(es)?$/i.test(lineText)) {
                    print('Formatting C: ...');
                    Eggs.bsod();
                } else {
                    print('Format cancelled.');
                }
                return;
            }

            if (!lineText) return;

            const sp = lineText.indexOf(' ');
            const cmd = (sp < 0 ? lineText : lineText.slice(0, sp)).toLowerCase();
            const rest = sp < 0 ? '' : lineText.slice(sp + 1).trim();

            switch (cmd) {
                case 'help': print(HELP); break;
                case 'cls': screen.querySelectorAll('.cmd-out').forEach(n => n.remove()); break;
                case 'dir': dir(); break;
                case 'type': typeFile(rest); break;
                case 'echo': print(rest || 'ECHO is on.'); break;
                case 'ver': print('\ncsabi.zip [Version 5.1.2600]\n'); break;
                case 'date': {
                    const d = new Date();
                    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                    const mm = String(d.getMonth() + 1).padStart(2, '0');
                    const dd = String(d.getDate()).padStart(2, '0');
                    print(`The current date is: ${days[d.getDay()]} ${mm}/${dd}/${d.getFullYear()}`);
                    break;
                }
                case 'time': {
                    const d = new Date();
                    const cs = String(Math.floor(d.getMilliseconds() / 10)).padStart(2, '0');
                    print(`The current time is: ${d.toLocaleTimeString('en-US', { hour12: false })}.${cs}`);
                    break;
                }
                case 'title':
                    entry.win.querySelector('.xp-title').textContent = rest || 'Command Prompt';
                    break;
                case 'color': color(rest); break;
                case 'tree': tree(); break;
                case 'ping': ping(rest); break;
                case 'ipconfig': print(IPCONFIG); break;
                case 'systeminfo': print(SYSTEMINFO); break;
                case 'tasklist': tasklist(); break;
                case 'del': del(rest); break;
                case 'start': start(rest); break;
                case 'exit': closeWindow(id); break;

                // ----- easter eggs -----
                case 'miku': print('A wild MIKU appears.'); Eggs.summon('miku'); break;
                case 'teto': print('Teto drills straight through the firewall.'); Eggs.summon('teto'); break;
                case 'neru': print('Neru read your command. She will not reply.'); Eggs.summon('neru'); break;
                case 'baka': print('Triple baka detected. Summoning the squad.'); Eggs.summon('trio'); break;
                case 'matrix': print('The console has you. Click or press Esc to leave.'); Eggs.matrix(); break;
                case 'bsod': Eggs.bsod(); break;
                case 'hack': hack(); break;
                case 'sudo': print('csabi is not in the sudoers file. This incident will be reported.'); break;
                case 'rm':
                    if (/^(-rf|-fr)\s+\/$/.test(rest)) {
                        print('Removing / ...');
                        Eggs.bsod();
                    } else {
                        print(`'rm' is not recognized as an internal or external command,\noperable program or batch file.`);
                    }
                    break;
                case 'format':
                    if (/^c:\s*(\/q)?$/i.test(rest)) {
                        print('Format will erase everything on C:.');
                        print('Proceed with Format (Y/N)?');
                        pendingFormat = true;
                    } else {
                        print('The system cannot find the drive specified.');
                    }
                    break;

                default:
                    print(`'${cmd}' is not recognized as an internal or external command,\noperable program or batch file.`);
            }
        }

        // ----- input handling -----
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const v = input.value;
                input.value = '';
                if (v.trim()) history.push(v);
                hIdx = history.length;
                run(v);
                e.preventDefault();
            } else if (e.key === 'ArrowUp') {
                if (hIdx > 0) {
                    hIdx--;
                    input.value = history[hIdx];
                    input.setSelectionRange(input.value.length, input.value.length);
                }
                e.preventDefault();
            } else if (e.key === 'ArrowDown') {
                if (hIdx < history.length) {
                    hIdx++;
                    input.value = history[hIdx] || '';
                    input.setSelectionRange(input.value.length, input.value.length);
                }
                e.preventDefault();
            } else if (e.ctrlKey && e.key.toLowerCase() === 'c' && !window.getSelection().toString()) {
                print(PROMPT + input.value + '^C');
                input.value = '';
                hIdx = history.length;
                e.preventDefault();
            }
        });

        print(BANNER);
        print('');

        const entry = openWindow({
            id,
            title: 'Command Prompt',
            icon: XP.icons.cmd,
            content: screen,
            width: 640,
            height: 400,
            resizable: true
        });
        entry.win.addEventListener('pointerup', focusInput);
        setTimeout(() => input.focus(), 0);
    }

    XP.register('cmd', { name: 'Command Prompt', icon: XP.icons.cmd, open });
})();
