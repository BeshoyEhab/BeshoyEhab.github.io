// Opens the "How it works" panels. A click beside the panel closes it, and so does Escape.
document.addEventListener('click', (e) => {
  const button = e.target.closest?.('[data-how]');
  if (button) document.getElementById(`how-${button.dataset.how}`).showModal();
  else if (e.target.matches?.('dialog.how')) e.target.close();
  if (button?.dataset.how === 'quick') run();
});

// The clock on the 30 second card. Nothing closes when it ends, it only keeps its word.
const quick = document.getElementById('how-quick');
const late = quick.querySelector('.late');
let timer = 0;
function run() {
  clearTimeout(timer);
  late.textContent = '';
  timer = setTimeout(() => { late.textContent = "That was 30 seconds. Stay as long as you like."; }, 30000);
}
quick.addEventListener('close', () => clearTimeout(timer));
