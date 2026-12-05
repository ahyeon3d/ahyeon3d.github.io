/* 포트폴리오 렌더러 — 보통은 이 파일을 수정할 필요가 없습니다.
   작품 추가/삭제는 portfolio.json 에서만 하세요. */
(function () {
  var CONFIG = {
    dataUrl: 'portfolio.json',
    pageSize: 6            // 처음에 보여줄 개수 / "더 보기"를 누를 때마다 늘어나는 개수
  };

  var grid = document.getElementById('portfolio');
  var moreBtn = document.getElementById('portfolio-more');
  if (!grid) return;

  var nodes = [];
  var shown = 0;

  fetch(CONFIG.dataUrl + '?t=' + Date.now())
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(init)
    .catch(function () { showMessage('포트폴리오를 불러오지 못했습니다.'); });

  function init(items) {
    if (!Array.isArray(items) || items.length === 0) {
      showMessage('곧 업데이트됩니다.');
      return;
    }

    // date(YYYY-MM-DD)가 있으면 최신순으로 자동 정렬, 없으면 적은 순서 그대로
    items = items.slice().sort(function (a, b) {
      if (a.date && b.date) return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      return 0;
    });

    items.forEach(function (item) {
      if (!item || !item.image) return;
      var node = createItem(item);
      node.hidden = true;
      grid.appendChild(node);
      nodes.push(node);
    });

    showMore();
    if (moreBtn) moreBtn.addEventListener('click', showMore);
  }

  function showMore() {
    var next = Math.min(shown + CONFIG.pageSize, nodes.length);
    for (var i = shown; i < next; i++) nodes[i].hidden = false;
    shown = next;

    if (!moreBtn) return;
    var left = nodes.length - shown;
    moreBtn.hidden = left <= 0;
    moreBtn.textContent = '더 보기 (' + left + ')';
  }

  function createItem(item) {
    var a = document.createElement('a');
    a.className = 'pf-item';
    a.href = item.link || item.image;     // link가 있으면 그 주소, 없으면 원본 이미지
    a.target = '_blank';
    a.rel = 'noopener';

    var thumb = document.createElement('div');
    thumb.className = 'pf-thumb';

    var img = document.createElement('img');
    img.src = item.thumb || item.image;   // thumb가 있으면 작은 이미지를 사용
    img.alt = item.title || '포트폴리오 작업물';
    img.loading = 'lazy';
    img.onerror = function () {
      thumb.className = 'pf-thumb pf-broken';
      thumb.textContent = '이미지 없음';
    };
    thumb.appendChild(img);
    a.appendChild(thumb);

    if (item.title || item.date) {
      var meta = document.createElement('div');
      meta.className = 'pf-meta';
      if (item.title) {
        var t = document.createElement('span');
        t.className = 'pf-title';
        t.textContent = item.title;
        meta.appendChild(t);
      }
      if (item.date) {
        var d = document.createElement('span');
        d.className = 'pf-date';
        d.textContent = item.date;
        meta.appendChild(d);
      }
      a.appendChild(meta);
    }
    return a;
  }

  function showMessage(text) {
    var p = document.createElement('p');
    p.className = 'text-caption text-center';
    p.style.marginTop = '16px';
    p.textContent = text;
    grid.parentNode.insertBefore(p, grid.nextSibling);
  }
})();
