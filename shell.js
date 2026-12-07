/* 悪人同盟：アプリ版の入り口。Apps Script の画面を中に開き、通知の許可・宛先（トークン）・アイコンの数字だけを受け持つ */
(function () {
  var C = window.LQR_CONFIG || {}, fr = document.getElementById('app'), ov = document.getElementById('ov');
  var qs = new URLSearchParams(location.search), openKey = qs.get('open') || '';
  var standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!(window.firebase && C.firebase && C.vapidKey && C.vapidKey !== 'ここに');
  var appWin = null, appOrigin = '', reg = null, msg = null;
  if (!C.gasUrl || /ここにID/.test(C.gasUrl)) { var er = document.getElementById('err'); er.style.display = 'flex'; er.textContent = 'config.js の gasUrl がまだ設定されていません'; return; }
  // 開いているURLの ?open= は、通知から開いたときのお店
  if (openKey) history.replaceState(null, '', location.pathname);
  fr.src = C.gasUrl + (C.gasUrl.indexOf('?') >= 0 ? '&' : '?') + 'shell=' + encodeURIComponent(location.origin);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(function (r) { reg = r; }).catch(function () {});
  try { if (canPush) { firebase.initializeApp(C.firebase); msg = firebase.messaging(); } } catch (e) { canPush = false; }
  var perm = function () { return 'Notification' in window ? Notification.permission : 'denied'; };
  // 中の画面（Apps Script）からのメッセージだけを受ける：場所が googleusercontent.com で、この入り口の中の画面
  var inside = function (w) { try { for (var x = w, k = 0; x && k < 6; k++) { if (x === fr.contentWindow) return true; if (x === x.parent) break; x = x.parent; } } catch (e) {} return false; };
  var send = function (m) { if (appWin && appOrigin) try { appWin.postMessage(m, appOrigin); } catch (e) {} };
  var token = function () {
    var wait = reg ? Promise.resolve(reg) : navigator.serviceWorker.ready;
    return wait.then(function (r) { reg = r; return msg.getToken({ vapidKey: C.vapidKey, serviceWorkerRegistration: r }); });
  };
  window.addEventListener('message', function (e) {
    if (!/^https:\/\/[a-z0-9\-]+\.googleusercontent\.com$/.test(e.origin) || !inside(e.source)) return;
    var m = e.data || {};
    if (m.t === 'lqr-ready') {
      appWin = e.source; appOrigin = e.origin;
      var hello = function (tk) { send({ t: 'lqr-hello', standalone: standalone, push: canPush, perm: perm(), token: tk || '', open: openKey }); openKey = ''; };
      if (canPush && perm() === 'granted') token().then(hello, function () { hello(''); }); else hello('');
      return;
    }
    if (m.t === 'lqr-ask') { if (!canPush) { send({ t: 'lqr-perm', perm: 'denied', err: true }); return; } ov.hidden = false; return; }
    if (m.t === 'lqr-badge') { var n = +m.n || 0; try { if (navigator.setAppBadge) { n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } } catch (x) {} return; }
    if (m.t === 'lqr-unsub') { try { msg && msg.deleteToken(); } catch (x) {} return; }
  });
  // 許可はこのページのボタンで（iPhoneは、押したときにしか許可を聞けない）
  document.getElementById('ovN').onclick = function () { ov.hidden = true; send({ t: 'lqr-perm', perm: perm() }); };
  document.getElementById('ovY').onclick = function () {
    ov.hidden = true;
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { send({ t: 'lqr-perm', perm: p }); return; }
      return token().then(function (tk) { send({ t: 'lqr-token', token: tk }); }, function () { send({ t: 'lqr-perm', perm: perm(), err: true }); });
    }).catch(function () { send({ t: 'lqr-perm', perm: perm(), err: true }); });
  };
  // アプリを開いたまま通知を押したとき
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { var m = e.data || {}; if (m.t === 'open') send({ t: 'lqr-open', key: m.key || '' }); });
})();
