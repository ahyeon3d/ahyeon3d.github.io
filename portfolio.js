/* 포트폴리오 렌더러 — 보통은 이 파일을 수정할 필요가 없습니다.
   작품 추가/삭제는 portfolio.json 에서만 하세요. */
(function () {
  var CONFIG = {
    dataUrl: 'portfolio.json',
    pageSize: 6,          // 처음에 보여줄 개수 / "더 보기"를 누를 때마다 늘어나는 개수
    newestFirst: true,    // true: JSON의 맨 아래(마지막) 항목이 화면 맨 위에 표시됩니다
    // inclusiveDays: true   // true: 시작일과 종료일을 모두 포함해 계산 (9/1~9/3 → 3일)
  };

  // var DAY = 86400000;
  var grid = document.getElementById('portfolio');
  var moreBtn = document.getElementById('portfolio-more');
  if (!grid) return;

  var items = [];
  var nodes = [];
  var shown = 0;
  var openIndex = -1;
  var panel = null;

  fetch(CONFIG.dataUrl + '?t=' + Date.now())
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(init)
    .catch(function () { showMessage('포트폴리오를 불러오지 못했습니다.'); });

  function init(data) {
    items = Array.isArray(data) ? data.filter(function (i) { return i && i.image; }) : [];
    if (items.length === 0) { showMessage('곧 업데이트됩니다.'); return; }

    // JSON 끝에 추가하면 화면에서는 맨 위에 오도록 뒤집어서 표시
    if (CONFIG.newestFirst) items.reverse();

    items.forEach(function (item, i) {
      var node = createItem(item, i);
      node.hidden = true;
      grid.appendChild(node);
      nodes.push(node);
    });

    showMore();
    if (moreBtn) moreBtn.addEventListener('click', showMore);
    window.addEventListener('resize', placePanel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openIndex >= 0) {
        var btn = nodes[openIndex];
        closePanel();
        btn.focus();
      }
    });
  }

  /* ---------- 더 보기 ---------- */
  function showMore() {
    var next = Math.min(shown + CONFIG.pageSize, nodes.length);
    for (var i = shown; i < next; i++) nodes[i].hidden = false;
    shown = next;

    if (moreBtn) {
      var left = nodes.length - shown;
      moreBtn.hidden = left <= 0;
      moreBtn.textContent = '더 보기 (' + left + ')';
    }
    placePanel();
  }

  /* ---------- 썸네일 ---------- */
  function createItem(item, index) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pf-item';
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      if (openIndex === index) closePanel(); else openPanel(index);
    });

    var thumb = document.createElement('div');
    thumb.className = 'pf-thumb';
    var img = document.createElement('img');
    img.src = item.thumb || item.image;
    img.alt = item.title || '포트폴리오 작업물';
    img.loading = 'lazy';
    img.onerror = function () {
      thumb.classList.add('pf-broken');
      thumb.textContent = '이미지 없음';
    };
    thumb.appendChild(img);
    btn.appendChild(thumb);

    if (item.title) {
      var meta = document.createElement('div');
      meta.className = 'pf-meta';
      meta.appendChild(span('pf-title', item.title));
      btn.appendChild(meta);
    }
    return btn;
  }

  /* ---------- 펼치기 / 접기 ---------- */
  function openPanel(index) {
    closePanel();
    openIndex = index;
    nodes[index].setAttribute('aria-expanded', 'true');
    panel = buildPanel(items[index]);
    placePanel();
  }

  function closePanel() {
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel); // 영상도 함께 정지
    if (openIndex >= 0 && nodes[openIndex]) nodes[openIndex].setAttribute('aria-expanded', 'false');
    panel = null;
    openIndex = -1;
  }

  // 클릭한 썸네일이 속한 줄의 바로 아래에 전체 폭으로 끼워 넣기
  function placePanel() {
    if (!panel || openIndex < 0) return;
    var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 1;
    var rowEnd = Math.min((Math.floor(openIndex / cols) + 1) * cols - 1, shown - 1);
    var ref = nodes[rowEnd].nextSibling;
    if (ref !== panel) grid.insertBefore(panel, ref);
  }

  function buildPanel(item) {
    var el = document.createElement('div');
    el.className = 'pf-panel';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', (item.title || '작업물') + ' 상세');

    // 헤더: 제목 + 기간 + 접기
    var head = document.createElement('div');
    head.className = 'pf-panel-head';
    var info = document.createElement('div');
    if (item.title) info.appendChild(span('pf-panel-title', item.title));
    // var period = getPeriod(item);
    // if (period.text) info.appendChild(span('pf-panel-period', '작업기간 ' + period.text));
    head.appendChild(info);
    el.appendChild(head);
    var specs = buildSpecs(item);
    if (specs) el.appendChild(specs);

    // 유튜브
    toList(item.youtube).forEach(function (v) {
      var id = youtubeId(v);
      if (!id) return;
      var wrap = document.createElement('div');
      wrap.className = 'pf-video';
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0';
      f.title = (item.title || '작업물') + ' 영상';
      f.loading = 'lazy';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true;
      wrap.appendChild(f);
      el.appendChild(wrap);
    });

    // 추가 이미지 (클릭하면 원본을 새 탭으로)
    var pics = toList(item.images);
    if (pics.length) {
      var row = document.createElement('div');
      row.className = 'pf-images';
      pics.forEach(function (src) {
        var a = document.createElement('a');
        a.href = src; a.target = '_blank'; a.rel = 'noopener';
        var im = document.createElement('img');
        im.src = src; im.alt = (item.title || '작업물') + ' 추가 이미지'; im.loading = 'lazy';
        im.onerror = function () { a.hidden = true; };
        a.appendChild(im);
        row.appendChild(a);
      });
      el.appendChild(row);
    }

    // 하단 접기
    var foot = document.createElement('div');
    foot.className = 'pf-panel-foot';
    foot.appendChild(closeButton('접기 ▲'));
    el.appendChild(foot);
    return el;
  }

  function closeButton(label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-close';
    b.textContent = label;
    b.addEventListener('click', function () {
      var btn = nodes[openIndex];
      closePanel();
      if (btn) btn.focus();
    });
    return b;
  }

    /* ---------- 사양 (폴리곤 / 기술스택) ---------- */
  function buildSpecs(item) {
    var poly = formatPolygon(item.polygon);
    var tech = String(item.tech || '').trim();
    if (!poly && !tech) return null;

    var box = document.createElement('div');
    box.className = 'pf-specs';
    if (poly) box.appendChild(specRow('폴리곤', poly));
    if (tech) box.appendChild(specRow('기술스택', tech));
    return box;
  }

  function specRow(label, value) {
    var row = document.createElement('div');
    row.className = 'pf-spec';
    row.appendChild(span('pf-spec-label', label));
    row.appendChild(span('pf-spec-value', value));
    return row;
  }

  // 45000 → △45,000 (숫자가 아닌 글자를 적으면 그대로 △ 뒤에 붙임)
  function formatPolygon(v) {
    if (v === undefined || v === null || v === '') return '';
    var n = Number(String(v).replace(/[,\s]/g, ''));
    return '△' + (isNaN(n) ? String(v) : n.toLocaleString('en-US'));
  }

  /* ---------- 작업 기간 ---------- */
  // function parseDate(s) {
  //   var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
  //   return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  // }

  // function getPeriod(item) {
  //   var s = parseDate(item.start), e = parseDate(item.end);
  //   var out = { text: '', days: 0 };
  //   if (isNaN(s)) return out;
  //   if (isNaN(e)) { out.text = item.start + ' ~ 진행 중'; return out; }
  //       out.text = item.start + ' ~ ' + item.end;
  //   if (e >= s) {
  //     out.days = Math.round((e - s) / DAY) + (CONFIG.inclusiveDays ? 1 : 0);
  //     out.text += ' (' + out.days + '일)';
  //   }
  //   return out;
  // }

  /* ---------- 유틸 ---------- */
  function toList(v) {
    if (!v) return [];
    return Array.isArray(v) ? v : [v];
  }

  function youtubeId(v) {
    v = String(v || '').trim();
    if (/^[\w-]{11}$/.test(v)) return v;
    var m = /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/.exec(v);
    return m ? m[1] : '';
  }

  function span(cls, text) {
    var s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function showMessage(text) {
    var p = document.createElement('p');
    p.className = 'text-caption text-center';
    p.style.marginTop = '16px';
    p.textContent = text;
    grid.parentNode.insertBefore(p, grid.nextSibling);
  }
})();
