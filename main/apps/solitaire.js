// ===== Solitaire (Klondike, draw 1) =====
// Loaded before main/script.js; calls openWindow / closeWindow only at run time.

(() => {
    'use strict';

    const ID = 'sol';
    const SUITS = ['♠', '♥', '♦', '♣']; // spades hearts diamonds clubs
    const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const CW = 71, CH = 96, FAN_UP = 22, FAN_DOWN = 8;
    const isRed = (s) => s === 1 || s === 2;

    let session = null;

    // ---------------------------------------------------------------
    // Small helpers
    // ---------------------------------------------------------------
    function blip(notes) {
        try {
            if (typeof Chip !== 'undefined' && Chip.beep) Chip.beep(notes, 'square', 0.05);
        } catch { /* audio blocked */ }
    }

    function fmtTime(sec) {
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }

    function pileGet(s, key) {
        if (key === 'stock') return s.stock;
        if (key === 'waste') return s.waste;
        if (key[0] === 'f') return s.found[+key.slice(1)];
        return s.tab[+key.slice(1)];
    }

    function clonePiles(s) {
        const copy = (p) => p.map(c => ({ suit: c.suit, rank: c.rank, up: c.up }));
        return {
            stock: copy(s.stock), waste: copy(s.waste),
            found: s.found.map(copy), tab: s.tab.map(copy), score: s.score
        };
    }

    function snapshot(s) {
        s.undo.push(clonePiles(s));
        if (s.undo.length > 50) s.undo.shift();
    }

    function startTimer(s) {
        if (s.started) return;
        s.started = true;
        s.timer = setInterval(() => {
            s.elapsed++;
            s.timeEl.textContent = `Time: ${fmtTime(s.elapsed)}`;
        }, 1000);
    }

    function stopTimer(s) {
        if (s.timer) { clearInterval(s.timer); s.timer = null; }
    }

    // ---------------------------------------------------------------
    // DOM: cards & layout
    // ---------------------------------------------------------------
    function makeCard(c, pileKey, idx) {
        const el = document.createElement('div');
        el.className = 'sol-card';
        el.dataset.pile = pileKey;
        el.dataset.idx = idx;
        if (!c.up) {
            el.classList.add('back');
            return el;
        }
        el.classList.add(isRed(c.suit) ? 'red' : 'black');
        const corner = (cls) => {
            const k = document.createElement('div');
            k.className = `sol-corner ${cls}`;
            const r = document.createElement('span');
            r.textContent = RANKS[c.rank];
            const su = document.createElement('span');
            su.className = 'sol-suit';
            su.textContent = SUITS[c.suit];
            k.append(r, su);
            return k;
        };
        const center = document.createElement('div');
        center.className = 'sol-center';
        center.textContent = SUITS[c.suit];
        el.append(corner('tl'), center, corner('br'));
        return el;
    }

    function makeSlot(pileKey) {
        const el = document.createElement('div');
        el.className = 'sol-slot';
        el.dataset.pile = pileKey;
        return el;
    }

    function render(s) {
        const layout = s.layout;
        layout.textContent = '';

        // Top row: stock, waste, (gap), four foundations
        const top = document.createElement('div');
        top.className = 'sol-top';
        const stock = makeSlot('stock');
        stock.style.gridColumn = '1';
        if (s.stock.length) {
            stock.appendChild(makeCard(s.stock[s.stock.length - 1], 'stock', s.stock.length - 1));
        } else {
            stock.classList.add('recycle');
        }
        const waste = makeSlot('waste');
        waste.style.gridColumn = '2';
        if (s.waste.length) {
            waste.appendChild(makeCard(s.waste[s.waste.length - 1], 'waste', s.waste.length - 1));
        }
        top.append(stock, waste);
        s.found.forEach((pile, i) => {
            const slot = makeSlot(`f${i}`);
            slot.style.gridColumn = String(i + 4);
            if (pile.length) slot.appendChild(makeCard(pile[pile.length - 1], `f${i}`, pile.length - 1));
            top.appendChild(slot);
        });
        layout.appendChild(top);

        // Tableau: 7 fanned columns
        const cols = document.createElement('div');
        cols.className = 'sol-cols';
        s.tab.forEach((pile, i) => {
            const col = document.createElement('div');
            col.className = 'sol-col';
            col.dataset.pile = `t${i}`;
            let y = 0;
            pile.forEach((c, idx) => {
                const el = makeCard(c, `t${i}`, idx);
                el.style.top = `${y}px`;
                el.style.zIndex = String(idx + 1);
                col.appendChild(el);
                y += c.up ? FAN_UP : FAN_DOWN;
            });
            col.style.minHeight = `${Math.max(320, y + CH + 12)}px`;
            cols.appendChild(col);
        });
        layout.appendChild(cols);

        s.scoreEl.textContent = `Score: ${s.score}`;
        s.timeEl.textContent = `Time: ${fmtTime(s.elapsed)}`;
    }

    // ---------------------------------------------------------------
    // Rules
    // ---------------------------------------------------------------
    function canDrop(s, cards, from, to) {
        if (!cards.length || from === to) return false;
        const first = cards[0];
        const dst = pileGet(s, to);
        if (to[0] === 't') {
            if (!dst.length) return first.rank === 13;
            const top = dst[dst.length - 1];
            return top.up && isRed(top.suit) !== isRed(first.suit) && top.rank === first.rank + 1;
        }
        if (to[0] === 'f') {
            if (cards.length !== 1 || from[0] === 'f') return false;
            if (!dst.length) return first.rank === 1;
            const top = dst[dst.length - 1];
            return top.suit === first.suit && top.rank === first.rank + 1;
        }
        return false;
    }

    function tryMove(s, from, idx, to) {
        const src = pileGet(s, from);
        const cards = src.slice(idx);
        if (!canDrop(s, cards, from, to)) return false;
        snapshot(s);
        let delta = 0;
        if (to[0] === 'f') delta = 10;
        else if (from === 'waste') delta = 5;
        else if (from[0] === 'f') delta = -15;
        src.splice(idx);
        pileGet(s, to).push(...cards);
        if (from[0] === 't' && src.length && !src[src.length - 1].up) {
            src[src.length - 1].up = true;
            delta += 5;
        }
        s.score = Math.max(0, s.score + delta);
        startTimer(s);
        render(s);
        blip([[76, 0.04]]);
        checkWin(s);
        return true;
    }

    function autoToFoundation(s, key, idx) {
        const pile = pileGet(s, key);
        if (idx !== pile.length - 1) return false;
        for (let i = 0; i < 4; i++) {
            if (canDrop(s, [pile[idx]], key, `f${i}`)) {
                return tryMove(s, key, idx, `f${i}`);
            }
        }
        return false;
    }

    function stockAction(s) {
        if (s.won) return;
        if (s.stock.length) {
            snapshot(s);
            const c = s.stock.pop();
            c.up = true;
            s.waste.push(c);
            startTimer(s);
            render(s);
            blip([[72, 0.03]]);
        } else if (s.waste.length) {
            snapshot(s);
            s.stock = s.waste.slice().reverse().map(c => ({ suit: c.suit, rank: c.rank, up: false }));
            s.waste = [];
            s.score = Math.max(0, s.score - 20);
            startTimer(s);
            render(s);
            blip([[64, 0.05]]);
        }
    }

    function undo(s) {
        if (!s.undo.length || s.won) return;
        const snap = s.undo.pop();
        s.stock = snap.stock;
        s.waste = snap.waste;
        s.found = snap.found;
        s.tab = snap.tab;
        s.score = snap.score;
        render(s);
    }

    function deal(s) {
        stopCascade(s);
        if (s.winBox) { s.winBox.remove(); s.winBox = null; }
        const deck = [];
        for (let suit = 0; suit < 4; suit++) {
            for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, up: false });
        }
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        s.tab = [[], [], [], [], [], [], []];
        for (let i = 0; i < 7; i++) {
            for (let j = 0; j <= i; j++) {
                const c = deck.pop();
                c.up = j === i;
                s.tab[i].push(c);
            }
        }
        s.stock = deck;
        s.waste = [];
        s.found = [[], [], [], []];
        s.score = 0;
        s.elapsed = 0;
        s.started = false;
        s.won = false;
        s.undo = [];
        s.lastTap = null;
        stopTimer(s);
        render(s);
    }

    function checkWin(s) {
        if (s.won) return;
        if (s.found.every(p => p.length === 13)) {
            s.won = true;
            stopTimer(s);
            startCascade(s);
        }
    }

    function instantWin(s) {
        if (!s || s.won) return;
        stopTimer(s);
        s.stock = [];
        s.waste = [];
        s.tab = [[], [], [], [], [], [], []];
        s.found = SUITS.map((_, suit) =>
            Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1, up: true })));
        s.won = true;
        s.undo = [];
        render(s);
        startCascade(s);
    }

    // ---------------------------------------------------------------
    // Drag & drop (pointer events, works with touch)
    // ---------------------------------------------------------------
    function onPointerDown(s, e) {
        if (s.won || s.drag) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const pileEl = e.target.closest('[data-pile]');
        if (!pileEl || !s.layout.contains(pileEl)) return;
        const key = pileEl.dataset.pile;

        if (key === 'stock') {
            e.preventDefault();
            s.stockTap = true;
            try { s.layout.setPointerCapture(e.pointerId); } catch { /* ignore */ }
            return;
        }

        const cardEl = e.target.closest('.sol-card');
        if (!cardEl || cardEl.classList.contains('back')) return;
        const pile = pileGet(s, key);
        const idx = +cardEl.dataset.idx;
        if ((key === 'waste' || key[0] === 'f') && idx !== pile.length - 1) return;
        const cards = pile.slice(idx);
        if (!cards.every(c => c.up)) return;
        e.preventDefault();

        const rect = cardEl.getBoundingClientRect();
        const wrapRect = s.wrap.getBoundingClientRect();
        const ghost = document.createElement('div');
        ghost.className = 'sol-ghost';
        cards.forEach((c, i) => {
            const el = makeCard(c, key, idx + i);
            el.style.top = `${i * FAN_UP}px`;
            el.style.zIndex = String(i + 1);
            ghost.appendChild(el);
        });
        ghost.style.left = `${rect.left - wrapRect.left}px`;
        ghost.style.top = `${rect.top - wrapRect.top}px`;
        s.wrap.appendChild(ghost);
        pile.slice(idx).forEach((_, i) => {
            const el = s.layout.querySelector(`.sol-card[data-pile="${key}"][data-idx="${idx + i}"]`);
            if (el) el.classList.add('lift');
        });

        s.drag = {
            id: e.pointerId, key, idx, cards, ghost,
            x0: e.clientX, y0: e.clientY,
            gx: rect.left - wrapRect.left, gy: rect.top - wrapRect.top,
            moved: false
        };
        try { s.layout.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }

    function onPointerMove(s, e) {
        const d = s.drag;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
        d.ghost.style.left = `${d.gx + dx}px`;
        d.ghost.style.top = `${d.gy + dy}px`;
    }

    function clearDrag(s) {
        if (!s.drag) return;
        s.drag.ghost.remove();
        s.drag = null;
    }

    function onPointerUp(s, e) {
        if (s.stockTap) {
            s.stockTap = false;
            stockAction(s);
            return;
        }
        const d = s.drag;
        if (!d || e.pointerId !== d.id) return;
        clearDrag(s);
        if (!d.moved) {
            // Tap: double-tap / double-click sends a card to a foundation
            const c = d.cards[0];
            const tapKey = `${d.key}:${c.suit}:${c.rank}`;
            const now = performance.now();
            if (s.lastTap && s.lastTap.key === tapKey && now - s.lastTap.t < 400) {
                s.lastTap = null;
                if (!autoToFoundation(s, d.key, d.idx)) render(s);
            } else {
                s.lastTap = { key: tapKey, t: now };
                render(s);
            }
            return;
        }
        const under = document.elementFromPoint(e.clientX, e.clientY);
        const pileEl = under && under.closest('[data-pile]');
        const ok = pileEl && tryMove(s, d.key, d.idx, pileEl.dataset.pile);
        if (!ok) render(s); // snap back
    }

    function onPointerCancel(s) {
        s.stockTap = false;
        if (s.drag) { clearDrag(s); render(s); }
    }

    // ---------------------------------------------------------------
    // Win cascade: bouncing cards with trails on a canvas overlay
    // ---------------------------------------------------------------
    function startCascade(s) {
        stopCascade(s);
        const canvas = document.createElement('canvas');
        canvas.className = 'sol-canvas';
        canvas.width = s.wrap.clientWidth;
        canvas.height = s.wrap.clientHeight;
        s.wrap.appendChild(canvas);
        const ctx = canvas.getContext('2d');

        // Launch order: cycle the foundations, top card first
        const order = [];
        const piles = s.found.map(p => p.slice());
        let left = 52;
        while (left > 0) {
            for (let i = 0; i < 4; i++) {
                if (piles[i].length) {
                    order.push({ card: piles[i].pop(), f: i });
                    left--;
                }
            }
        }

        const cascade = {
            canvas, ctx, order, next: 0, flyers: [],
            start: performance.now(), lastLaunch: 0, lastFrame: performance.now(), raf: 0
        };
        s.cascade = cascade;
        blip([[72, 0.1], [76, 0.1], [79, 0.1], [84, 0.3]]);

        const drawCard = (f) => {
            const x = f.x, y = f.y;
            ctx.fillStyle = '#fff';
            ctx.strokeStyle = '#4a4a4a';
            ctx.lineWidth = 1;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, CW, CH, 4);
            else ctx.rect(x, y, CW, CH);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isRed(f.card.suit) ? '#c41c1c' : '#000';
            ctx.font = 'bold 12px Tahoma, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(RANKS[f.card.rank], x + 4, y + 4);
            ctx.font = '30px Tahoma, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(SUITS[f.card.suit], x + CW / 2, y + CH / 2 + 2);
        };

        const frame = (now) => {
            if (!s.cascade) return;
            if (now - cascade.start > 8000) { endCascade(s); return; }
            const dt = Math.min(50, now - cascade.lastFrame) / 16.667;
            cascade.lastFrame = now;

            // Launch a new card every ~130ms
            if (cascade.next < cascade.order.length && now - cascade.lastLaunch > 130) {
                cascade.lastLaunch = now;
                const item = cascade.order[cascade.next++];
                s.found[item.f].pop();
                render(s);
                const slot = s.layout.querySelector(`[data-pile="f${item.f}"]`);
                const wr = s.wrap.getBoundingClientRect();
                const r = slot.getBoundingClientRect();
                cascade.flyers.push({
                    card: item.card,
                    x: r.left - wr.left, y: r.top - wr.top,
                    vx: (2 + Math.random() * 4) * (Math.random() < 0.5 ? -1 : 1),
                    vy: -(2 + Math.random() * 5)
                });
            }

            const H = canvas.height, W = canvas.width;
            cascade.flyers = cascade.flyers.filter(f => {
                f.vy += 0.35 * dt;
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                if (f.y + CH > H) {
                    f.y = H - CH;
                    f.vy = -Math.abs(f.vy) * 0.75;
                    if (Math.abs(f.vy) < 1.5) f.vy = -(3 + Math.random() * 4);
                }
                drawCard(f); // no clear: cards leave trails
                return f.x > -CW - 60 && f.x < W + 60;
            });
            cascade.raf = requestAnimationFrame(frame);
        };
        cascade.raf = requestAnimationFrame(frame);
        canvas.addEventListener('pointerdown', () => endCascade(s));
    }

    function stopCascade(s) {
        if (!s.cascade) return;
        cancelAnimationFrame(s.cascade.raf);
        s.cascade.canvas.remove();
        s.cascade = null;
    }

    function endCascade(s) {
        stopCascade(s);
        if (s.winBox) return;
        const box = document.createElement('div');
        box.className = 'sol-win';
        const title = document.createElement('div');
        title.className = 'sol-win-title';
        title.textContent = 'You win!';
        const sub = document.createElement('div');
        sub.textContent = `Score: ${s.score}  ·  Time: ${fmtTime(s.elapsed)}  ·  Deal again?`;
        const btn = document.createElement('button');
        btn.className = 'xp-btn';
        btn.type = 'button';
        btn.textContent = 'Deal';
        btn.addEventListener('click', () => deal(s));
        box.append(title, sub, btn);
        s.wrap.appendChild(box);
        s.winBox = box;
    }

    // ---------------------------------------------------------------
    // Keyboard
    // ---------------------------------------------------------------
    function onKey(e) {
        const s = session;
        if (!s) return;
        const win = s.entry.win;
        if (win.classList.contains('minimized') || win.classList.contains('inactive')) return;
        if (e.key === 'F2') {
            e.preventDefault();
            deal(s);
        } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            undo(s);
        } else if (e.altKey && e.shiftKey && (e.code === 'Digit2' || e.key === '2')) {
            e.preventDefault();
            instantWin(s);
        }
    }

    // ---------------------------------------------------------------
    // Open / close
    // ---------------------------------------------------------------
    function cleanup() {
        const s = session;
        session = null;
        if (!s) return;
        stopTimer(s);
        stopCascade(s);
        document.removeEventListener('keydown', onKey);
    }

    function open() {
        if (session) {
            openWindow({ id: ID, title: 'Solitaire', icon: XP.icons.solitaire });
            return;
        }

        const root = document.createElement('div');
        root.className = 'sol-root';

        const menu = XP.menuBar([{
            label: 'Game',
            items: [
                { label: 'Deal', shortcut: 'F2', action: () => session && deal(session) },
                {
                    label: 'Undo', shortcut: 'Ctrl+Z',
                    disabled: () => !session || !session.undo.length || session.won,
                    action: () => session && undo(session)
                },
                { sep: true },
                { label: 'Exit', action: () => closeWindow(ID) }
            ]
        }]);

        const wrap = document.createElement('div');
        wrap.className = 'sol-wrap';
        const table = document.createElement('div');
        table.className = 'sol-table';
        const layout = document.createElement('div');
        layout.className = 'sol-layout';
        table.appendChild(layout);
        wrap.appendChild(table);

        const status = document.createElement('div');
        status.className = 'xp-statusbar';
        const scoreEl = document.createElement('span');
        const timeEl = document.createElement('span');
        const hint = document.createElement('span');
        hint.className = 'grow';
        hint.textContent = 'Draw 1';
        status.append(scoreEl, timeEl, hint);

        root.append(menu, wrap, status);

        const entry = openWindow({
            id: ID, title: 'Solitaire', icon: XP.icons.solitaire,
            content: root, width: 640, height: 560, resizable: true,
            onClose: cleanup
        });

        const s = session = {
            entry, root, wrap, table, layout, scoreEl, timeEl,
            stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []],
            score: 0, elapsed: 0, started: false, timer: null,
            undo: [], won: false, drag: null, stockTap: false, lastTap: null,
            cascade: null, winBox: null
        };

        layout.addEventListener('pointerdown', (e) => onPointerDown(s, e));
        layout.addEventListener('pointermove', (e) => onPointerMove(s, e));
        layout.addEventListener('pointerup', (e) => onPointerUp(s, e));
        layout.addEventListener('pointercancel', () => onPointerCancel(s));
        document.addEventListener('keydown', onKey);

        deal(s);
    }

    XP.register(ID, { name: 'Solitaire', icon: XP.icons.solitaire, open });
})();
