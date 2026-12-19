function motionSpeed() { return [35, 50, 65, 80, 95][index]; }
function animationDuration() { return Math.max(150, (level === 1 ? 420 : 280) - index * 30); }
// Вспомогательные функции
function shuffle(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
// Получение данных игрока
let name = (localStorage.getItem('wordGamePlayer') || '').trim();
let imageCards = new Map();
let draggedIndex = null;
if (!name) {
    location.replace('../index.html');
}
// Переменные игры
let level = 1;
let score = 0;
let correct = 0;
let totalCorrect = 0;
let index = 0;
let questions = [];
let q;
let chosen = [];
let words = [];
let selected = null;
let locked = false;
let ended = false;
let deadline;
let tick;
let nextQuestionTimer = null;
let completed = 0;
let hintStep = 0;
const limits = [0, 100, 75, 55];
// Обновление информации об игре
function stats() {
    $('level').textContent =
        `Уровень ${level} · ${Math.min(index + 1, 5)}/5`;
    $('difficulty').textContent = `Сложность: ${['', 'начальная', 'средняя', 'высокая'][level]}`;
    $('score').textContent =
        `Баллы: ${score}`;
}
// Запуск уровня
function startLevel() {
    index = 0;
    correct = 0;
    const collections = [
        null,
        sentences,
        parts,
        fixes
    ];
    questions = shuffle(collections[level]).slice(0, 5);
    if (level === 1 && !questions.some(task => task[0].split(' ').some(word => wordImages.some(item => normalizeSentence(item.word) === normalizeSentence(word))))) {
        questions[0] = shuffle(sentences.filter(task => task[0].split(' ').some(word => wordImages.some(item => normalizeSentence(item.word) === normalizeSentence(word)))))[0];
        questions = shuffle(questions);
    }
    if (level === 2) {
        const categories = [...new Set(parts.map(task => task[0]))];
        questions = shuffle(categories).slice(0, 5).map(category => {
            const variants = parts.filter(task => task[0] === category);
            return shuffle(variants)[0];
        });
    }
    if (level === 3) {
        const remove = shuffle(fixes.filter(task => task[0] === 'remove'));
        const add = shuffle(fixes.filter(task => task[0] === 'add'));
        questions = shuffle([...remove.slice(0, 2), ...add.slice(0, 2),
            shuffle([...remove.slice(2), ...add.slice(2)])[0]]);
    }
    deadline = Date.now() + limits[level] * 1000;
    clearInterval(tick);
    tick = setInterval(clock, 150);
    render();
    clock();
}
// Таймер
function clock() {
    let left = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
    );
    const timer = $('timer');
    const remaining = Math.max(0, Math.min(limits[level], (deadline - Date.now()) / 1000));
    const ratio = remaining / limits[level];
    const hue = 120 * Math.max(0, (remaining - 10) / (limits[level] - 10));
    if (timer.textContent !== String(left)) timer.textContent = left;
    Effects.urgent(timer, left > 0 && left <= 10);
    timer.style.setProperty('--timer-progress', `${ratio * 360}deg`);
    timer.style.setProperty('--timer-color', left <= 10 ? '#c84c42' : `hsl(${hue}, 48%, 45%)`);
    timer.setAttribute('aria-label', `Осталось ${left} секунд`);
    if (!left) {
        endLevel(true);
    }
}
// Динамическое создание игровых элементов
function tile(word, idx) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'word';
    button.textContent = word;
    button.dataset.idx = idx;
    return button;
}
// Отображение текущего задания
function render() {
    stopMotion();
    $('board').classList.toggle('motion-board', level === 2);
    $('board').classList.toggle('fix-board', level === 3);
    $('answer').classList.toggle('fix-answer', level === 3);
    $('answer').classList.remove('fix-remove-mode', 'fix-add-mode');
    locked = false;
    chosen = [];
    selected = null;
    q = questions[index];
    hintStep = 0;
    $('hint').disabled = false;
    $('board').replaceChildren();
    $('answer').replaceChildren();
    $('feedback').textContent = '';
    $('feedback').className = '';
    $('check').hidden = level === 2;
    $('check').disabled = false;
    $('reset').hidden = level === 2;
    $('reset').disabled = false;
    draggedIndex = null;
    clearDropHighlights();
    $('board').classList.toggle('sentence-zone', level === 1);
    $('answer').classList.toggle('sentence-zone', level === 1);
    $('answer').hidden = level === 2;
    $('finish').disabled = false;
    stats();
// Уровень 1. составление предложений
    if (level === 1) {
        $('question').textContent =
            'Собери предложение';
        $('instruction').textContent =
            'Перетащи слова или нажми на них. В ответе карточки можно переставлять.';
        words = shuffle(q[0].split(' '));
        imageCards = new Map();
        const available = words.map((word, i) => ({
            i,
            item: wordImages.find(item => item.word.toLowerCase() === word.toLowerCase())
        })).filter(entry => entry.item);
        available.forEach(entry =>
            imageCards.set(entry.i, entry.item.image));
        drawSentence();
    }
// Уровень 2. части речи
    if (level === 2) {
        $('question').textContent =
            'Найди слово: ' + q[0];
        $('instruction').textContent =
            'Один клик — остановить вращение карточки. Двойной клик — выбрать ответ.';
        startMotion();
    }
// Уровень 3. исправление предложений
    if (level === 3) {
        if (q[0] === 'remove') {
            $('question').textContent =
                'Убери лишнее слово';
        } else {
            $('question').textContent =
                'Добавь пропущенное слово';
        }
        $('instruction').textContent =
            (q[0] === 'remove' ? 'Перетащи лишнее слово в корзину' : 'Перетащи слово в пропуск') +
            ' или выбери кликом / клавишей 1–6. Затем нажми «Проверить».';
        if (q[0] === 'remove') {
            words = q[1].split(' ');
        } else {
            words = shuffle([q[2], ...shuffle(q.slice(3)).slice(0, index < 2 ? 2 : index < 4 ? 3 : 4)]);
        }
        prepareFlippedWords();
        drawFix();
    }
}
// Проверка ответа
function check() {
    if (locked || ended) {
        return;
    }
    if (level === 1) {
        if (chosen.length !== words.length) {
            $('feedback').className = '';
            $('feedback').textContent =
                'Используй все слова.';
            return;
        }
        const answer = chosen
            .map(i => words[i])
            .join(' ');
        const isCorrect = q.some(sentence => {
            return normalizeSentence(sentence) === normalizeSentence(answer);
        });
        grade(isCorrect);
    }
    else if (level === 3) {
        if (selected === null) {
            $('feedback').className = '';
            $('feedback').textContent =
                'Выбери слово.';
            return;
        }
        grade(words[selected] === q[2]);
    }
}
// Начисление баллов
function grade(ok, partAnswer) {
    if (locked || ended) {
        return;
    }
    if (Date.now() >= deadline) {
        endLevel(true);
        return;
    }
    locked = true;
    $('hint').disabled = true;
    const given = level === 1 ? chosen.map(i => words[i]).join(' ') : level === 2 ? partAnswer : words[selected];
    Analytics.record(level, index, q, given, ok);
    if (ok) {
        score += level * 10;
        correct++;
        totalCorrect++;
    } else {
        score -= level * 5;
    }
    if (ok) {
        $('feedback').className = 'good';
        $('feedback').textContent =
            'Верно! +' + level * 10 + ' баллов';
    } else {
        $('feedback').className = 'wrong';
        $('feedback').textContent =
            'Ошибка. −' + level * 5 + ' баллов';
        if (level === 1) {
            $('feedback').textContent += '. Например: ' + q[0] + '.';
        } else if (level === 2) {
            $('feedback').textContent += '. Правильный ответ: ' + q[1] + '.';
        } else if (level === 3) {
            $('feedback').textContent += '. Правильно: ' + correctedFix() + '.';
        }
    }
    if (level === 3) {
        const picked = $('answer').querySelector('.fix-picked');
        if (picked) picked.classList.add(ok ? 'fix-correct' : 'fix-wrong');
    }
    $('check').disabled = true;
    $('reset').disabled = true;
    document.querySelectorAll('.word').forEach(button => {
        button.disabled = true;
        button.draggable = false;
        button.style.animationPlayState = 'paused';
    });
    stats();
    Effects.points(ok ? level * 10 : -level * 5);
    clearInterval(tick);
    const pauseStart = Date.now();
    nextQuestionTimer = setTimeout(function () {
        nextQuestionTimer = null;
        if (ended) {
            return;
        }
        deadline += Date.now() - pauseStart;
        index++;
        if (index >= questions.length) {
            endLevel(false);
        } else {
            render();
            tick = setInterval(clock, 150);
            clock();
        }
    }, !ok && level !== 2 ? 2500 : 1200);
}
// Обработчики кнопок
$('check').onclick = check;
$('hint').onclick = function () {
    if (locked || ended || Date.now() >= deadline) return;
    const answer = level === 1 ? chosen.map(i => words[i]).join(' ') : level === 3 && selected !== null ? words[selected] : '';
    $('feedback').className = 'hint-message';
    $('feedback').textContent = Hints.get(level, q, answer, hintStep);
    Analytics.useHint();
    hintStep = 1;
};
$('reset').onclick = function () {
    if (!locked) {
        chosen = [];
        selected = null;
        if (level === 1) {
            drawSentence(true);
        } else {
            drawFix();
        }
    }
};
$('finish').onclick = function () {
    if (ended) return;
    const started = Date.now();
    if (window.confirm('Завершить текущий уровень?')) {
        endLevel(false, true);
    } else if (!locked) {
        deadline += Date.now() - started;
        clock();
    }
};
// Обработка событий клавиатуры
document.addEventListener('keydown', function (event) {
    if (level !== 3 || locked || ended) {
        return;
    }
    if (
        /^[1-6]$/.test(event.key) &&
        Number(event.key) <= words.length
    ) {
        selectFix(Number(event.key) - 1);
    }
    if (event.key === 'Enter') {
        event.preventDefault();
        check();
    }
});
// Завершение уровня
function endLevel(timeout, force = false) {
    stopMotion();
    if (ended) {
        return;
    }
    clearInterval(tick);
    clearTimeout(nextQuestionTimer);
    nextQuestionTimer = null;
    locked = true;
    Effects.urgent($('timer'), false);
    if (correct >= 4 && level < 3) Effects.confetti(level);
    if (correct >= 4 && level === 3) sessionStorage.setItem('wordGameCelebrate', '1');
    if (correct >= 4 || force) {
        completed = level;
        if (level < 3) {
            level++;
            startLevel();
            return;
        }
    }
    let reason;
    if (completed === 3) {
        reason = 'Игра пройдена';
    } else if (timeout) {
        reason = 'Время вышло';
    } else {
        reason = 'Уровень завершён';
    }
    save(reason);
}
// Сохранение результатов игры
function save(reason) {
    if (ended) return;
    ended = true;
    clearInterval(tick);
    const result = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        name: name,
        score: score,
        completed: completed,
        totalCorrect: totalCorrect,
        reason: reason,
        date: new Date().toISOString()
    };
    let list = readRating();
    list.push(result);
    localStorage.setItem(
        'wordGameRating',
        JSON.stringify(list)
    );
    localStorage.setItem(
        'wordGameLast',
        JSON.stringify(result)
    );
    localStorage.setItem('wordGameAnalysis', JSON.stringify({id: result.id, ...Analytics.snapshot()}));
    location.href = 'result.html';
}
// Начало игры
if (name) startLevel();
