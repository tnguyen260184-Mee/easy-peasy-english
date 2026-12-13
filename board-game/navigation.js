(function () {
  'use strict';
  const query = new URLSearchParams(location.search);
  const originalUnit = Number(query.get('unit'));
  const originalWord = Number(query.get('word'));
  const select = document.getElementById('unit-select');
  function updateReturnLinks() {
    const unit = Number(select.value);
    const word = unit === originalUnit && Number.isInteger(originalWord) && originalWord >= 0 ? originalWord : 0;
    document.querySelectorAll('a[href^="../index.html"]').forEach(link => {
      link.href = `../index.html?unit=${unit}&word=${word}`;
    });
  }
  select.addEventListener('change', updateReturnLinks);
  updateReturnLinks();
})();
