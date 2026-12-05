// ===== Windows Media Player (XP tribute) =====
// Plays the bundled Chip chiptunes plus local audio/video files.
// Visualizations read Chip.analyser; playing a Chip song makes the matching
// chibi dance via the 'xp-song' event (see eggs.js).

(() => {
    const ID = 'wmplayer';
    const VIZ_MODES = ['Bars', 'Scope', 'Off'];
    let st = null;   // state of the currently open player window

    const fmt = (s) => {
        if (!isFinite(s) || s < 0) s = 0;
        return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    };

    const current = () => (st && st.index >= 0 ? st.items[st.index] : null);

    const isPlaying = () => {
        const it = current();
        if (!it) return false;
        return it.kind === 'chip' ? !!(it.player && it.player.playing) : !it.el.paused;
    };

    // The trio listens for this: song id while a Chip song plays, null otherwise.
    function announce() {
        const it = current();
        const detail = it && it.kind === 'chip' && isPlaying() ? it.song.id : null;
        window.dispatchEvent(new CustomEvent('xp-song', { detail }));
    }

    function setTitle(text) {
        if (!st || !st.entry) return;
        st.entry.win.querySelector('.xp-title').textContent = text;
        st.entry.task.title = text;
        const label = st.entry.task.querySelector('span');
        if (label) label.textContent = text;
    }

    // ---------------------------------------------------------------
    // Playback
    // ---------------------------------------------------------------
    function halt(it) {
        if (!it) return;
        if (it.kind === 'chip') {
            if (it.player) it.player.stop();
        } else {
            it.el.pause();
            try { it.el.currentTime = 0; } catch { /* not loaded yet */ }
        }
    }

    function select(i, autoplay) {
        halt(current());
        st.index = i;
        const it = current();
        renderPlaylist();
        setTitle(`${it.kind === 'chip' ? it.song.title : it.name} - Windows Media Player`);
        st.status.textContent = it.kind === 'chip'
            ? `${it.song.title} - ${it.song.artist} [${it.song.album}]`
            : `${it.name} - local file`;
        // video files take over the visualization area
        st.items.forEach(x => { if (x.kind === 'local' && x.video) x.el.style.display = 'none'; });
        const showVideo = it.kind === 'local' && it.video;
        if (showVideo) it.el.style.display = 'block';
        st.canvas.style.display = showVideo ? 'none' : 'block';
        if (autoplay) doPlay();
        else { updateTransport(); updateSeekUI(); announce(); }
    }

    function doPlay(offset) {
        const it = current();
        if (!it) { select(0, true); return; }
        if (it.kind === 'chip') {
            if (!it.player) it.player = Chip.player(it.song, { onEnd: () => step(1) });
            it.player.play(offset);
        } else {
            // route through the shared master gain once per element
            if (!it.routed) {
                it.source = Chip.audio().createMediaElementSource(it.el);
                it.source.connect(Chip.master);
                it.routed = true;
            }
            if (offset !== undefined) {
                try { it.el.currentTime = offset; } catch { /* ignore */ }
            }
            it.el.play().catch(() => { /* autoplay blocked or bad file */ });
        }
        announce();
        updateTransport();
    }

    function doPause() {
        const it = current();
        if (!it) return;
        if (it.kind === 'chip') { if (it.player) it.player.pause(); }
        else it.el.pause();
        announce();
        updateTransport();
    }

    function doStop() {
        halt(current());
        announce();
        updateTransport();
        updateSeekUI();
    }

    function step(dir) {
        if (!st || !st.items.length) return;
        const n = st.items.length;
        select(((st.index < 0 ? 0 : st.index) + dir + n) % n, true);
    }

    function toggle() {
        if (isPlaying()) doPause();
        else doPlay();
    }

    function position() {
        const it = current();
        if (!it) return { pos: 0, dur: 0 };
        if (it.kind === 'chip') {
            return { pos: it.player ? it.player.position : 0, dur: it.song.duration };
        }
        return { pos: it.el.currentTime || 0, dur: isFinite(it.el.duration) ? it.el.duration : 0 };
    }

    function seekTo(frac) {
        const it = current();
        if (!it) return;
        const { dur } = position();
        if (!dur) return;
        const offset = Math.max(0, Math.min(dur - 0.05, frac * dur));
        if (it.kind === 'chip') {
            if (!it.player) it.player = Chip.player(it.song, { onEnd: () => step(1) });
            if (it.player.playing) {
                it.player.play(offset);
            } else {
                // Chip has no idle seek: schedule at offset, then pause there
                it.player.play(offset);
                it.player.pause();
            }
        } else {
            try { it.el.currentTime = offset; } catch { /* ignore */ }
        }
        announce();
        updateSeekUI();
    }

    // ---------------------------------------------------------------
    // UI updates
    // ---------------------------------------------------------------
    function updateTransport() {
        if (!st) return;
        st.playBtn.textContent = isPlaying() ? '❚❚' : '▶︎';
        st.playBtn.title = isPlaying() ? 'Pause' : 'Play';
    }

    function updateSeekUI() {
        if (!st) return;
        const { pos, dur } = position();
        if (!st.dragging) st.seek.value = dur ? Math.round(pos / dur * 1000) : 0;
        st.time.textContent = `${fmt(pos)} / ${fmt(dur)}`;
    }

    function renderPlaylist() {
        const list = st.list;
        list.replaceChildren();
        st.items.forEach((it, i) => {
            const row = document.createElement('div');
            row.className = 'wmp-pl-item' + (i === st.index ? ' current' : '');
            const b = document.createElement('b');
            b.textContent = it.kind === 'chip' ? it.song.title : it.name;
            const small = document.createElement('small');
            small.textContent = it.kind === 'chip' ? it.song.artist : 'Local file';
            row.append(b, small);
            row.title = b.textContent;
            row.addEventListener('click', () => select(i, true));
            list.appendChild(row);
        });
    }

    // ---------------------------------------------------------------
    // Local files
    // ---------------------------------------------------------------
    function addLocal(file) {
        const video = /^video\//.test(file.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(file.name);
        const el = document.createElement(video ? 'video' : 'audio');
        const url = URL.createObjectURL(file);
        el.src = url;
        el.preload = 'metadata';
        const it = { kind: 'local', name: file.name, url, el, video, routed: false, source: null };
        el.addEventListener('ended', () => { if (current() === it) step(1); });
        el.addEventListener('loadedmetadata', () => { if (current() === it) updateSeekUI(); });
        if (video) {
            el.className = 'wmp-video';
            el.playsInline = true;
            el.style.display = 'none';
            st.viz.appendChild(el);
        }
        st.items.push(it);
        return it;
    }

    async function openFiles() {
        const files = await XP.pickFile('audio/*,video/*', true);
        if (!files.length || !st) return;
        let first = null;
        files.forEach(f => { const it = addLocal(f); if (!first) first = it; });
        renderPlaylist();
        select(st.items.indexOf(first), true);
    }

    // ---------------------------------------------------------------
    // Visualizer
    // ---------------------------------------------------------------
    function vizTick() {
        st.raf = 0;
        if (!st || st.closed || st.vizMode === 2) return;
        st.raf = requestAnimationFrame(vizTick);
        if (st.entry.win.classList.contains('minimized')) return;
        const canvas = st.canvas;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const g = canvas.getContext('2d');
        const analyser = Chip.analyser;
        g.fillStyle = '#000';
        g.fillRect(0, 0, w, h);

        if (st.vizMode === 0) {
            const data = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(data);
            const n = 64;
            const bw = w / n;
            const grad = g.createLinearGradient(0, h, 0, 0);
            grad.addColorStop(0, '#00b400');
            grad.addColorStop(0.6, '#7ee000');
            grad.addColorStop(1, '#ffe400');
            g.fillStyle = grad;
            for (let i = 0; i < n; i++) {
                const v = data[i * 2] / 255;
                const bh = Math.max(v * (h - 8), v > 0 ? 1 : 0);
                g.fillRect(i * bw + 1, h - bh, bw - 2, bh);
                // falling peak caps, XP style
                st.peaks[i] = Math.max(v, st.peaks[i] - 0.008);
                if (st.peaks[i] > 0.01) {
                    g.fillStyle = '#e8ffd0';
                    g.fillRect(i * bw + 1, h - st.peaks[i] * (h - 8) - 3, bw - 2, 2);
                    g.fillStyle = grad;
                }
            }
        } else {
            const data = new Uint8Array(analyser.fftSize);
            analyser.getByteTimeDomainData(data);
            g.strokeStyle = '#1f4d1f';
            g.beginPath();
            g.moveTo(0, h / 2);
            g.lineTo(w, h / 2);
            g.stroke();
            g.strokeStyle = '#39d353';
            g.lineWidth = 1.5;
            g.beginPath();
            for (let i = 0; i < data.length; i++) {
                const x = i / (data.length - 1) * w;
                const y = h / 2 + (data[i] - 128) / 128 * h * 0.45;
                if (i === 0) g.moveTo(x, y);
                else g.lineTo(x, y);
            }
            g.stroke();
            g.lineWidth = 1;
        }
    }

    function setVizMode(mode) {
        st.vizMode = mode;
        st.vizBtn.textContent = `Viz: ${VIZ_MODES[mode]}`;
        if (mode === 2) {
            if (st.raf) cancelAnimationFrame(st.raf);
            st.raf = 0;
            const g = st.canvas.getContext('2d');
            g.fillStyle = '#000';
            g.fillRect(0, 0, st.canvas.width, st.canvas.height);
        } else if (!st.raf) {
            st.raf = requestAnimationFrame(vizTick);
        }
    }

    // ---------------------------------------------------------------
    // Window
    // ---------------------------------------------------------------
    function cleanup() {
        if (!st) return;
        st.closed = true;
        clearInterval(st.timer);
        if (st.raf) cancelAnimationFrame(st.raf);
        st.items.forEach(it => {
            if (it.kind === 'chip') {
                if (it.player) it.player.stop();
            } else {
                it.el.pause();
                if (it.source) it.source.disconnect();
                it.el.removeAttribute('src');
                try { it.el.load(); } catch { /* ignore */ }
                it.el.remove();
                URL.revokeObjectURL(it.url);
            }
        });
        window.dispatchEvent(new CustomEvent('xp-song', { detail: null }));
        st = null;
    }

    function build(songId) {
        const root = document.createElement('div');
        root.className = 'wmp';

        const top = document.createElement('div');
        top.className = 'wmp-top';
        const brand = document.createElement('span');
        brand.className = 'wmp-brand';
        brand.textContent = 'Windows Media Player';
        const plToggle = document.createElement('button');
        plToggle.type = 'button';
        plToggle.className = 'wmp-chipbtn';
        plToggle.textContent = 'Playlist';
        plToggle.title = 'Show or hide the playlist';
        top.append(brand, plToggle);

        const main = document.createElement('div');
        main.className = 'wmp-main';
        const viz = document.createElement('div');
        viz.className = 'wmp-viz';
        const canvas = document.createElement('canvas');
        canvas.className = 'wmp-canvas';
        viz.appendChild(canvas);
        const playlist = document.createElement('div');
        playlist.className = 'wmp-playlist';
        const plHead = document.createElement('div');
        plHead.className = 'wmp-pl-head';
        plHead.textContent = 'Now Playing';
        const list = document.createElement('div');
        list.className = 'wmp-pl-list';
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'wmp-pl-open';
        openBtn.textContent = 'Open file…';
        openBtn.addEventListener('click', openFiles);
        playlist.append(plHead, list, openBtn);
        main.append(viz, playlist);

        const seekRow = document.createElement('div');
        seekRow.className = 'wmp-seekrow';
        const seek = document.createElement('input');
        seek.type = 'range';
        seek.className = 'wmp-seek';
        seek.min = '0';
        seek.max = '1000';
        seek.value = '0';
        seek.setAttribute('aria-label', 'Seek');
        const time = document.createElement('span');
        time.className = 'wmp-time';
        time.textContent = '0:00 / 0:00';
        seekRow.append(seek, time);

        const transport = document.createElement('div');
        transport.className = 'wmp-transport';
        const mkBtn = (cls, glyph, label, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `wmp-btn ${cls}`;
            b.textContent = glyph;
            b.title = label;
            b.setAttribute('aria-label', label);
            b.addEventListener('click', fn);
            transport.appendChild(b);
            return b;
        };
        mkBtn('', '⏮︎', 'Previous', () => step(-1));
        const playBtn = mkBtn('wmp-play', '▶︎', 'Play', toggle);
        mkBtn('', '■', 'Stop', doStop);
        mkBtn('', '⏭︎', 'Next', () => step(1));
        const vol = document.createElement('input');
        vol.type = 'range';
        vol.className = 'wmp-vol';
        vol.min = '0';
        vol.max = '100';
        vol.value = String(Math.round(Chip.volume * 100));
        vol.title = 'Volume';
        vol.setAttribute('aria-label', 'Volume');
        vol.addEventListener('input', () => { Chip.volume = Number(vol.value) / 100; });
        const vizBtn = document.createElement('button');
        vizBtn.type = 'button';
        vizBtn.className = 'wmp-chipbtn';
        vizBtn.addEventListener('click', () => setVizMode((st.vizMode + 1) % VIZ_MODES.length));
        transport.append(vol, vizBtn);

        const status = document.createElement('div');
        status.className = 'wmp-status';
        status.textContent = 'Ready';

        root.append(top, main, seekRow, transport, status);

        st = {
            items: Chip.songs.map(song => ({ kind: 'chip', song, player: null })),
            index: -1,
            entry: null,
            closed: false,
            dragging: false,
            vizMode: 0,
            peaks: new Float32Array(64),
            raf: 0,
            timer: 0,
            canvas, viz, list, seek, time, playBtn, vizBtn, status
        };

        plToggle.addEventListener('click', () => {
            playlist.classList.toggle('hidden');
            plToggle.classList.toggle('on', !playlist.classList.contains('hidden'));
        });
        plToggle.classList.add('on');

        seek.addEventListener('pointerdown', () => { st.dragging = true; });
        seek.addEventListener('input', () => {
            const { dur } = position();
            st.time.textContent = `${fmt(Number(seek.value) / 1000 * dur)} / ${fmt(dur)}`;
        });
        seek.addEventListener('change', () => {
            st.dragging = false;
            seekTo(Number(seek.value) / 1000);
        });
        seek.addEventListener('pointerup', () => { st.dragging = false; });
        seek.addEventListener('pointercancel', () => { st.dragging = false; });

        st.entry = openWindow({
            id: ID,
            title: 'Windows Media Player',
            icon: XP.icons.mediaplayer,
            content: root,
            width: 660,
            height: 470,
            resizable: true,
            onClose: cleanup
        });

        renderPlaylist();
        setVizMode(0);
        st.timer = setInterval(() => {
            updateSeekUI();
            updateTransport();
        }, 250);

        const start = songId ? st.items.findIndex(it => it.song.id === songId) : -1;
        select(start >= 0 ? start : 0, start >= 0);
    }

    function open(songId) {
        if (st) {
            focusWindow(ID);
            if (songId) {
                const i = st.items.findIndex(it => it.kind === 'chip' && it.song.id === songId);
                if (i >= 0) select(i, true);
            }
            return;
        }
        build(songId);
    }

    XP.register(ID, { name: 'Windows Media Player', icon: XP.icons.mediaplayer, open });
})();
