const $ = s => document.querySelector(s);
desktop.get().then(({ text, value }) => { $('#text').textContent = text; document.title = text; $('#value').value = value; $('#value').select(); });
$('#form').addEventListener('submit', e => { e.preventDefault(); desktop.answer($('#value').value); });
$('#cancel').addEventListener('click', () => desktop.answer(null));
document.addEventListener('keydown', e => { if (e.key === 'Escape') desktop.answer(null); });
