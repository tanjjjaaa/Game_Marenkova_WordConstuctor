// Чтение сохранённых данных
function readSaved(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch (error) { return fallback; }
}
function readRating() {
    const rows = readSaved('wordGameRating', []);
    return Array.isArray(rows) ? rows.filter(row => row && typeof row.name === 'string' && Number.isFinite(row.score) && Number.isInteger(row.completed)) : [];
}
const $ = id => document.getElementById(id);
