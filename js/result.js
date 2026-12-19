// Результаты игры
const last = readSaved('wordGameLast', null);
$('last').textContent = last && typeof last.name === 'string' ? `${last.name}: ${last.score} баллов. Пройдено уровней: ${last.completed}/3. Правильных ответов: ${last.totalCorrect}/15. ${last.reason}.` : 'Здесь сохраняются результаты завершённых игр.';
// Рейтинг
const rows = readRating().sort((a,b) => b.score-a.score || b.completed-a.completed);
rows.forEach((r,i) => {
    const tr = document.createElement('tr');
    const current = last && (last.id ? r.id === last.id : r.name === last.name && r.date === last.date && r.score === last.score);
    if (current) tr.classList.add('current-result');
    [i+1, r.name, r.score, r.completed+'/3'].forEach((value) => {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
    });
    $('rating').append(tr);
});

if (last && typeof last.name === 'string') {
    Effects.count($('last'), last.score, value => `${last.name}: ${value} баллов. Пройдено уровней: ${last.completed}/3. Правильных ответов: ${last.totalCorrect}/15. ${last.reason}.`);
}
if (sessionStorage.getItem('wordGameCelebrate') === '1') {
    sessionStorage.removeItem('wordGameCelebrate');
    Effects.confetti(3);
}

// Анализ последней игры
const analysis = readSaved('wordGameAnalysis', null);
if (last && analysis && analysis.id === last.id && Array.isArray(analysis.entries)) {
    const toggle = $('analysis-toggle');
    const panel = $('analysis');
    toggle.hidden = false;
    Analytics.show(analysis, panel);
    toggle.onclick = () => {
        panel.hidden = !panel.hidden;
        toggle.setAttribute('aria-expanded', String(!panel.hidden));
        toggle.textContent = panel.hidden ? 'Анализ ошибок' : 'Скрыть анализ ошибок';
    };
}
