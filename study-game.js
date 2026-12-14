(function () {
  'use strict';
  const select = document.getElementById('unitSelect');
  const link = document.getElementById('boardGameLink');
  const launch = document.getElementById('gameLaunch');
  if (launch) launch.hidden = true;
  if (!select || !link) return;

  function updateLink() {
    const unit = currentUnit();
    if (!unit) return;
    link.href = `board-game/index.html?unit=${unit.unit}&word=${wordIndex}`;
    const suffix = link.querySelector('.tab-unit-suffix');
    if (suffix) {
      suffix.textContent = ` · Unit ${unit.unit}`;
    } else {
      link.textContent = `🎲 Board game · Unit ${unit.unit}`;
    }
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
