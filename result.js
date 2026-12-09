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
