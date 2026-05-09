/* ==============================
   Router & Navigation
   ============================== */
(function () {
  'use strict';

  // --- DOM refs ---
  const pages = {
    home: document.getElementById('home'),
    'image-compress': document.getElementById('tool-image-compress'),
    'pdf-merge': document.getElementById('tool-pdf-merge'),
    'json-formatter': document.getElementById('tool-json-formatter'),
    'qrcode': document.getElementById('tool-qrcode'),
    'base64': document.getElementById('tool-base64'),
    'url-encode': document.getElementById('tool-url-encode'),
    'text-diff': document.getElementById('tool-text-diff'),
    'color-convert': document.getElementById('tool-color-convert')
  };

  function showPage(name) {
    Object.values(pages).forEach(p => p.classList.add('hidden'));
    if (pages[name]) {
      pages[name].classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function getToolFromHash() {
    var h = window.location.hash.replace('#', '');
    if (h.startsWith('tool-')) return h.replace('tool-', '');
    return 'home';
  }

  function handleRoute() {
    var tool = getToolFromHash();
    showPage(tool === 'home' ? 'home' : tool);
  }

  window.addEventListener('hashchange', handleRoute);

  // Back buttons
  document.querySelectorAll('[data-back]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.location.hash = '#home';
    });
  });

  // --- Search ---
  var searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      var q = this.value.toLowerCase().trim();
      document.querySelectorAll('.tool-card').forEach(function (card) {
        var kw = (card.getAttribute('data-keywords') || '') + ' ' + (card.textContent || '');
        card.style.display = !q || kw.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
      });
    });
  }

  // --- Initial route ---
  if (!window.location.hash || window.location.hash === '#home') {
    showPage('home');
  } else {
    handleRoute();
  }

  // ==============================
  // Image Compressor
  // ==============================
  var imageFileInput = document.getElementById('imageFileInput');
  var imageDropZone = document.getElementById('imageDropZone');
  var compressWorkspace = document.getElementById('compressWorkspace');
  var originalImg = document.getElementById('previewOriginal');
  var compressedImg = document.getElementById('previewCompressed');
  var originalSizeEl = document.getElementById('originalSize');
  var compressedSizeEl = document.getElementById('compressedSize');
  var qualitySlider = document.getElementById('qualitySlider');
  var qualityValue = document.getElementById('qualityValue');
  var maxWidthInput = document.getElementById('maxWidth');
  var outputFormat = document.getElementById('outputFormat');
  var downloadBtn = document.getElementById('downloadCompressed');

  var currentImage = null;

  if (imageDropZone) {
    imageDropZone.addEventListener('click', function () { imageFileInput.click(); });
    imageFileInput.addEventListener('change', function (e) {
      if (e.target.files[0]) loadImage(e.target.files[0]);
    });

    imageDropZone.addEventListener('dragover', function (e) { e.preventDefault(); this.style.borderColor = '#2563EB'; });
    imageDropZone.addEventListener('dragleave', function () { this.style.borderColor = ''; });
    imageDropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      this.style.borderColor = '';
      var file = e.dataTransfer.files[0];
      if (file && file.type.match(/image\/(png|jpeg|webp)/)) loadImage(file);
    });
  }

  function loadImage(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      currentImage = new Image();
      currentImage.onload = function () {
        originalImg.src = e.target.result;
        originalSizeEl.textContent = formatBytes(file.size);
        compressWorkspace.classList.remove('hidden');
        compress();
      };
      currentImage.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function compress() {
    if (!currentImage) return;
    var canvas = document.createElement('canvas');
    var quality = parseInt(qualitySlider.value) / 100;
    var maxW = parseInt(maxWidthInput.value);
    var w = currentImage.width;
    var h = currentImage.height;
    if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(currentImage, 0, 0, w, h);
    var format = outputFormat.value;
    var dataUrl = canvas.toDataURL(format, quality);
    compressedImg.src = dataUrl;
    var base64Len = dataUrl.split(',')[1] ? dataUrl.split(',')[1].length : 0;
    compressedSizeEl.textContent = formatBytes(Math.round(base64Len * 0.75));
  }

  if (qualitySlider) {
    qualitySlider.addEventListener('input', function () {
      qualityValue.textContent = this.value + '%';
      compress();
    });
  }
  if (maxWidthInput) maxWidthInput.addEventListener('input', compress);
  if (outputFormat) outputFormat.addEventListener('change', compress);

  if (downloadBtn) {
    downloadBtn.addEventListener('click', function () {
      if (!compressedImg.src || compressedImg.src === window.location.href) return;
      var a = document.createElement('a');
      a.href = compressedImg.src;
      var ext = outputFormat.value.split('/')[1];
      a.download = 'compressed.' + ext;
      a.click();
    });
  }

  // ==============================
  // PDF Merge
  // ==============================
  var pdfFileInput = document.getElementById('pdfFileInput');
  var pdfDropZone = document.getElementById('pdfDropZone');
  var pdfFileList = document.getElementById('pdfFileList');
  var pdfListEl = document.getElementById('pdfList');
  var pdfClearBtn = document.getElementById('pdfClearAll');
  var pdfMergeBtn = document.getElementById('pdfMergeBtn');
  var pdfLoading = document.getElementById('pdfLoading');
  var pdfFiles = [];

  if (pdfDropZone) {
    pdfDropZone.addEventListener('click', function () { pdfFileInput.click(); });
    pdfFileInput.addEventListener('change', function (e) { addPdfFiles(Array.from(e.target.files)); });
    pdfDropZone.addEventListener('dragover', function (e) { e.preventDefault(); });
    pdfDropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      addPdfFiles(Array.from(e.dataTransfer.files).filter(function (f) { return f.type === 'application/pdf' || f.name.endsWith('.pdf'); }));
    });
  }

  function addPdfFiles(files) {
    files.forEach(function (f) { pdfFiles.push(f); });
    renderPdfList();
  }

  function renderPdfList() {
    if (pdfFiles.length === 0) { pdfFileList.classList.add('hidden'); return; }
    pdfFileList.classList.remove('hidden');
    pdfListEl.innerHTML = '';
    pdfFiles.forEach(function (f, i) {
      var li = document.createElement('li');
      li.draggable = true;
      li.dataset.index = i;
      li.innerHTML = '<span class="file-name">' + escHtml(f.name) + '</span><span class="file-size">' + formatBytes(f.size) + '</span><button class="file-remove" data-idx="' + i + '">&times;</button>';
      pdfListEl.appendChild(li);
    });

    // Remove buttons
    pdfListEl.querySelectorAll('.file-remove').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        pdfFiles.splice(parseInt(this.dataset.idx), 1);
        renderPdfList();
      });
    });

    // Drag & drop reorder
    var dragIdx = -1;
    pdfListEl.querySelectorAll('li').forEach(function (li) {
      li.addEventListener('dragstart', function (e) {
        dragIdx = parseInt(this.dataset.index);
        this.style.opacity = '0.5';
      });
      li.addEventListener('dragover', function (e) { e.preventDefault(); });
      li.addEventListener('drop', function (e) {
        e.preventDefault();
        var toIdx = parseInt(this.dataset.index);
        var item = pdfFiles.splice(dragIdx, 1)[0];
        pdfFiles.splice(toIdx, 0, item);
        renderPdfList();
      });
      li.addEventListener('dragend', function () { this.style.opacity = ''; });
    });
  }

  if (pdfClearBtn) {
    pdfClearBtn.addEventListener('click', function () { pdfFiles = []; renderPdfList(); });
  }

  if (pdfMergeBtn) {
    pdfMergeBtn.addEventListener('click', function () {
      if (pdfFiles.length < 2) { alert('请至少选择 2 个 PDF 文件'); return; }
      mergePdfs();
    });
  }

  function mergePdfs() {
    pdfLoading.classList.remove('hidden');
    pdfMergeBtn.disabled = true;

    // Load pdf-lib dynamically
    loadScript('https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js', function () {
      var readers = pdfFiles.map(function (f) {
        return new Promise(function (resolve) {
          var reader = new FileReader();
          reader.onload = function (e) { resolve(new Uint8Array(e.target.result)); };
          reader.readAsArrayBuffer(f);
        });
      });

      Promise.all(readers).then(function (arrays) {
        return PDFLib.PDFDocument.create().then(function (mergedDoc) {
          var copies = arrays.map(function (arr) {
            return PDFLib.PDFDocument.load(arr, { ignoreEncryption: true }).then(function (doc) {
              return mergedDoc.copyPages(doc, doc.getPageIndices());
            });
          });
          return Promise.all(copies).then(function (pageArrays) {
            pageArrays.forEach(function (pages) {
              pages.forEach(function (page) { mergedDoc.addPage(page); });
            });
            return mergedDoc.save();
          });
        });
      }).then(function (pdfBytes) {
        var blob = new Blob([pdfBytes], { type: 'application/pdf' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'merged.pdf';
        a.click();
        URL.revokeObjectURL(url);
        pdfLoading.classList.add('hidden');
        pdfMergeBtn.disabled = false;
      }).catch(function (err) {
        alert('PDF 合并失败: ' + err.message);
        pdfLoading.classList.add('hidden');
        pdfMergeBtn.disabled = false;
      });
    });
  }

  // ==============================
  // JSON Formatter
  // ==============================
  var jsonInput = document.getElementById('jsonInput');
  var jsonOutput = document.getElementById('jsonOutput');
  var jsonError = document.getElementById('jsonError');
  var jsonIndent = document.getElementById('jsonIndent');

  function getIndent() {
    var v = parseInt(jsonIndent.value);
    return v === 0 ? '\t' : v;
  }

  function jsonSyntaxHighlight(json) {
    return json.replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^"\\])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, function (match) {
      var cls = 'json-key';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) cls = 'json-key';
        else cls = 'json-string';
      } else if (/true|false/.test(match)) {
        cls = 'json-bool';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      } else if (/^-?\d/.test(match)) {
        cls = 'json-number';
      }
      return '<span class="' + cls + '">' + escHtml(match) + '</span>';
    });
  }

  function formatJSON() {
    jsonError.classList.add('hidden');
    try {
      var obj = JSON.parse(jsonInput.value);
      var indent = getIndent();
      var formatted = JSON.stringify(obj, null, indent === '\t' ? '\t' : parseInt(jsonIndent.value));
      jsonOutput.innerHTML = jsonSyntaxHighlight(formatted);
    } catch (e) {
      jsonError.textContent = 'JSON 解析错误: ' + e.message;
      jsonError.classList.remove('hidden');
    }
  }

  document.getElementById('jsonFormat').addEventListener('click', formatJSON);
  document.getElementById('jsonMinify').addEventListener('click', function () {
    jsonError.classList.add('hidden');
    try {
      var obj = JSON.parse(jsonInput.value);
      jsonOutput.textContent = JSON.stringify(obj);
    } catch (e) {
      jsonError.textContent = 'JSON 解析错误: ' + e.message;
      jsonError.classList.remove('hidden');
    }
  });
  document.getElementById('jsonValidate').addEventListener('click', function () {
    jsonError.classList.add('hidden');
    try {
      JSON.parse(jsonInput.value);
      jsonError.classList.remove('hidden');
      jsonError.style.background = 'var(--success-light)';
      jsonError.style.color = 'var(--success)';
      jsonError.style.borderColor = 'rgba(16,185,129,0.2)';
      jsonError.textContent = 'JSON 格式正确';
      jsonOutput.textContent = '';
    } catch (e) {
      jsonError.style.background = '';
      jsonError.style.color = '';
      jsonError.style.borderColor = '';
      jsonError.textContent = 'JSON 校验失败: ' + e.message;
      jsonError.classList.remove('hidden');
    }
  });
  document.getElementById('jsonCopy').addEventListener('click', function () {
    var text = jsonOutput.textContent;
    if (!text) return;
    copyToClipboard(text);
    showToast('已复制到剪贴板');
  });
  document.getElementById('jsonClear').addEventListener('click', function () {
    jsonInput.value = '';
    jsonOutput.textContent = '';
    jsonError.classList.add('hidden');
  });
  if (jsonIndent) jsonIndent.addEventListener('change', formatJSON);

  // ==============================
  // QR Code Generator
  // ==============================
  var qrText = document.getElementById('qrText');
  var qrSize = document.getElementById('qrSize');
  var qrFg = document.getElementById('qrFg');
  var qrBg = document.getElementById('qrBg');
  var qrResult = document.getElementById('qrResult');
  var qrDownloadWrap = document.getElementById('qrDownloadWrap');
  var qrDownload = document.getElementById('qrDownload');
  var qrDebounce = 0;

  function generateQR() {
    clearTimeout(qrDebounce);
    qrDebounce = setTimeout(function () {
      var text = qrText.value.trim();
      if (!text) {
        qrResult.innerHTML = '<div class="qr-placeholder">输入内容后自动生成二维码</div>';
        qrDownloadWrap.classList.add('hidden');
        return;
      }
      qrResult.innerHTML = '';
      qrDownloadWrap.classList.remove('hidden');

      loadScript('https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js', function () {
        qrResult.innerHTML = '';
        new QRCode(qrResult, {
          text: text,
          width: parseInt(qrSize.value),
          height: parseInt(qrSize.value),
          colorDark: qrFg.value,
          colorLight: qrBg.value,
          correctLevel: QRCode.CorrectLevel.M
        });
      });
    }, 400);
  }

  if (qrText) qrText.addEventListener('input', generateQR);
  if (qrSize) qrSize.addEventListener('change', generateQR);
  if (qrFg) qrFg.addEventListener('change', generateQR);
  if (qrBg) qrBg.addEventListener('change', generateQR);

  if (qrDownload) {
    qrDownload.addEventListener('click', function () {
      var canvas = qrResult.querySelector('canvas');
      if (!canvas) return;
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'qrcode.png';
      a.click();
    });
  }

  // ==============================
  // Base64
  // ==============================
  document.getElementById('b64Encode').addEventListener('click', function () {
    document.getElementById('b64Error').classList.add('hidden');
    try {
      var input = document.getElementById('b64Input').value;
      var encoded = btoa(unescape(encodeURIComponent(input)));
      document.getElementById('b64Output').value = encoded;
    } catch (e) {
      document.getElementById('b64Error').textContent = '编码失败: ' + e.message;
      document.getElementById('b64Error').classList.remove('hidden');
    }
  });
  document.getElementById('b64Decode').addEventListener('click', function () {
    document.getElementById('b64Error').classList.add('hidden');
    try {
      var input = document.getElementById('b64Input').value.trim();
      var decoded = decodeURIComponent(escape(atob(input)));
      document.getElementById('b64Output').value = decoded;
    } catch (e) {
      document.getElementById('b64Error').textContent = '解码失败: 请检查输入是否为有效的 Base64 字符串';
      document.getElementById('b64Error').classList.remove('hidden');
    }
  });
  document.getElementById('b64Copy').addEventListener('click', function () {
    var text = document.getElementById('b64Output').value;
    if (!text) return;
    copyToClipboard(text);
    showToast('已复制到剪贴板');
  });

  // ==============================
  // URL Encode/Decode
  // ==============================
  document.getElementById('urlEncode').addEventListener('click', function () {
    document.getElementById('urlOutput').value = encodeURIComponent(document.getElementById('urlInput').value);
  });
  document.getElementById('urlDecode').addEventListener('click', function () {
    try {
      document.getElementById('urlOutput').value = decodeURIComponent(document.getElementById('urlInput').value);
    } catch (e) {
      document.getElementById('urlOutput').value = '解码失败: ' + e.message;
    }
  });
  document.getElementById('urlCopy').addEventListener('click', function () {
    var text = document.getElementById('urlOutput').value;
    if (!text) return;
    copyToClipboard(text);
    showToast('已复制到剪贴板');
  });

  // ==============================
  // Text Diff
  // ==============================
  document.getElementById('diffCompare').addEventListener('click', function () {
    var text1 = document.getElementById('diffText1').value;
    var text2 = document.getElementById('diffText2').value;
    var result = document.getElementById('diffResult');
    var output = document.getElementById('diffOutput');
    result.classList.remove('hidden');

    if (!text1 && !text2) {
      output.innerHTML = '<p style="color:var(--text-muted)">请在两框中分别粘贴文本</p>';
      return;
    }

    var lines1 = text1.split('\n');
    var lines2 = text2.split('\n');
    var diff = computeDiff(lines1, lines2);
    output.innerHTML = diff.map(function (d) {
      var cls = d.type === 0 ? '' : (d.type === 1 ? 'diff-added' : 'diff-removed');
      var prefix = d.type === 0 ? '  ' : (d.type === 1 ? '+ ' : '- ');
      return '<div class="diff-line ' + cls + '">' + escHtml(prefix + d.text) + '</div>';
    }).join('');
  });

  function computeDiff(a, b) {
    // Simple LCS-based diff
    var m = a.length, n = b.length;
    var dp = [];
    for (var i = 0; i <= m; i++) { dp[i] = []; for (var j = 0; j <= n; j++) dp[i][j] = 0; }
    for (var i = 1; i <= m; i++) {
      for (var j = 1; j <= n; j++) {
        if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    var result = [];
    var i = m, j = n;
    var temp = [];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
        temp.push({ type: 0, text: a[i - 1] });
        i--; j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        temp.push({ type: 1, text: b[j - 1] });
        j--;
      } else if (i > 0) {
        temp.push({ type: -1, text: a[i - 1] });
        i--;
      }
    }
    return temp.reverse();
  }

  // ==============================
  // Color Converter
  // ==============================
  var hexInput = document.getElementById('colorHex');
  var rgbInput = document.getElementById('colorRgb');
  var hslInput = document.getElementById('colorHsl');
  var colorPreview = document.getElementById('colorPreview');
  var colorPalette = document.getElementById('colorPalette');
  var updating = false;

  function updateFromHex(hex) {
    hex = hex.replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return;
    var r = parseInt(hex.substring(0, 2), 16);
    var g = parseInt(hex.substring(2, 4), 16);
    var b = parseInt(hex.substring(4, 6), 16);
    updateAll(r, g, b);
  }

  function updateFromRgb(str) {
    var m = str.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
    if (!m) return;
    updateAll(parseInt(m[1]), parseInt(m[2]), parseInt(m[3]));
  }

  function updateFromHsl(str) {
    var m = str.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/i);
    if (!m) return;
    var h = parseInt(m[1]) / 360;
    var s = parseInt(m[2]) / 100;
    var l = parseInt(m[3]) / 100;
    var rgb = hslToRgb(h, s, l);
    updateAll(rgb[0], rgb[1], rgb[2]);
  }

  function updateAll(r, g, b) {
    if (updating) return;
    updating = true;
    var hex = '#' + [r, g, b].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    var hsl = rgbToHsl(r, g, b);
    var hslStr = 'hsl(' + Math.round(hsl[0]) + ', ' + Math.round(hsl[1]) + '%, ' + Math.round(hsl[2]) + '%)';
    var rgbStr = 'rgb(' + r + ', ' + g + ', ' + b + ')';
    hexInput.value = hex.toLowerCase();
    rgbInput.value = rgbStr;
    hslInput.value = hslStr;
    colorPreview.style.background = hex;
    updating = false;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h, s, l = (max + min) / 2;
    if (max === min) { h = s = 0; }
    else {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return [h * 360, s * 100, l * 100];
  }

  function hslToRgb(h, s, l) {
    var r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      var hue2rgb = function (p, q, t) {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  if (hexInput) {
    hexInput.addEventListener('input', function () { updateFromHex(this.value); });
  }
  if (rgbInput) {
    rgbInput.addEventListener('input', function () { updateFromRgb(this.value); });
  }
  if (hslInput) {
    hslInput.addEventListener('input', function () { updateFromHsl(this.value); });
  }

  // Generate color palette
  if (colorPalette) {
    var paletteColors = [];
    for (var hue = 0; hue < 360; hue += 36) {
      for (var lt = 25; lt <= 75; lt += 25) {
        paletteColors.push('hsl(' + hue + ', 60%, ' + lt + '%)');
      }
    }
    paletteColors.forEach(function (c) {
      var swatch = document.createElement('div');
      swatch.className = 'color-swatch';
      swatch.style.background = c;
      swatch.title = c;
      swatch.addEventListener('click', function () {
        var temp = document.createElement('div');
        temp.style.color = c;
        document.body.appendChild(temp);
        var computed = getComputedStyle(temp).color;
        document.body.removeChild(temp);
        updateFromRgb(computed);
      });
      colorPalette.appendChild(swatch);
    });
  }

  // Initialize with default color
  updateAll(59, 130, 246);

  // ==============================
  // Utilities
  // ==============================
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB'];
    var i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function escHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  function showToast(msg) {
    var toast = document.createElement('div');
    toast.textContent = msg;
    toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0F172A;color:#fff;padding:10px 24px;border-radius:50px;font-size:14px;z-index:9999;pointer-events:none;animation:fadeIn 200ms ease';
    document.body.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 200ms';
      setTimeout(function () { document.body.removeChild(toast); }, 200);
    }, 1800);
  }

  var scriptCache = {};
  function loadScript(url, cb) {
    if (scriptCache[url]) { cb(); return; }
    var s = document.createElement('script');
    s.src = url;
    s.onload = function () { scriptCache[url] = true; cb(); };
    s.onerror = function () { alert('加载依赖失败: ' + url); };
    document.head.appendChild(s);
  }

})();
