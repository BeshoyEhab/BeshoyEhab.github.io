// Opens the "How it works" panels. A click beside the panel closes it, and so does Escape.
document.addEventListener('click', (e) => {
  const button = e.target.closest?.('[data-how]');
  if (button) document.getElementById(`how-${button.dataset.how}`).showModal();
  else if (e.target.matches?.('dialog.how')) e.target.close();
});
