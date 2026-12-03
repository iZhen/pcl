// 离线版活动管理面板（标题页「玩法说明」按钮位置）。
// 只读/改 window.__PCL__.cfg（= 游戏 CONFIG）与 localStorage 存档，不联网、不改 bundle。
//
// 每项活动：
//   - 开关：写 CONFIG[key].ON / ENABLED（内存即时生效），并持久化到 localStorage['pcl-events']；
//     下次打开页面时由 applySaved() 在 boot 后重新应用。
//     注意：上游启动末尾会把 CONFIG 深冻结，冻结后写入无效。构建时已用补丁把 CONFIG
//     从冻结名单摘掉（见 patch.mjs「CONFIG 不再深冻结」）；这里再以回读结果判断是否真的写上。
//   - 重置：删除存档里该活动的进度键并保存，reload 后重新参与。
//
// 面板不再挂在设置页：原版设置页每次打开都会 innerHTML 重建侧栏，维护成本高。
// 这里改为替换标题页的「Comment jouer / 玩法说明」按钮（.ti-how-btn），
// 点击直接弹出面板；进入游戏后没有标题页，因此只在登录页可见。
(function () {
  'use strict';
  var LS = 'pcl-events';
  var SAVE_KEY = 'gachamon-save-v1';
  // 活动定义：key(CONFIG 顶层键), field(开关字段), name, save(存档进度键数组), note
  var ACTS = [
    { key: 'EVENT',    field: 'ENABLED', name: '传奇事件',       save: ['events'],          note: '随机出现的三鸟/三兽/超梦等限时捕获事件' },
    { key: 'FETE',     field: 'ON',      name: '万人大庆典',      save: ['fete'],           note: '集齐地区图鉴领取闪光宝可梦' },
    { key: 'FETE15',   field: 'ON',      name: '15000 庆典',      save: ['fete15'],         note: '连续签到式领取闪光御三家' },
    { key: 'ADVENT',   field: 'ON',      name: '圣诞日历',        save: ['advent'],         note: '12 月每天开一份礼物' },
    { key: 'ELITE',    field: 'ON',      name: '精英联盟',        save: [],                 note: '五层精英挑战' },
    { key: 'WORLDBOSS',field: 'ON',      name: '世界 Boss',       save: ['wb'],             note: '神奥解锁的全服共创 Boss（本地模拟）' },
    { key: 'RAID',     field: 'ON',      name: '团体战',          save: ['raids'],          note: '本地团体战/Boss 战' },
    { key: 'TOWER',    field: 'ON',      name: '战斗塔',          save: ['tower'],          note: '无上限连续的道馆式挑战' },
    { key: 'CANDY_RUN',field: 'ON',      name: '糖果工坊',        save: ['candy'],          note: '宝可方块 / 糖果闯关' },
    { key: 'BLOC_BOSS',field: 'ON',      name: '宝可方块 Boss',   save: ['bloc'],           note: '味道主题 Boss 战' }
  ];
  // 说明：只有 EVENT/FETE/FETE15/ADVENT/ELITE 的 CONFIG 顶层带布尔开关；WORLDBOSS/RAID/
  // TOWER/CANDY_RUN/BLOC_BOSS 上游用时间窗或解锁条件控制，没有可写的 ON 字段，面板里
  // 不显示开关（显示 —），只保留重置。

  function cfg() { return window.__PCL__ && window.__PCL__.cfg; }
  function saveObj() { return window.__PCL__ && window.__PCL__.game && window.__PCL__.game.S; }

  // 写 CONFIG 的活动开关。上游启动末尾会深冻结 CONFIG（build 里已把 CONFIG 从冻结名单
  // 摘掉，正常情况下可写）；这里仍然以「写入后回读」为准，写不进去就返回 false，
  // 由调用方提示，而不是让按钮看着变了、实际没生效。
  function setField(a, on) {
    var c = cfg();
    if (!c || !c[a.key]) return false;
    try { c[a.key][a.field] = on; } catch (e) { return false; }
    return (!!c[a.key][a.field]) === on;
  }

  function readPrefs() {
    try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; }
  }
  function writePrefs(p) {
    try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) {}
  }
  // 启动后应用已保存的开关（只写内存 CONFIG，不动存档）
  function applySaved() {
    var c = cfg(); if (!c) return false;
    var prefs = readPrefs(), changed = false;
    ACTS.forEach(function (a) {
      if (!c[a.key]) return;
      if (Object.prototype.hasOwnProperty.call(prefs, a.key)) {
        changed = setField(a, !!prefs[a.key]) || changed;
      }
    });
    return changed;
  }
  var timer = setInterval(function () {
    if (!cfg()) return;
    applySaved();
    clearInterval(timer);
  }, 100);
  setTimeout(function () { clearInterval(timer); }, 15000);

  function status(a) {
    var c = cfg();
    var v = c && c[a.key] ? c[a.key][a.field] : undefined;
    if (typeof v !== 'boolean') return { on: false, native: false, label: '未开放' };
    return { on: !!v, native: true, label: v ? '已开启' : '已关闭' };
  }

  function html() {
    var rows = ACTS.map(function (a, i) {
      var s = status(a);
      return '<div class="pcl-ev-row" data-pcl-ev="' + i + '">' +
        '<div class="pcl-ev-main"><b>' + a.name + '</b>' +
        '<small>' + a.note + (s.native ? '' : '（上游无独立开关，建议用重置管理进度）') + '</small></div>' +
        (s.native ? '<button type="button" class="pcl-ev-sw' + (s.on ? ' on' : '') + '" data-act-pclev="toggle" aria-pressed="' + s.on + '" title="' + (s.on ? '点击关闭' : '点击开启') + '">' + s.label + '</button>' : '<span class="pcl-ev-na">—</span>') +
        '<button type="button" class="pcl-ev-rs" data-act-pclev="reset">重置</button>' +
        '</div>';
    }).join('');
    return '<h3>活动管理</h3>' +
      '<p class="pcl-ev-tip">开关即时写入游戏配置并保存在本浏览器；页签/入口的显隐需刷新页面才会更新。重置会清除该活动的领取与挑战记录（需刷新）。</p>' +
      rows +
      '<button type="button" class="ghost" data-act-pclev="close">关闭</button>';
  }

  function syncRow(row, a) {
    var btn = row.querySelector('[data-act-pclev="toggle"]');
    if (!btn) return;
    var s = status(a);
    btn.classList.toggle('on', s.on);
    btn.textContent = s.label;
    btn.title = s.on ? '点击关闭' : '点击开启';
    btn.setAttribute('aria-pressed', String(s.on));
  }

  function onToggle(row) {
    var i = +row.getAttribute('data-pcl-ev'), a = ACTS[i], c = cfg();
    if (!a || !c || !c[a.key]) return;
    var next = !(!!c[a.key][a.field]);
    if (!setField(a, next)) {
      window.alert('该活动的开关写不进去（配置被上游锁定），暂时无法在页面内切换。');
      syncRow(row, a);
      return;
    }
    var prefs = readPrefs(); prefs[a.key] = next; writePrefs(prefs);
    syncRow(row, a);
  }

  // 标题页可能还没加载存档（game.S 为空），此时直接改持久化 JSON 里的进度键。
  function clearProgress(a) {
    var done = false;
    var S = saveObj();
    if (S) {
      a.save.forEach(function (k) { try { delete S[k]; } catch (e) {} });
      try { window.__PCL__.game.save(); done = true; } catch (e) {}
    }
    if (!done) {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          var data = JSON.parse(raw);
          a.save.forEach(function (k) { try { delete data[k]; } catch (e) {} });
          localStorage.setItem(SAVE_KEY, JSON.stringify(data));
          done = true;
        }
      } catch (e) {}
    }
    return done;
  }

  function onReset(row) {
    var i = +row.getAttribute('data-pcl-ev'), a = ACTS[i];
    if (!a || !a.save.length) { window.alert('该活动没有独立的进度记录。'); return; }
    if (!window.confirm('重置「' + a.name + '」的进度？该活动的领取/挑战记录会清空，不可撤销。')) return;
    if (!clearProgress(a)) { window.alert('存档尚未就绪，请稍后再试。'); return; }
    window.alert('已重置，即将刷新页面。');
    location.reload();
  }

  function close(mask) { if (mask && mask.parentNode) mask.parentNode.removeChild(mask); }

  function openPanel() {
    if (document.querySelector('.pcl-ev-mask')) return;
    var mask = document.createElement('div');
    mask.className = 'pcl-mask pcl-ev-mask';
    var box = document.createElement('div');
    box.className = 'pcl-box pcl-ev-box';
    box.innerHTML = html();
    mask.appendChild(box);
    document.body.appendChild(mask);

    box.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act-pclev]') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var act = b.getAttribute('data-act-pclev');
      if (act === 'close') { close(mask); return; }
      var row = b.closest('[data-pcl-ev]'); if (!row) return;
      if (act === 'toggle') onToggle(row);
      else onReset(row);
    }, true);
    mask.addEventListener('click', function (e) { if (e.target === mask) close(mask); });
  }

  // 标题页每次渲染都会新建 .ti-how-btn，用 dataset 标记避免重复绑定。
  // 游戏给该按钮挂了 onclick（打开玩法说明），用捕获阶段 + stopImmediatePropagation
  // 拦下，保证只弹活动管理。
  function patchHow() {
    var list = document.querySelectorAll('.ti-how-btn');
    for (var i = 0; i < list.length; i++) {
      var btn = list[i];
      if (btn.dataset.pclEvBtn) continue;
      btn.dataset.pclEvBtn = '1';
      btn.textContent = '活动管理';
      btn.title = '活动管理';
      btn.onclick = null;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openPanel();
      }, true);
    }
  }

  var CSS = '.pcl-box.pcl-ev-box{width:min(480px,100%);max-height:min(85vh,760px);overflow:auto}' +
    '.pcl-ev-tip{font-size:12px;opacity:.75;margin:0;line-height:1.5}' +
    '.pcl-ev-row{display:flex;align-items:center;gap:8px;padding:10px 0;border-top:1px solid rgba(128,128,128,.25)}' +
    '.pcl-ev-main{flex:1;min-width:0}.pcl-ev-main b{display:block;font-size:13px}' +
    '.pcl-ev-main small{display:block;font-size:11px;opacity:.6;margin-top:3px;line-height:1.4}' +
    '.pcl-box .pcl-ev-sw,.pcl-box .pcl-ev-rs{flex:none;padding:7px 12px;border:0;border-radius:8px;font:600 12px system-ui,sans-serif;cursor:pointer;text-align:center}' +
    '.pcl-box .pcl-ev-sw{background:#3a4258;color:#e8ecf4}.pcl-box .pcl-ev-sw.on{background:#ffcb05;color:#12141c}' +
    '.pcl-box .pcl-ev-rs{background:transparent;color:#ff8a8a;border:1px solid rgba(255,138,138,.4)}' +
    '.pcl-ev-na{opacity:.4;font-size:12px;flex:none;width:48px;text-align:center}';
  var style = document.createElement('style'); style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);

  patchHow();
  new MutationObserver(patchHow).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
