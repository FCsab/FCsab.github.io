// ===== Tiny chiptune engine (Web Audio) =====
// Plays the little original songs bundled with the desktop, and owns the master
// volume + analyser that Windows Media Player draws its visualizations from.

const Chip = (() => {
    let ctx = null;
    let master = null;
    let analyser = null;
    let volume = 0.7;
    let muted = false;
    const mediaSources = new WeakSet();

    function audio() {
        if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            master = ctx.createGain();
            analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            master.connect(analyser);
            analyser.connect(ctx.destination);
            applyVolume();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function applyVolume() {
        if (master) master.gain.value = muted ? 0 : volume;
    }

    window.addEventListener('xp-mute', (e) => { muted = e.detail; applyVolume(); });

    // ---------------------------------------------------------------
    // Songs. Melodies are written as "note:length" with length in eighth notes
    // (default 1); "-" is a rest. Chords give the bass + drums, one per bar.
    // All tunes are original.
    // ---------------------------------------------------------------
    const parse = (s) => s.trim().split(/\s+/).map(tok => {
        const [n, len] = tok.split(':');
        return { n, len: Number(len || 1) };
    });

    const songs = [
        {
            id: 'leek', title: 'Leek Spin Polka', artist: 'Miku', album: 'BAKA x3', bpm: 168, bar: 4, wave: 'square',
            lead: `
                A4 A4 C5 A4  E5 E5 D5 C5  B4 B4 D5 B4  E5 E5 D5 B4
                A4 A4 C5 A4  E5 E5 A5 G5  F5 E5 D5 B4  A4:2 -:2
                A4 A4 C5 A4  E5 E5 D5 C5  B4 B4 D5 B4  E5 E5 D5 B4
                A4 A4 C5 A4  E5 E5 A5 G5  F5 E5 D5 B4  A4:2 -:2
                C5 E5 G5 E5  F5 E5 D5 C5  B4 D5 F5 D5  E5:2 E5:2
                C5 E5 G5 E5  A5 G5 F5 E5  D5 B4 G#4 B4  A4:2 -:2
                A4 A4 C5 A4  E5 E5 D5 C5  B4 B4 D5 B4  E5 E5 D5 B4
                A4 A4 C5 A4  E5 E5 A5 G5  F5 E5 D5 B4  A4:2 A5:2`,
            chords: 'A A E E A A D E  A A E E A A D E  C F G E C F E A  A A E E A A D A',
            minor: 'A D'
        },
        {
            id: 'baguette', title: 'Baguette Drill', artist: 'Teto', album: 'BAKA x3', bpm: 138, bar: 8, wave: 'square',
            lead: `
                F4 A4 C5 A4 F5:2 C5:2  D5 C5 A4 C5 D5:4  A#4 D5 F5 D5 G5:2 F5:2  E5 D5 C5 E5 G5:4
                F5 E5 D5 C5 A4:2 C5:2  D5 E5 F5 G5 A5:4  G5 F5 E5 D5 C5:2 E5:2  F5:6 -:2
                A5 A5 G5 F5 G5:2 A5:2  F5 F5 E5 D5 E5:4  D5 D5 C5 A#4 C5:2 D5:2  C5 A4 G4 A4 C5:4
                A5 A5 G5 F5 G5:2 A5:2  C6 A#5 A5 G5 A5:4  G5 F5 E5 D5 C5:2 E5:2  F5:4 F4:4`,
            chords: 'F D A# C D A# C F  F D A# C F D C F',
            minor: 'D'
        },
        {
            id: 'receipts', title: 'Read Receipts', artist: 'Neru', album: 'BAKA x3', bpm: 116, bar: 8, wave: 'triangle',
            lead: `
                D5:2 -:1 D5:1 F5:2 E5:2  C5:2 A4:2 -:4  D5 E5 F5 G5 A5:2 G5:2  F5:4 E5:4
                A#4:2 D5:2 F5:2 E5:2  A4:2 C#5:2 E5:4  D5 F5 A5 D6 C#6:2 A5:2  D5:6 -:2
                F5:2 -:1 F5:1 A5:2 G5:2  E5:2 C5:2 -:4  F5 G5 A5 A#5 C6:2 A#5:2  A5:4 G5:4
                A#4:2 D5:2 F5:2 E5:2  A4:2 C#5:2 E5:4  F5 E5 D5 C#5 D5:2 A4:2  D5:6 -:2`,
            chords: 'D A D C A# A D D  F C F C A# A D D',
            minor: 'D A'
        },
        {
            id: 'baka', title: 'BAKA x3', artist: 'Miku, Teto & Neru', album: 'BAKA x3', bpm: 176, bar: 8, wave: 'square',
            lead: `
                E5 E5 G5 E5 B5:2 A5:2  G5 F#5 E5 D5 E5:4  C5 C5 E5 C5 G5:2 F#5:2  E5 D5 C5 D5 B4:4
                E5 E5 G5 E5 B5:2 D6:2  C6 B5 A5 G5 A5:4  F#5 G5 A5 F#5 G5:2 E5:2  B5:2 A5:2 E5:4
                G5:2 G5:2 A5 G5 F#5 E5  F#5:2 D5:2 -:4  E5:2 E5:2 F#5 E5 D5 C5  B4:2 B4:2 -:4
                C5 E5 G5 C6 B5:2 G5:2  A5 F#5 D5 F#5 A5:4  B5 A5 G5 F#5 E5:2 D#5:2  E5:6 -:2
                E5 E5 G5 E5 B5:2 A5:2  G5 F#5 E5 D5 E5:4  C5 C5 E5 C5 G5:2 F#5:2  E5 D5 C5 D5 B4:4
                E5 E5 G5 E5 B5:2 D6:2  C6 B5 A5 G5 A5:4  F#5 G5 A5 F#5 G5:2 E5:2  E6:4 E5:4`,
            chords: 'E E C B E A D E  G D E B C D B E  E E C B E A D E',
            minor: 'E B A'
        }
    ];

    const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
    const midi = (name) => {
        const m = /^([A-G]#?)(\d)$/.exec(name);
        return m ? NOTE[m[1]] + 12 * (Number(m[2]) + 1) : null;
    };
    const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

    songs.forEach(song => {
        song.notes = parse(song.lead);
        song.chordList = song.chords.trim().split(/\s+/);
        song.minorSet = new Set(song.minor.split(' '));
        const eighths = song.notes.reduce((a, n) => a + n.len, 0);
        song.eighth = 60 / song.bpm / 2;
        song.duration = eighths * song.eighth;
    });

    let noiseBuf = null;
    function noise(c) {
        if (noiseBuf) return noiseBuf;
        noiseBuf = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return noiseBuf;
    }

    // Schedule one song on a private gain node, starting `offset` seconds in.
    function schedule(song, offset, out) {
        const c = audio();
        const t0 = c.currentTime + 0.05 - offset;
        const nodes = [];
        const tone = (type, f, at, len, vol) => {
            if (at + len < c.currentTime) return;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = type;
            o.frequency.value = f;
            g.gain.setValueAtTime(0, at);
            g.gain.linearRampToValueAtTime(vol, at + 0.01);
            g.gain.setValueAtTime(vol, at + len * 0.6);
            g.gain.exponentialRampToValueAtTime(0.001, at + len * 0.98);
            o.connect(g).connect(out);
            o.start(Math.max(at, c.currentTime));
            o.stop(at + len);
            nodes.push(o);
        };
        const drum = (kind, at) => {
            if (at < c.currentTime) return;
            if (kind === 'kick') {
                const o = c.createOscillator();
                const g = c.createGain();
                o.frequency.setValueAtTime(140, at);
                o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
                g.gain.setValueAtTime(0.5, at);
                g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
                o.connect(g).connect(out);
                o.start(at); o.stop(at + 0.16);
                nodes.push(o);
            } else {
                const s = c.createBufferSource();
                s.buffer = noise(c);
                const f = c.createBiquadFilter();
                f.type = 'highpass';
                f.frequency.value = kind === 'hat' ? 7000 : 1500;
                const g = c.createGain();
                const len = kind === 'hat' ? 0.04 : 0.12;
                g.gain.setValueAtTime(kind === 'hat' ? 0.12 : 0.25, at);
                g.gain.exponentialRampToValueAtTime(0.001, at + len);
                s.connect(f).connect(g).connect(out);
                s.start(at); s.stop(at + len);
                nodes.push(s);
            }
        };

        // lead
        let t = t0;
        song.notes.forEach(({ n, len }) => {
            const d = len * song.eighth;
            const m = midi(n);
            if (m !== null) tone(song.wave, freq(m), t, d, 0.13);
            t += d;
        });

        // bass + drums, one chord per bar
        const barLen = song.bar * song.eighth;
        const bars = Math.ceil(song.duration / barLen);
        for (let b = 0; b < bars; b++) {
            const chord = song.chordList[b % song.chordList.length];
            const root = midi(chord + '2');
            const third = root + (song.minorSet.has(chord) ? 3 : 4);
            const bt = t0 + b * barLen;
            for (let i = 0; i < song.bar; i++) {
                const at = bt + i * song.eighth;
                if (at - t0 >= song.duration) break;
                if (i % 2 === 0) {
                    const n = [root, root + 7, third + 12, root + 7][(i / 2) % 4];
                    tone('triangle', freq(n), at, song.eighth * 0.9, 0.32);
                    drum(i % 4 === 0 ? 'kick' : 'snare', at);
                } else {
                    drum('hat', at);
                }
            }
        }
        return nodes;
    }

    // A player for one song: play(offset), pause(), stop(), position
    function player(song, { onEnd } = {}) {
        let nodes = [];
        let out = null;
        let startedAt = 0;
        let pausedAt = 0;
        let playing = false;
        let endTimer = null;

        const halt = () => {
            clearTimeout(endTimer);
            nodes.forEach(n => { try { n.stop(); } catch { /* not started */ } });
            nodes = [];
            if (out) out.disconnect();
            out = null;
        };

        return {
            song,
            get duration() { return song.duration; },
            get playing() { return playing; },
            get position() {
                return playing ? Math.min(song.duration, audio().currentTime - startedAt) : pausedAt;
            },
            play(offset = pausedAt) {
                halt();
                const c = audio();
                out = c.createGain();
                out.connect(master);
                nodes = schedule(song, offset, out);
                startedAt = c.currentTime + 0.05 - offset;
                playing = true;
                endTimer = setTimeout(() => {
                    playing = false;
                    pausedAt = 0;
                    halt();
                    if (onEnd) onEnd();
                }, (song.duration - offset + 0.15) * 1000);
            },
            pause() {
                if (!playing) return;
                pausedAt = this.position;
                playing = false;
                halt();
            },
            stop() {
                playing = false;
                pausedAt = 0;
                halt();
            }
        };
    }

    // simple one-shot sounds for the desktop (nudge, ding, ...)
    function beep(notes, type = 'square', vol = 0.15) {
        const c = audio();
        let t = c.currentTime + 0.02;
        notes.forEach(([n, len]) => {
            const m = typeof n === 'number' ? n : midi(n);
            if (m !== null) {
                const o = c.createOscillator();
                const g = c.createGain();
                o.type = type;
                o.frequency.value = freq(m);
                g.gain.setValueAtTime(vol, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + len);
                o.connect(g).connect(master);
                o.start(t); o.stop(t + len);
            }
            t += len;
        });
    }

    function connectMedia(element) {
        const c = audio();
        if (!mediaSources.has(element)) {
            const source = c.createMediaElementSource(element);
            source.connect(master);
            mediaSources.add(element);
        }
        return element;
    }

    return {
        songs,
        song: (id) => songs.find(s => s.id === id),
        player,
        connectMedia,
        beep,
        audio,
        get analyser() { audio(); return analyser; },
        get master() { audio(); return master; },
        get volume() { return volume; },
        set volume(v) { volume = v; applyVolume(); }
    };
})();
