// Анализ результатов текущей попытки
const Analytics = (() => {
    const entries = [];
    let hints = 0;

    function record(level, index, task, answer, ok) {
        const question = level === 1
            ? 'Собери предложение: ' + task[0].split(' ').sort().join(' / ')
            : level === 2
                ? 'Найди слово: ' + task[0]
                : (task[0] === 'remove'
                    ? 'Убери лишнее слово: '
                    : 'Заполни пропуск: ') + task[1];

        const expected = level === 1
            ? task[0]
            : level === 2
                ? task[1]
                : task[0] === 'remove'
                    ? task[1].split(' ').filter(w => w !== task[2]).join(' ')
                    : task[1].replace('___', task[2]);

        const explanation = level === 1
            ? 'Прочитай предложение. Подумай, какие слова нужно поставить рядом.'
            : level === 2
                ? Hints.get(2, task, '', 0)
                : task[0] === 'remove'
                    ? 'Прочитай предложение без слова «' + task[2] + '». Теперь всё понятно.'
                    : 'Попробуй прочитать предложение со словом «' + task[2] + '». Оно подходит по смыслу.';

        entries.push({
            level,
            index,
            question,
            answer,
            ok,
            expected,
            explanation
        });
    }

    function snapshot() {
        return {
            entries: entries.slice(),
            hints
        };
    }

    function show(data, target) {
        target.replaceChildren();

        function add(tag, value, parent = target) {
            const el = document.createElement(tag);
            el.textContent = value;
            parent.append(el);
            return el;
        }

        const rows = data.entries;
        const errors = rows.filter(r => !r.ok);
        const correct = rows.length - errors.length;

        add('p', `Верно: ${correct}. Ошибок: ${errors.length}. Подсказок: ${data.hints}.`);

        if (!errors.length) {
            add('p', rows.length
                ? 'Молодец! Ты не допустил ни одной ошибки.'
                : 'Ты ещё не ответил ни на одно задание.');
        }

        const recommendations = [
            'Потренируйся составлять предложения. Ставь рядом слова, которые подходят друг к другу.',
            'Повтори, на какие вопросы отвечают разные части речи.',
            'Читай предложения внимательно. Проверяй, подходят ли слова друг к другу.'
        ];

        for (let level = 1; level <= 3; level++) {
            const group = errors.filter(r => r.level === level);

            if (!group.length) continue;

            add('h3', `Уровень ${level} — ошибок: ${group.length}`);

            for (const row of group) {
                const card = add('article', '');

                add('strong', `Задание ${row.index + 1}. ${row.question}`, card);

                add('p', 'Твой ответ: ' + row.answer, card);

                add('p', (level === 1
                    ? 'Один из правильных вариантов: '
                    : 'Правильно: ') + row.expected, card);
            }

            add('p', 'Рекомендация: ' + recommendations[level - 1]);
        }
    }

    return {
        record,
        snapshot,
        show,
        useHint: () => hints++
    };
})();