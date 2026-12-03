// 离线镜像的存档导入/导出。线上版已移除该功能，这里重新加回。
// 只读写 localStorage['gachamon-save-v1']，不联网、不改游戏代码。
//
// 展示位置（都复用原按钮的 DOM 与样式，不额外加悬浮按钮）：
//   - 标题界面：替换 Changelogs 按钮（.ti-cl-btn）
//   - 进入游戏：替换右上保存按钮（#save-btn）
(function () {
  'use strict';
  var KEY = 'gachamon-save-v1';

  function close(mask) { if (mask && mask.parentNode) mask.parentNode.removeChild(mask); }

  function exportSave() {
    var text = null;
    try { text = localStorage.getItem(KEY); } catch (e) {}
    if (!text) { window.alert('当前浏览器没有存档。'); return; }
    var stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'pokecatch-save-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function importSave(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var data;
      try { data = JSON.parse(text); } catch (e) { window.alert('文件不是合法的 JSON 存档。'); return; }
      if (!data || typeof data !== 'object' || !data.trainer || !Array.isArray(data.mons)) {
        window.alert('存档格式不匹配（缺少 trainer / mons）。');
        return;
      }
      if (!window.confirm('导入会覆盖当前浏览器存档，确定继续？')) return;
      try {
        localStorage.setItem(KEY, text);
        localStorage.removeItem('pokecatch-cloud-user');
      } catch (e) { window.alert('写入存档失败：' + e.message); return; }
      location.reload();
    };
    reader.readAsText(file);
  }

  function open() {
    if (document.querySelector('.pcl-mask')) return;
    var mask = document.createElement('div');
    mask.className = 'pcl-mask';
    var box = document.createElement('div');
    box.className = 'pcl-box';
    box.innerHTML = '<h3>存档管理（离线版）</h3>' +
      '<p>存档保存在本机浏览器。导出后可复制到其他设备；导入会覆盖当前存档。</p>' +
      '<div class="row"><button type="button" data-act="export">导出存档</button>' +
      '<label>导入存档<input type="file" accept="application/json,.json" hidden></label></div>' +
      '<button type="button" class="ghost" data-act="close">关闭</button>';
    mask.appendChild(box);
    document.body.appendChild(mask);

    box.querySelector('[data-act="export"]').onclick = exportSave;
    box.querySelector('[data-act="close"]').onclick = function () { close(mask); };
    var input = box.querySelector('input[type="file"]');
    input.onchange = function () { importSave(input.files && input.files[0]); };
    mask.addEventListener('click', function (e) { if (e.target === mask) close(mask); });
  }

  // 游戏会在初始化/渲染时给这两个按钮重新赋 onclick，所以用捕获阶段拦截，
  // 保证点击只会打开存档弹窗，不会触发原来的保存/Changelog 逻辑。
  function bind(btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open();
    }, true);
  }

  function saveIcon() {
    var img = document.querySelector('#save-btn img');
    return img ? img.getAttribute('src') : '';
  }

  function patchTitle() {
    var list = document.querySelectorAll('.ti-cl-btn');
    for (var i = 0; i < list.length; i++) {
      var btn = list[i];
      if (btn.dataset.pclSave) continue;
      btn.dataset.pclSave = '1';
      btn.classList.remove('has-new');
      var icon = saveIcon();
      btn.innerHTML = (icon ? '<img class="pn-ic" src="' + icon + '" alt=""> ' : '') + '存档';
      btn.title = '存档管理';
      bind(btn);
    }
  }

  function patchTop() {
    var list = document.querySelectorAll('#save-btn');
    for (var i = 0; i < list.length; i++) {
      var btn = list[i];
      if (btn.dataset.pclSave) continue;
      btn.dataset.pclSave = '1';
      var label = btn.querySelector('.l');
      if (label) label.textContent = '存档';
      btn.title = '存档管理';
      btn.setAttribute('aria-label', '存档管理');
      bind(btn);
    }
  }

  function scan() { patchTitle(); patchTop(); }
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
