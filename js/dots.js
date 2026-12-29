// Números en puntos para las tarjetas (Dashboard y Estadísticas), con la misma fuente 5 × 7 de la cuenta regresiva
// del reloj de arena. Cada <canvas data-dots-source="id"> dibuja en puntos el número del elemento con ese id.

;(function () {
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

    // "4h 5m" → "4:05", "12d" → "12", "7" → "7"
    function toDots(text) {
        const t = String(text || '')
        const hm = t.match(/(\d+)\s*h\s*(\d+)\s*m/)
        if (hm) return `${hm[1]}:${hm[2].padStart(2, '0')}`
        const digits = t.replace(/\D/g, '')
        return digits || '0'
    }

    // dibuja s en puntos: p = separación entre puntos, r = radio, off = opacidad de los puntos apagados
    function draw(canvas, s, { p = 7, r = 2.4, color = '#ffffff', off = 0.08 } = {}) {
        const chars = [...s].filter(c => F[c])
        const w = chars.reduce((acc, c) => acc + F[c][0].length * p + p, -p) + r * 2
        const h = 6 * p + r * 2
        const d = Math.max(2, Math.min(3, window.devicePixelRatio || 1))
        canvas.width = Math.ceil(w * d)
        canvas.height = Math.ceil(h * d)
        canvas.style.width = Math.ceil(w) + 'px'
        canvas.style.height = Math.ceil(h) + 'px'
        const ctx = canvas.getContext('2d')
        ctx.setTransform(d, 0, 0, d, 0, 0)
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = color
        let x = r
        chars.forEach(c => {
            const g = F[c]
            for (let row = 0; row < 7; row++)
                for (let col = 0; col < g[row].length; col++) {
                    ctx.globalAlpha = g[row][col] === '#' ? 1 : off
                    ctx.beginPath()
                    ctx.arc(x + col * p, r + row * p, r, 0, Math.PI * 2)
                    ctx.fill()
                }
            x += g[0].length * p + p
        })
        ctx.globalAlpha = 1
    }

    function renderAll(root = document) {
        root.querySelectorAll('canvas[data-dots-source]').forEach(c => {
            const src = document.getElementById(c.dataset.dotsSource)
            draw(c, toDots(src ? src.textContent : '0'), { color: c.dataset.dotsColor || '#ffffff' })
        })
    }

    window.DWDots = { draw, toDots, renderAll }
})()
