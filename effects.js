// Дополнительные визуальные эффекты
const Effects = (() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function typeTitle() {
        const title = document.querySelector('.start-header h1');
        if (!title || reduced) return;
        const lines = title.innerText.trim().split(/\s+/);
        title.setAttribute('aria-label', lines.join(' '));
        title.replaceChildren();
        let delay = 0;
        lines.forEach((line, i) => {
            if (i) title.append(document.createElement('br'));
            for (const letter of line) {
                const span = document.createElement('span');
                span.textContent = letter;
                span.style.visibility = 'hidden';
                title.append(span);
                setTimeout(() => span.style.visibility = 'visible', delay += 65);
            }
        });
    }
    function points(amount) {
        if (reduced) return;
        const target = document.getElementById('score');
        const label = document.createElement('b');
        label.className = amount < 0 ? 'score-pop negative' : 'score-pop';
        label.textContent = amount > 0 ? '+' + amount : amount;
        label.setAttribute('aria-hidden', 'true');
        const value = document.createElement('b');
        value.className = 'score-value';
        value.textContent = target.textContent;
        target.replaceChildren(value);
        value.append(label);
        setTimeout(() => label.remove(), 1000);
    }
    function urgent(timer, active) {
        timer.classList.toggle('timer-urgent', active && !reduced);
    }
    function confetti(level) {
        const messages = [
            ['Молодец!', 'Отличное начало!', 'У тебя получилось!'],
            ['Так держать!', 'Отличная работа!', 'Ты на верном пути!'],
            ['Ты отлично справился!', 'Все уровни пройдены!', 'Прекрасный результат!']
        ];
        const options = messages[level - 1] || messages[0];
        const banner = document.createElement('div');
        banner.className = 'celebration-message';
        banner.setAttribute('role', 'status');
        const message = options[Math.floor(Math.random() * options.length)];
        banner.setAttribute('aria-label', message);

        const middle = (message.length - 1) / 2;

        [...message].forEach((letter, i) => {
            const span = document.createElement('span');
            const position = (i - middle) / Math.max(1, middle);

            span.textContent = letter === ' ' ? '\u00A0' : letter;
            span.setAttribute('aria-hidden', 'true');
            span.style.transform = `
                translateY(${-14 * (1 - position ** 2)}px)
                rotate(${position * 9}deg)
            `;

            banner.append(span);
        });
        document.body.append(banner);
        const duration = 2500;
        if (reduced) {
            setTimeout(() => banner.remove(), duration);
            return;
        }
        const canvas = document.createElement('canvas');
        canvas.className = 'confetti-layer';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.append(canvas);
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            canvas.remove();
            setTimeout(() => banner.remove(), duration);
            return;
        }
        const colors = ['#315d86', '#e6b94f', '#bd6048', '#8fa8bf'];
        const letters = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
        const shapes = ['letter', 'rectangle', 'circle'];
        const particles = [];
        const scale = Math.min(1, canvas.width / 800, canvas.height / 600);
        const gravity = 220 * scale;

        // Взрыв частиц вокруг надписи
        function burst(count, offset) {
            const rect = banner.getBoundingClientRect();
            const y = rect.top + rect.height / 2 + offset;
            const gap = 28 * scale;
            for (const x of [Math.max(12, rect.left - gap), Math.min(canvas.width - 12, rect.right + gap)]) {
                for (let i = 0; i < count; i++) {
                    const direction = Math.random() * Math.PI * 2;
                    const speed = (65 + Math.random() * 210) * scale;
                    particles.push({
                        x, y,
                        vx: Math.cos(direction) * speed,
                        vy: Math.sin(direction) * speed,
                        angle: Math.random() * Math.PI * 2,
                        rotation: (Math.random() - 0.5) * 8,
                        size: (4 + Math.random() * 6) * Math.max(0.7, scale),
                        color: colors[Math.floor(Math.random() * colors.length)],
                        shape: shapes[Math.floor(Math.random() * shapes.length)],
                        letter: letters[Math.floor(Math.random() * letters.length)]
                    });
                }
            }
        }
        burst(90, 0);
        const start = performance.now();
        let last = start;
        let secondBurst = false;

        // Анимация частиц
        function frame(now) {
            const dt = Math.min((now - last) / 1000, 0.05);
            const elapsed = now - start;
            last = now;
            if (!secondBurst && elapsed >= 300) {
                burst(55, 24 * scale);
                secondBurst = true;
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (const p of particles) {
                p.vy += gravity * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.angle += p.rotation * dt;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = elapsed < 1500 ? 1 : Math.max(0, (duration - elapsed) / 1000);
                if (p.shape === 'letter') {
                    ctx.font = `bold ${p.size * 2}px Arial`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(p.letter, 0, 0);
                } else if (p.shape === 'rectangle') {
                    ctx.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
                } else {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
            if (elapsed < duration) {
                requestAnimationFrame(frame);
            } else {
                canvas.remove();
                banner.remove();
            }
        }
        requestAnimationFrame(frame);
    }
    function count(target, value, format) {
        if (reduced || !Number.isFinite(value)) return;
        const start = performance.now();
        function frame(now) {
            const t = Math.min(1,(now-start)/900);
            target.textContent = format(Math.round(value*(1-(1-t)**3)));
            if (t<1) requestAnimationFrame(frame);
        }
        target.textContent = format(0);
        requestAnimationFrame(frame);
    }
    return {typeTitle, points, urgent, confetti, count};
})();
Effects.typeTitle();
// Подбор размера страницы под доступную область окна
function fitPage() {
    if (!document.body.matches('.start-page, .game-page')) return;
    const main = document.querySelector('main');
    main.style.zoom = '1';
    const h = main.offsetHeight;
    const w = main.offsetWidth;
    main.style.zoom = Math.min(1, (innerHeight-16)/Math.max(1,h), (innerWidth-16)/Math.max(1,w));
}
if (document.body.matches('.start-page, .game-page')) {
    addEventListener('resize', fitPage);
    const main = document.querySelector('main');
    new MutationObserver(() => requestAnimationFrame(fitPage)).observe(main, {childList:true, subtree:true, characterData:true});
    addEventListener('load', fitPage);
    fitPage();
}
