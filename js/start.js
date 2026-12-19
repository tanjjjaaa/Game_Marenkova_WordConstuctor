const startForm = document.querySelector('#start');
// Авторизация
startForm.onsubmit = function (event) {
    event.preventDefault();
    const name = document.querySelector('#name').value.trim();
    if (!name) {
        return;
    }
    try {
        localStorage.setItem('wordGamePlayer', name);
        localStorage.removeItem('wordGameLast');
        location.href = 'pages/game.html';
    } catch (error) {
        alert('Разрешите локальное хранилище браузера.');
    }
};
