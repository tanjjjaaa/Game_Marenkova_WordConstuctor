let flippedWords = new Set();
let fixDrag = null;
function prepareFlippedWords() {
    const ratio = [0.25, 0.4, 0.5, 0.65, 0.8][index];
    const count = Math.max(1, Math.round(words.length * ratio));
    flippedWords = new Set(shuffle(words.map((word, i) => i)).slice(0, count));
}
function selectFix(i) {
    if (locked || ended || level !== 3 || i < 0 || i >= words.length) return;
    flippedWords.delete(i);
    selected = i;
    drawFix();
    $('feedback').textContent = '';
}
// Перетаскивание карточек
function stopFixDrag() {
    const drag = fixDrag;
    if (!drag) return;
    fixDrag = null;
    drag.ghost?.remove();
    drag.button.classList.remove('fix-drag-source');
    drag.zone?.classList.remove('drop-active');
    if (drag.button.hasPointerCapture(drag.id)) drag.button.releasePointerCapture(drag.id);
}
function bindFixDrag(button, wordText, i) {
    button.onpointerdown = event => {
        if (locked || ended || fixDrag || !event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        const rect = button.getBoundingClientRect();
        fixDrag = {button, id: event.pointerId, i, startX: event.clientX, startY: event.clientY,
            offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top,
            width: rect.width, height: rect.height, zone: $('answer').querySelector('.fix-target'), ghost: null};
        button.setPointerCapture(event.pointerId);
    };
    button.onpointermove = event => {
        const drag = fixDrag;
        if (!drag || drag.id !== event.pointerId) return;
        if (locked || ended || level !== 3) { stopFixDrag(); return; }
        if (!drag.ghost) {
            if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
            flippedWords.delete(i);
            wordText.classList.remove('flipped-word');
            drag.ghost = button.cloneNode(true);
            drag.ghost.classList.add('fix-drag-ghost');
            drag.ghost.tabIndex = -1;
            drag.ghost.setAttribute('aria-hidden', 'true');
            drag.ghost.style.width = `${drag.width}px`;
            drag.ghost.style.height = `${drag.height}px`;
            button.classList.add('fix-drag-source');
            document.body.append(drag.ghost);
        }
        drag.ghost.style.left = `${event.clientX - drag.offsetX}px`;
        drag.ghost.style.top = `${event.clientY - drag.offsetY}px`;
        drag.zone?.classList.toggle('drop-active', isFixDrop(drag.zone, event));
    };
    button.onpointerup = event => {
        const drag = fixDrag;
        if (!drag || drag.id !== event.pointerId) return;
        const moved = Boolean(drag.ghost);
        const accepted = moved && isFixDrop(drag.zone, event);
        stopFixDrag();
        if (locked || ended || level !== 3) return;
        if (accepted) selectFix(i);
        else if (!moved) { flippedWords.delete(i); wordText.classList.remove('flipped-word'); }
    };
    button.onpointercancel = button.onlostpointercapture = event => {
        if (fixDrag?.id === event.pointerId) stopFixDrag();
    };
}
function isFixDrop(zone, event) {
    if (!zone || !zone.isConnected) return false;
    const rect = zone.getBoundingClientRect();
    return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
}
// Отображение задания
function drawFix() {
    stopFixDrag();
    const board = $('board'), answer = $('answer');
    board.replaceChildren();
    answer.replaceChildren();
    answer.classList.toggle('fix-remove-mode', q[0] === 'remove');
    answer.classList.toggle('fix-add-mode', q[0] === 'add');
    words.forEach((word, i) => {
        if (selected === i) return;
        const button = tile(word, i);
        button.classList.add('fix-word-card');
        const number = document.createElement('span');
        number.className = 'fix-word-number';
        number.textContent = `${i + 1}.`;
        const wordText = document.createElement('span');
        wordText.className = 'fix-word-text';
        wordText.textContent = word;
        wordText.classList.toggle('flipped-word', flippedWords.has(i));
        button.replaceChildren(number, wordText);
        bindFixDrag(button, wordText, i);
        board.append(button);
    });
    const zone = document.createElement('div');
    zone.className = 'fix-target ' + (q[0] === 'remove' ? 'fix-trash' : 'fix-gap');
    if (q[0] === 'add') {
        const [before, after] = q[1].split('___');
        answer.append(document.createTextNode(before));
        zone.dataset.after = after;
    }
    zone.classList.toggle('fix-filled', selected !== null);
    if (selected === null) {
        zone.setAttribute('aria-label', q[0] === 'remove' ? 'Корзина' : 'Пропуск');
        zone.append(document.createElement('span'));
    } else {
        const picked = tile(words[selected], selected);
        picked.classList.add('fix-picked');
        picked.title = 'Нажми, чтобы вернуть слово';
        picked.onclick = () => { if (!locked && !ended) { selected = null; drawFix(); } };
        zone.append(picked);
    }
    answer.append(zone);
    if (q[0] === 'add') answer.append(document.createTextNode(zone.dataset.after));
}
function correctedFix() {
    return q[0] === 'remove' ? q[1].split(' ').filter(word => word !== q[2]).join(' ') : q[1].replace('___', q[2]);
}
