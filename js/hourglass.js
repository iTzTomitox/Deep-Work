// Reloj de arena del Pomodoro, basado en la plantilla Sandturn de uberdesigner (https://uberdesigner.ai/t/sandturn),
// adaptado a Deep Work: JavaScript sin framework, colores y tipografía de la app.
//
// El reloj no lleva su propio temporizador: lee el estado del Pomodoro de main.js en cada cuadro (getState) y lo dibuja.
// Girarlo (clic, arrastrar, Espacio o Enter) llama a onFlip, que arranca o pausa el temporizador de siempre, así que el
// tiempo enfocado se sigue sumando a la tarea como antes.

;(function () {
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
    const lerp = (a, b, k) => a + (b - a) * k
    const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
    const ei = (x) => x * x * x
    const hash = (n) => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
    const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
    const mix = (a, b, k) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})` }
    const mixA = (a, b, k, al) => { const A = hx(a), B = hx(b); return `rgba(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')},${al})` }

    // colores de Deep Work: rojo para el trabajo, turquesa para los descansos
    const ACCENT = { work: '#ff6b6b', break: '#4ecdc4', longBreak: '#4ecdc4' }
    const SAND_IDLE = '#e9e9e9'

    // fuente de puntos 5 × 7 para la cuenta regresiva
    const F = {
        '0': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
        '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
        '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
        '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
        '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
        '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
        '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
        '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
        '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
        '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
        ':': ['.', '#', '.', '.', '.', '#', '.'],
    }
    const gw = (c) => F[c][0].length

    // texto de puntos centrado en cx; prev → cur se funde carácter por carácter con k
    function dotStr(ctx, s, prev, k, cx, y, p, r, col, off) {
        const W = [...s].reduce((w, c) => w + gw(c) * p + p, -p)
        let x = cx - W / 2 + r
        ;[...s].forEach((c, i) => {
            const pc = prev[i] || c
            const g = F[c], g0 = F[pc] || g, w = gw(c)
            for (let rr = 0; rr < 7; rr++)
                for (let cc = 0; cc < w; cc++) {
                    const on = g[rr][cc] === '#' ? 1 : 0, on0 = g0[rr] && g0[rr][cc] === '#' ? 1 : 0
                    const dk = clamp((k - hash(i * 53 + rr * 7 + cc) * 0.5) / 0.5)
                    const v = pc === c ? on : lerp(on0, on, dk)
                    ctx.globalAlpha = off + (1 - off) * v
                    ctx.fillStyle = col
                    ctx.beginPath()
                    ctx.arc(x + cc * p, y + rr * p, r, 0, 6.283)
                    ctx.fill()
                }
            x += w * p + p
        })
        ctx.globalAlpha = 1
    }

    function sizeCanvas(c, w, h) {
        const d = Math.max(2, Math.min(3, window.devicePixelRatio || 1))
        c.width = w * d
        c.height = h * d
        c.style.width = w + 'px'
        c.style.height = h + 'px'
        const x = c.getContext('2d')
        x.setTransform(d, 0, 0, d, 0, 0)
        return x
    }

    const SC = 1.3
    const bulb = (u) => (u < 0.62 ? 5 + 45 * Math.sin((Math.PI * 0.5 * u) / 0.62) : 50 - 12 * Math.pow((u - 0.62) / 0.38, 2))
    const GRAINS = []
    for (let y = -105; y <= 105; y += 6)
        for (let x = -48; x <= 48; x += 6) {
            const u = Math.abs(y) / 112
            if (Math.abs(y) > 5 && Math.abs(x) < bulb(u) - 6) GRAINS.push({ x, y, s: hash(x * 13 + y * 7) })
        }
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ROT = reduceMotion ? 1 : 800   // vuelta del reloj
    const SETTLE = reduceMotion ? 1 : 300 // la arena se acomoda
    const BACK = reduceMotion ? 1 : 700  // la arena vuelve al reiniciar
    const fmt = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')

    /**
     * els: { root, hg, dg, pd, focus, card, panelLayer, percent, ends, idleText, lengthEl }
     * getState(): { remaining, initialSeconds, running, sessionMode }
     * onFlip(): arranca o pausa el temporizador
     */
    function createHourglass(els, getState, onFlip) {
        const c = sizeCanvas(els.hg, 440, 470)
        const dg = sizeCanvas(els.dg, 300, 64)
        const pd = sizeCanvas(els.pd, 340, 8)

        const st = {
            flips: 0, rotT0: -1e9, rotFrom: 0, rotTo: 0,
            dFrom: 1, aFrom: 1, // dónde estaba la arena cuando empezó la última vuelta
            lastRunning: false, lastMode: null, lastRemaining: null, remChangedAt: 0,
            backFrom: 0, backT0: -1e9, // la arena que vuelve al reiniciar
            on: 0, accent: 0, last: -1,
            shown: '', prevShown: '', swapT: 0,
            d: 1, aTop: 1, // cómo quedó el último cuadro
        }

        function startTurn(now) {
            st.dFrom = st.d
            st.aFrom = st.aTop
            st.rotFrom = st.rotTo
            st.rotTo += Math.PI
            st.rotT0 = now
            st.flips++
        }

        // el reloj se gira desde la arena: arrancar o pausar
        let drag = false
        const down = (e) => { try { els.hg.setPointerCapture(e.pointerId) } catch (_) {} drag = true }
        const up = () => { if (drag) { drag = false; if (performance.now() - st.rotT0 > ROT) onFlip() } }
        const key = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (performance.now() - st.rotT0 > ROT) onFlip() } }
        els.hg.addEventListener('pointerdown', down)
        els.hg.addEventListener('pointerup', up)
        els.hg.addEventListener('pointercancel', () => { drag = false })
        els.hg.addEventListener('keydown', key)

        function frame(now) {
            if (!els.hg.isConnected) return // se cambió de sección: el reloj deja de dibujarse
            const dt = st.last < 0 ? 0 : Math.min(0.1, (now - st.last) / 1000)
            st.last = now
            const s = getState()
            const total = Math.max(1, s.initialSeconds)

            // el reloj se da vuelta cada vez que el temporizador arranca o se pausa (con el botón o girándolo),
            // y cuando termina un bloque y arranca solo el descanso
            if (st.lastMode === null) { st.lastMode = s.sessionMode; st.lastRunning = s.running; st.lastRemaining = s.remaining }
            const modeChanged = s.sessionMode !== st.lastMode
            if (s.running !== st.lastRunning || (modeChanged && s.running)) startTurn(now)
            // si el tiempo restante sube (reiniciar, otro bloque, cambio de minutos), la arena vuelve arriba
            if (s.remaining > st.lastRemaining && !modeChanged) { st.backFrom = 1 - st.aTopVisual; st.backT0 = now }
            if (s.remaining !== st.lastRemaining) st.remChangedAt = now
            st.lastRunning = s.running
            st.lastMode = s.sessionMode
            st.lastRemaining = s.remaining

            // cuánta arena queda arriba (0..1), suave entre segundo y segundo
            const frac = s.running ? clamp((now - st.remChangedAt) / 1000) : 0
            let left = clamp((s.remaining - frac) / total)
            const backK = clamp((now - st.backT0) / BACK)
            if (backK < 1) left = 1 - st.backFrom * (1 - eio(backK))
            st.aTopVisual = left
            const p = 1 - left

            // la vuelta: el vidrio gira y la arena se acomoda del lado que quedó abajo
            const turnK = clamp((now - st.rotT0) / (ROT + SETTLE))
            const th = st.rotFrom + (st.rotTo - st.rotFrom) * eio(clamp((now - st.rotT0) / ROT))
            const upright = st.flips % 2 === 0
            const dTarget = upright ? 1 : 0
            const aTarget = upright ? left : 1 - left // arena en el bulbo "de arriba" del dibujo
            const d = lerp(st.dFrom, dTarget, eio(turnK))
            const aT = turnK < 1 ? lerp(st.aFrom, aTarget, eio(turnK)) : aTarget
            const aB = 1 - aT
            st.d = d
            st.aTop = aT

            st.on += ((s.running ? 1 : 0) - st.on) * (1 - Math.exp(-dt * 3.713))
            st.accent += ((s.sessionMode === 'work' ? 0 : 1) - st.accent) * (1 - Math.exp(-dt * 4))
            const on = st.on
            const accent = mix(ACCENT.work, ACCENT.break, st.accent)
            const accentHex = st.accent < 0.5 ? ACCENT.work : ACCENT.break

            // modo foco: un círculo oscuro crece desde el reloj y cubre la sección
            const rootR = els.root.getBoundingClientRect()
            const r = els.hg.getBoundingClientRect()
            const R = 2600 * ei(clamp(on * 1.1))
            els.focus.style.clipPath = `circle(${R}px at ${r.left - rootR.left + r.width / 2}px ${r.top - rootR.top + r.height / 2}px)`
            els.focus.style.setProperty('--glow', mixA(accentHex, accentHex, 0, 0.10 * on))
            els.panelLayer.style.opacity = String(on)
            els.panelLayer.style.background = st.accent < 0.5
                ? 'linear-gradient(135deg, #e94b4b 0%, #ff6b6b 55%, #ff9d8a 100%)'
                : 'linear-gradient(135deg, #2aa79e 0%, #4ecdc4 55%, #8ee6df 100%)'
            els.card.style.setProperty('--card-line', mixA('#ffffff', accentHex, on, 0.06 + on * 0.18))
            for (const el of els.rolls) el.firstElementChild.style.transform = `translateY(${(-on * 100) / 2}%)`

            // textos
            els.idleText.textContent = p > 0.001 && !s.running ? 'En pausa: girá el reloj para seguir' : 'Girá el reloj para empezar'
            els.lengthEl.textContent = Math.round(total / 60) + ' min'
            if (s.running) els.ends.textContent = 'Termina a las ' + new Date(Date.now() + s.remaining * 1000).toTimeString().slice(0, 5)
            els.percent.textContent = Math.floor(p * 100) + '%'

            // cuenta regresiva de puntos
            const str = fmt(Math.max(0, s.remaining))
            if (str !== st.shown) { st.prevShown = st.shown || str; st.shown = str; st.swapT = now }
            dg.clearRect(0, 0, 300, 64)
            dotStr(dg, st.shown, st.prevShown, clamp((now - st.swapT) / 260), 150, 6, 9, 3.2, '#ffffff', 0.08)

            // una fila de puntos, uno por minuto del bloque (hasta 60)
            pd.clearRect(0, 0, 340, 8)
            const n = clamp(Math.round(total / 60), 1, 60)
            const step = n > 1 ? 332 / (n - 1) : 0
            const rad = Math.min(2.6, Math.max(1.2, step * 0.19))
            const done = Math.floor(p * n)
            for (let i = 0; i < n; i++) {
                const cur = i === done && s.running
                pd.globalAlpha = i < done ? 0.95 : cur ? 0.55 + 0.45 * Math.sin(now / 180) : 0.22
                pd.fillStyle = '#ffffff'
                pd.beginPath()
                pd.arc(4 + i * step, 4, rad, 0, 6.283)
                pd.fill()
            }
            pd.globalAlpha = 1

            // el reloj de arena
            c.clearRect(0, 0, 440, 470)
            c.save()
            c.translate(220, 235)
            c.rotate(th)
            c.scale(SC, SC)
            c.beginPath()
            for (let y = -112; y <= 112; y += 2) { const x = bulb(Math.abs(y) / 112); if (y === -112) c.moveTo(x, y); else c.lineTo(x, y) }
            for (let y = 112; y >= -112; y -= 2) c.lineTo(-bulb(Math.abs(y) / 112), y)
            c.closePath()
            c.fillStyle = `rgba(255,255,255,${0.05 + on * 0.02})`
            c.fill()
            c.lineWidth = 1.5
            c.strokeStyle = `rgba(255,255,255,${0.22 + on * 0.08})`
            c.stroke()
            c.strokeStyle = `rgba(255,255,255,${0.32 - on * 0.14})`
            c.lineWidth = 2
            c.beginPath()
            for (let y = -96; y <= -40; y += 2) c.lineTo(-bulb(Math.abs(y) / 112) + 7, y)
            c.stroke()

            const H = 96
            const sand = mix(SAND_IDLE, accentHex, on)
            c.fillStyle = sand
            const hB = aB * H, hT = aT * H
            const yB0 = lerp(6, 108 - hB, d), yT0 = lerp(-6 - hT, -108, 1 - d)
            for (const g of GRAINS) {
                const f = g.y > 0 ? g.y >= yB0 && g.y <= yB0 + hB : g.y >= yT0 && g.y <= yT0 + hT
                if (f) { c.globalAlpha = 0.75 + g.s * 0.25; c.beginPath(); c.arc(g.x + (g.s - 0.5) * 1.2, g.y, 1.9, 0, 6.283); c.fill() }
            }
            // el hilo de arena que cae mientras corre el tiempo
            if (s.running && turnK >= 1 && left > 0 && left < 1) {
                const downDir = upright ? 1 : -1
                const surf = downDir > 0 ? yB0 : yT0 + hT
                const len = Math.abs(surf) - 6
                const ph = (now * 0.09) % 6
                for (let k = 0; k < len; k += 6) {
                    const y = downDir * (6 + k + ph)
                    if (Math.abs(y) < Math.abs(surf)) { c.globalAlpha = 0.85; c.beginPath(); c.arc(0, y, 1.6, 0, 6.283); c.fill() }
                }
            }
            c.globalAlpha = 1
            // postes y tapas de metal
            const gr = c.createLinearGradient(-64, 0, 64, 0)
            gr.addColorStop(0, mix('#2a2b30', '#3a3b42', on))
            gr.addColorStop(0.5, mix('#55575f', '#7a7d88', on))
            gr.addColorStop(1, mix('#232428', '#2f3138', on))
            c.fillStyle = gr
            for (const sx of [-60, 56]) { c.beginPath(); c.roundRect(sx, -114, 4, 228, 2); c.fill() }
            for (const cy of [-132, 114]) { c.beginPath(); c.roundRect(-68, cy, 136, 18, 7); c.fill() }
            c.restore()

            requestAnimationFrame(frame)
        }

        st.aTopVisual = 1
        requestAnimationFrame(frame)
    }

    window.createHourglass = createHourglass
})()
