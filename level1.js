// Карточки слов
function sentenceTile(i) {
    const button = tile(words[i], i);
    button.draggable = !locked;
    button.setAttribute('aria-label', words[i]);
    if (imageCards.has(i)) {
        const img = document.createElement('img');
        img.className = 'word-image';
        img.alt = words[i];
        img.draggable = false;
        img.onerror = function () {
            button.textContent = words[i];
        };
        button.replaceChildren(img);
        img.src = imageCards.get(i);
    }
    button.onclick = function () {
        if (locked || ended) return;
        if (chosen.includes(i)) {
            chosen = chosen.filter(value => value !== i);
        } else {
            chosen.push(i);
        }
        drawSentence(true);
    };
    button.ondragstart = function (event) {
        if (locked || ended) {
            event.preventDefault();
            return;
        }
        draggedIndex = i;
        event.dataTransfer.setData('text/plain', String(i));
        event.dataTransfer.effectAllowed = 'move';
        button.classList.add('dragging');
    };
    button.ondragend = function () {
        draggedIndex = null;
        button.classList.remove('dragging');
        clearDropHighlights();
    };
    return button;
}
// Отображение предложения
function drawSentence(animate = false) {
    const oldPositions = new Map();
    if (animate) {
        document.querySelectorAll('.sentence-zone .word').forEach(button => {
            oldPositions.set(Number(button.dataset.idx), button.getBoundingClientRect());
        });
    }
    $('board').replaceChildren();
    $('answer').replaceChildren();
    words.forEach((word, i) => {
        if (!chosen.includes(i)) $('board').append(sentenceTile(i));
    });
    chosen.forEach(i => $('answer').append(sentenceTile(i)));
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.querySelectorAll('.sentence-zone .word').forEach(button => {
            const old = oldPositions.get(Number(button.dataset.idx));
            if (!old) return;
            const current = button.getBoundingClientRect();
            button.animate([
                { transform: `translate(${old.left - current.left}px, ${old.top - current.top}px)` },
                { transform: 'translate(0, 0)' }
            ], { duration: animationDuration(), easing: 'ease-out' });
        });
    }
}
function clearDropHighlights() {
    document.querySelectorAll('.drop-active, .drop-before, .drop-after').forEach(element => {
        element.classList.remove('drop-active', 'drop-before', 'drop-after');
    });
}
function canDrop() {
    return level === 1 && !locked && !ended && draggedIndex !== null;
}
// Перетаскивание
[$('board'), $('answer')].forEach(zone => {
    zone.ondragover = function (event) {
        if (!canDrop()) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        clearDropHighlights();
        zone.classList.add('drop-active');
        const target = event.target.closest('.word');
        if (zone === $('answer') && target && Number(target.dataset.idx) !== draggedIndex) {
            const rect = target.getBoundingClientRect();
            target.classList.add(event.clientX < rect.left + rect.width / 2 ? 'drop-before' : 'drop-after');
        }
    };
    zone.ondragleave = function (event) {
        if (!zone.contains(event.relatedTarget)) clearDropHighlights();
    };
    zone.ondrop = function (event) {
        if (!canDrop()) return;
        event.preventDefault();
        const i = draggedIndex;
        const target = event.target.closest('.word');
        const targetIndex = target ? Number(target.dataset.idx) : null;
        if (zone === $('answer') && targetIndex === i) {
            draggedIndex = null;
            clearDropHighlights();
            return;
        }
        chosen = chosen.filter(value => value !== i);
        if (zone === $('answer')) {
            let position = chosen.indexOf(targetIndex);
            if (position === -1) {
                position = chosen.length;
            } else {
                const rect = target.getBoundingClientRect();
                if (event.clientX >= rect.left + rect.width / 2) position++;
            }
            chosen.splice(position, 0, i);
        }
        draggedIndex = null;
        clearDropHighlights();
        drawSentence(true);
    };
});
