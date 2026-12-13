(function () {
  'use strict';
  const select = document.getElementById('unitSelect');
  const launch = document.getElementById('gameLaunch');
  const label = document.createElement('span');
  label.className = 'game-launch-label'; label.textContent = '🎲 Ôn bài bằng trò chơi';
  const link = document.createElement('a');
  link.className = 'game-launch-link'; link.id = 'boardGameLink';
  launch.append(label, link); launch.hidden = false;
  document.querySelector('.toolbar').append(launch);
  function updateLink() {
    const unit = currentUnit();
    link.href = `board-game/index.html?unit=${unit.unit}&word=${wordIndex}`;
    link.textContent = `🎲 Board game · Unit ${unit.unit}`;
  }
  const query = new URLSearchParams(location.search);
  const requested = Number(query.get('unit'));
  const index = units.findIndex(unit => unit.unit === requested);
  if (index >= 0) {
    unitIndex = index; select.value = index;
    const word = Number(query.get('word'));
    wordIndex = Number.isInteger(word) && word >= 0 && word < currentUnit().words.length ? word : 0;
    render();
  }
  select.addEventListener('change', updateLink);
  link.addEventListener('click', () => {
    updateLink();
    // End speech and recording before navigating to the game.
    window.stopVocabAudio?.();
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
    if (isRecording) stopRecording();
  });
  updateLink();
  const reviewLink = document.getElementById('reviewTabLink');
  function leaveForReview() {
    try { sessionStorage.setItem('easy-peasy-study-context', JSON.stringify({ unit: currentUnit().unit, word: wordIndex })); } catch {}
    window.stopVocabAudio?.();
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
    if (isRecording) stopRecording();
  }
  reviewLink?.addEventListener('click', leaveForReview);
  document.getElementById('reviewReturnLink')?.addEventListener('click', leaveForReview);
  if (query.get('from') === 'review') document.getElementById('reviewReturn').hidden = false;
})();
