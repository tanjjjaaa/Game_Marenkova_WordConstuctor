let motionFrame = null;
let movingCards = [];

const partDistractors = {
    'существительное': ['читать', 'смелый', 'весело', 'прыгать', 'тихий', 'далеко'],
    'глагол': ['дерево', 'светлый', 'громко', 'город', 'добрый', 'вчера'],
    'прилагательное': ['дом', 'гулять', 'быстро', 'окно', 'плавать', 'тихо'],
    'наречие': ['река', 'писать', 'синий', 'лес', 'бежать', 'новый'],
    'местоимение': ['книга', 'читать', 'синий', 'быстро', 'окно', 'плавать']
};

function stopMotion() {
    if (motionFrame !== null) cancelAnimationFrame(motionFrame);
    motionFrame = null;
}

// Размеры повёрнутой карточки
function cardBounds(card) {
    const angle = card.rotation * Math.PI / 180;
    const w = card.button.offsetWidth;
    const h = card.button.offsetHeight;
    const width = Math.abs(w * Math.cos(angle)) +
        Math.abs(h * Math.sin(angle));
    const height = Math.abs(w * Math.sin(angle)) +
        Math.abs(h * Math.cos(angle));
    return {
        left: card.x + (w - width) / 2,
        top: card.y + (h - height) / 2,
        right: card.x + (w + width) / 2,
        bottom: card.y + (h + height) / 2
    };
}

// Проверка столкновений
function cardsOverlap(a, b) {
    const first = cardBounds(a);
    const second = cardBounds(b);
    return first.left < second.right + 3 &&
        first.right + 3 > second.left &&
        first.top < second.bottom + 3 &&
        first.bottom + 3 > second.top;
}

// Отображение карточки
function updateCard(card) {
    card.button.style.transform =
        `translate(${card.x}px, ${card.y}px) rotate(${card.rotation}deg)`;
}

// Движение карточек
function startMotion() {
    const board = $('board');
    const count = [4, 4, 5, 5, 6][index];
    const speed = motionSpeed();
    const rotationSpeed = [45, 60, 90, 120, 150][index];

    const distractors = [...new Set([
        ...q.slice(2),
        ...(partDistractors[q[0]] || [])
    ])];

    const options = shuffle([
        q[1],
        ...shuffle(distractors).slice(0, count - 1)
    ]);

    movingCards = [];

    const columns = board.clientWidth >= 520 ? 3 : 2;
    const rows = Math.ceil(count / columns);
    const cells = shuffle(
        Array.from({length: columns * rows}, (_, i) => i)
    );
    const cellWidth = board.clientWidth / columns;
    const cellHeight = board.clientHeight / rows;

    options.forEach((word, i) => {
        const button = tile(word, i);
        button.classList.add('floating-word');
        board.append(button);

        const cell = cells[i];
        const angle = Math.random() * Math.PI * 2;

        const card = {
            button,
            word,
            x: (cell % columns) * cellWidth +
                (cellWidth - button.offsetWidth) / 2,
            y: Math.floor(cell / columns) * cellHeight +
                (cellHeight - button.offsetHeight) / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            rotation: Math.random() * 360,
            rotationSpeed: rotationSpeed *
                (Math.random() < 0.5 ? -1 : 1),
            rotating: true
        };

        movingCards.push(card);

        button.onclick = () => {
            if (locked || ended) return;
            card.rotating = false;
            card.rotation = 0;
            updateCard(card);
        };

        button.ondblclick = () => answerPart(card);

        button.onkeydown = event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                answerPart(card);
            }
        };
    });

    let previous = performance.now();

    function frame(now) {
        if (locked || ended || level !== 2) return;

        const dt = Math.min((now - previous) / 1000, 0.035);
        previous = now;

        for (const card of movingCards) {
            if (card.rotating) {
                card.rotation += card.rotationSpeed * dt;
                card.rotation %= 360;
            }

            for (const axis of ['x', 'y']) {
                const velocity = axis === 'x' ? 'vx' : 'vy';
                const old = card[axis];

                card[axis] += card[velocity] * dt;

                const bounds = cardBounds(card);

                if (axis === 'x') {
                    if (bounds.left < 0) {
                        card.x -= bounds.left;
                        card.vx = Math.abs(card.vx);
                    } else if (bounds.right > board.clientWidth) {
                        card.x -= bounds.right - board.clientWidth;
                        card.vx = -Math.abs(card.vx);
                    }
                } else {
                    if (bounds.top < 0) {
                        card.y -= bounds.top;
                        card.vy = Math.abs(card.vy);
                    } else if (bounds.bottom > board.clientHeight) {
                        card.y -= bounds.bottom - board.clientHeight;
                        card.vy = -Math.abs(card.vy);
                    }
                }

                const hit = movingCards.some(other =>
                    other !== card && cardsOverlap(card, other)
                );

                if (hit) {
                    card[axis] = old;
                    card[velocity] *= -1;
                }
            }

            const bounds = cardBounds(card);

            if (bounds.left < 0) card.x -= bounds.left;
            else if (bounds.right > board.clientWidth) {
                card.x -= bounds.right - board.clientWidth;
            }

            if (bounds.top < 0) card.y -= bounds.top;
            else if (bounds.bottom > board.clientHeight) {
                card.y -= bounds.bottom - board.clientHeight;
            }

            updateCard(card);
        }

        motionFrame = requestAnimationFrame(frame);
    }

    frame(previous);
}

// Проверка ответа
function answerPart(card) {
    if (locked || ended || level !== 2) return;

    if (Date.now() >= deadline) {
        endLevel(true);
        return;
    }

    stopMotion();

    movingCards.forEach(item => {
        item.rotating = false;
        item.rotation = 0;
        updateCard(item);

        if (item.word === q[1]) {
            item.button.classList.add('part-correct');
        } else if (item === card) {
            item.button.classList.add('part-wrong');
        }
    });

    grade(card.word === q[1], card.word);
}
