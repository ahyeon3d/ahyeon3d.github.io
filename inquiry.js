/* 문의 양식 — 작성한 내용을 붙여넣기 좋은 글로 만들어 복사합니다. */
(function () {
  var form = document.getElementById('inquiry-form');
  if (!form) return;

  var FIELDS = [
    { id: 'inq-name',     label: '활동명(닉네임)' },
    { id: 'inq-stream',   label: '방송 주소' },
    { id: 'inq-deadline', label: '원하는 마감 기한' },
    { id: 'inq-memo', label: '기타 사항'}
  ];

  var copyBtn = document.getElementById('inq-copy');
  var statusEl = document.getElementById('inq-status');
  var fallback = document.getElementById('inq-fallback');
  var timer;

  var agree = document.getElementById('inq-agree');
  var agreeText = document.getElementById('inq-agree-text');
  var HINT = '위 확인 문구 체크 후에 복사할 수 있습니다.';

  function refresh() {
    copyBtn.disabled = !agree.checked;
    if (!copyBtn.classList.contains('is-done')) setStatus(agree.checked ? '' : HINT);
  }
  agree.addEventListener('change', refresh);

  form.addEventListener('submit', function (e) { e.preventDefault(); });

  function buildText() {
    var body = FIELDS.map(function (f) {
      return f.label + ': ' + document.getElementById(f.id).value.trim();
    }).join('\n');
    return body + '\n\n☑ ' + agreeText.textContent.trim();
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      ok ? resolve() : reject();
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  function setStatus(msg) { statusEl.textContent = msg; }

  copyBtn.addEventListener('click', function () {
    if (!agree.checked) return;
    var text = buildText();
    clearTimeout(timer);

    copyText(text).then(function () {
      fallback.hidden = true;
      copyBtn.textContent = '복사 완료 ✓';
      copyBtn.classList.add('is-done');
      setStatus('문의 메시지에 붙여넣어 주세요.');
      timer = setTimeout(function () {
        copyBtn.textContent = '복사하기';
        copyBtn.classList.remove('is-done');
        refresh();
      }, 2500);
    }).catch(function () {
      // 자동 복사가 막힌 환경: 내용을 보여주고 직접 복사하게 안내
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      setStatus('자동 복사가 막혀 있어요. 아래 내용을 직접 복사(Ctrl+C)해 주세요.');
    });
  });
  refresh();
})();