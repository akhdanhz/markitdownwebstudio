/**
 * MarkItDown Client Application
 */

const state = {
  currentMarkdown: '',
  currentDocName: 'Untitled.md',
  currentDocSize: '0 KB',
  batchFiles: [],
  activeBatchIndex: 0,
  isSyncScroll: true,
  history: [],
  aiSettings: {
    apiKey: localStorage.getItem('ai_api_key') || '',
    model: localStorage.getItem('ai_model') || 'gpt-4o',
    prompt: localStorage.getItem('ai_prompt') || ''
  }
};

const elements = {
  dropzone: document.getElementById('dropzone'),
  fileInput: document.getElementById('file-input'),
  urlInput: document.getElementById('url-input'),
  btnConvertUrl: document.getElementById('btn-convert-url'),
  processingBar: document.getElementById('processing-bar'),
  processingTitle: document.getElementById('processing-title'),
  processingDesc: document.getElementById('processing-desc'),
  batchTabsBar: document.getElementById('batch-tabs-bar'),
  batchTabsContainer: document.getElementById('batch-tabs-container'),
  btnDownloadAllBatch: document.getElementById('btn-download-all-batch'),

  currentDocName: document.getElementById('current-doc-name'),
  currentDocSize: document.getElementById('current-doc-size'),
  markdownEditor: document.getElementById('markdown-editor'),
  lineNumbers: document.getElementById('line-numbers'),
  previewContainer: document.getElementById('preview-container'),
  statWords: document.getElementById('stat-words'),
  statChars: document.getElementById('stat-chars'),
  statLines: document.getElementById('stat-lines'),
  btnCopyMd: document.getElementById('btn-copy-md'),
  btnDownloadMd: document.getElementById('btn-download-md'),
  btnDownloadHtml: document.getElementById('btn-download-html'),
  btnClear: document.getElementById('btn-clear'),
  btnSyncScroll: document.getElementById('btn-sync-scroll'),
  btnPrint: document.getElementById('btn-print'),
  panesWrapper: document.getElementById('panes-wrapper'),
  panesResizer: document.getElementById('panes-resizer'),
  editorPane: document.getElementById('editor-pane'),
  previewPane: document.getElementById('preview-pane'),

  btnAiSettings: document.getElementById('btn-ai-settings'),
  aiModal: document.getElementById('ai-modal'),
  btnCloseAiModal: document.getElementById('btn-close-ai-modal'),
  btnSaveAi: document.getElementById('btn-save-ai'),
  btnClearAi: document.getElementById('btn-clear-ai'),
  aiApiKey: document.getElementById('ai-api-key'),
  aiModelSelect: document.getElementById('ai-model-select'),
  aiCustomPrompt: document.getElementById('ai-custom-prompt'),
  btnHistory: document.getElementById('btn-history'),
  historyModal: document.getElementById('history-modal'),
  btnCloseHistoryModal: document.getElementById('btn-close-history-modal'),
  historyList: document.getElementById('history-list'),
  historyCounter: document.getElementById('history-counter'),
  btnClearHistory: document.getElementById('btn-clear-history'),
  toastContainer: document.getElementById('toast-container')
};

function setupMarkdownParser() {
  const renderer = new marked.Renderer();

  renderer.code = function({ text, lang }) {
    const validLang = lang && hljs.getLanguage(lang) ? lang : '';
    let highlighted = '';
    try {
      highlighted = validLang
        ? hljs.highlight(text, { language: validLang, ignoreIllegals: true }).value
        : hljs.highlightAuto(text).value;
    } catch (e) {
      highlighted = text;
    }

    const codeId = 'code-' + Math.random().toString(36).slice(2, 11);
    const langLabel = validLang || 'text';

    return `
      <div class="code-block-wrapper">
        <div class="code-header">
          <span>${langLabel}</span>
          <button class="code-copy-btn" type="button" onclick="copyCodeBlock('${codeId}')">Salin</button>
        </div>
        <pre><code id="${codeId}" class="hljs ${validLang}">${highlighted}</code></pre>
      </div>
    `;
  };

  renderer.link = function({ href, title, text }) {
    const titleAttr = title ? ` title="${title}"` : '';
    return `<a href="${href}" target="_blank" rel="noopener noreferrer"${titleAttr}>${text}</a>`;
  };

  marked.setOptions({
    renderer,
    gfm: true,
    breaks: true,
    tables: true,
    smartLists: true
  });
}

window.copyCodeBlock = function(id) {
  const codeEl = document.getElementById(id);
  if (codeEl) {
    navigator.clipboard.writeText(codeEl.innerText).then(() => {
      showToast('Kode disalin', 'success');
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  setupMarkdownParser();
  initLucide();
  initEventListeners();
  loadHistory();
  loadAiSettings();
});

function initLucide() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function initEventListeners() {
  // Mode Tabs
  document.querySelectorAll('.mode-tile').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-tile').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const targetPane = document.getElementById(btn.dataset.tab);
      if (targetPane) targetPane.classList.add('active');
      if (btn.dataset.tab === 'manual-tab') {
        elements.markdownEditor.focus();
      } else if (btn.dataset.tab === 'url-tab') {
        elements.urlInput.focus();
      }
    });
  });

  // Drag & Drop
  ['dragenter', 'dragover'].forEach(evt => {
    elements.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      elements.dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    elements.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      elements.dropzone.classList.remove('drag-over');
    });
  });

  elements.dropzone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0) handleFiles(files);
  });

  elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleFiles(e.target.files);
  });

  // URL Conversion
  elements.btnConvertUrl.addEventListener('click', handleUrlConversion);
  elements.urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleUrlConversion();
  });

  // Editor Input & Scrolling
  elements.markdownEditor.addEventListener('input', onEditorInput);
  elements.markdownEditor.addEventListener('scroll', onEditorScroll);

  // Formatting Tools
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => handleFormatAction(btn.dataset.action));
  });

  // View Mode Switcher
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => handleViewMode(btn.dataset.view));
  });

  // Actions
  elements.btnCopyMd.addEventListener('click', copyMarkdown);
  elements.btnDownloadMd.addEventListener('click', downloadMarkdownFile);
  elements.btnDownloadHtml.addEventListener('click', downloadHtmlFile);
  elements.btnClear.addEventListener('click', clearWorkspace);
  elements.btnSyncScroll.addEventListener('click', toggleSyncScroll);
  elements.btnPrint.addEventListener('click', () => window.print());
  elements.btnDownloadAllBatch.addEventListener('click', downloadAllBatch);

  setupModals();
  setupPanesResizer();
}

async function handleFiles(fileList) {
  if (!fileList || fileList.length === 0) return;
  if (fileList.length === 1) {
    await uploadSingleFile(fileList[0]);
  } else {
    await uploadBatchFiles(Array.from(fileList));
  }
}

async function uploadSingleFile(file) {
  showProcessing(true, `Mengonversi ${file.name}…`);

  const formData = new FormData();
  formData.append('file', file);
  if (state.aiSettings.apiKey) {
    formData.append('openai_api_key', state.aiSettings.apiKey);
    formData.append('openai_model', state.aiSettings.model);
    if (state.aiSettings.prompt) {
      formData.append('custom_prompt', state.aiSettings.prompt);
    }
  }

  try {
    const res = await fetch('/api/convert-file', { method: 'POST', body: formData });
    const data = await res.json();

    if (data.success) {
      setMarkdownContent(data.markdown, data.filename, formatFileSize(data.size_bytes));
      addToHistory(data.filename, data.markdown, 'file');
      showToast(`${data.filename} selesai dikonversi`, 'success');
      elements.batchTabsBar.classList.add('hidden');
    } else {
      showToast(data.error || 'Konversi gagal', 'error');
    }
  } catch (err) {
    showToast(`Error jaringan: ${err.message}`, 'error');
  } finally {
    showProcessing(false);
    elements.fileInput.value = '';
  }
}

async function uploadBatchFiles(files) {
  showProcessing(true, `Mengonversi ${files.length} berkas…`);

  const formData = new FormData();
  files.forEach(f => formData.append('files', f));
  if (state.aiSettings.apiKey) {
    formData.append('openai_api_key', state.aiSettings.apiKey);
    formData.append('openai_model', state.aiSettings.model);
  }

  try {
    const res = await fetch('/api/convert-batch', { method: 'POST', body: formData });
    const data = await res.json();

    if (data.results && data.results.length > 0) {
      state.batchFiles = data.results.filter(r => r.success);
      if (state.batchFiles.length > 0) {
        renderBatchTabs();
        selectBatchTab(0);
        showToast(`${state.batchFiles.length} berkas selesai dikonversi`, 'success');
      } else {
        showToast('Tidak ada berkas yang berhasil dikonversi', 'error');
      }
    }
  } catch (err) {
    showToast(`Error batch: ${err.message}`, 'error');
  } finally {
    showProcessing(false);
    elements.fileInput.value = '';
  }
}

function renderBatchTabs() {
  elements.batchTabsContainer.innerHTML = '';
  state.batchFiles.forEach((file, idx) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = `batch-tab ${idx === state.activeBatchIndex ? 'active' : ''}`;
    tab.innerHTML = `<i data-lucide="file-text"></i> ${file.filename}`;
    tab.onclick = () => selectBatchTab(idx);
    elements.batchTabsContainer.appendChild(tab);
  });
  elements.batchTabsBar.classList.remove('hidden');
  initLucide();
}

function selectBatchTab(index) {
  state.activeBatchIndex = index;
  const file = state.batchFiles[index];
  if (file) {
    setMarkdownContent(file.markdown, file.filename, formatFileSize(file.size_bytes));
    renderBatchTabs();
  }
}

function downloadAllBatch() {
  if (!state.batchFiles || state.batchFiles.length === 0) return;
  state.batchFiles.forEach(file => {
    const blob = new Blob([file.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.filename.replace(/\.[^/.]+$/, '')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  });
  showToast(`Mengunduh ${state.batchFiles.length} berkas`, 'success');
}

async function handleUrlConversion() {
  const url = elements.urlInput.value.trim();
  if (!url) {
    showToast('Masukkan URL terlebih dahulu', 'info');
    return;
  }

  showProcessing(true, `Mengambil ${url}…`);

  try {
    const res = await fetch('/api/convert-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        openai_api_key: state.aiSettings.apiKey || null,
        openai_model: state.aiSettings.model || null,
        custom_prompt: state.aiSettings.prompt || null
      })
    });
    const data = await res.json();

    if (data.success) {
      const docTitle = data.title || url.replace(/^https?:\/\//, '').substring(0, 32);
      setMarkdownContent(data.markdown, docTitle, `${data.char_count} chars`);
      addToHistory(docTitle, data.markdown, 'url');
      showToast('URL selesai dikonversi', 'success');
      elements.batchTabsBar.classList.add('hidden');
    } else {
      showToast(data.error || 'Tidak dapat membaca URL', 'error');
    }
  } catch (err) {
    showToast(`Error: ${err.message}`, 'error');
  } finally {
    showProcessing(false);
  }
}

function setMarkdownContent(mdText, docName, docSize) {
  state.currentMarkdown = mdText;
  state.currentDocName = docName || 'Untitled.md';
  state.currentDocSize = docSize || '0 KB';

  elements.markdownEditor.value = mdText;
  elements.currentDocName.innerText = state.currentDocName;
  elements.currentDocSize.innerText = state.currentDocSize;

  renderMarkdown();
  updateEditorStats();
  updateLineNumbers();
}

function onEditorInput() {
  state.currentMarkdown = elements.markdownEditor.value;
  renderMarkdown();
  updateEditorStats();
  updateLineNumbers();
}

function renderMarkdown() {
  if (!state.currentMarkdown || state.currentMarkdown.trim() === '') {
    elements.previewContainer.innerHTML = `
      <div class="empty-state">
        <p class="empty-title">Belum ada dokumen</p>
        <p class="empty-sub">Unggah file, masukkan URL, atau mulai mengetik di editor.</p>
      </div>
    `;
    return;
  }

  try {
    const rawHtml = marked.parse(state.currentMarkdown);
    const cleanHtml = DOMPurify.sanitize(rawHtml);
    elements.previewContainer.innerHTML = cleanHtml;
  } catch (err) {
    elements.previewContainer.innerHTML = `<div class="empty-state"><p class="empty-title">Render error</p><p class="empty-sub">${err.message}</p></div>`;
  }
}

function updateEditorStats() {
  const text = state.currentMarkdown;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const lines = text ? text.split('\n').length : 0;

  elements.statWords.innerText = `${words.toLocaleString()} kata`;
  elements.statChars.innerText = `${chars.toLocaleString()} karakter`;
  elements.statLines.innerText = `${lines.toLocaleString()} baris`;
}

function updateLineNumbers() {
  const linesCount = elements.markdownEditor.value.split('\n').length;
  let linesStr = '';
  for (let i = 1; i <= linesCount; i++) {
    linesStr += i + '\n';
  }
  elements.lineNumbers.innerText = linesStr;
}

function onEditorScroll() {
  elements.lineNumbers.scrollTop = elements.markdownEditor.scrollTop;

  if (state.isSyncScroll) {
    const editor = elements.markdownEditor;
    const preview = elements.previewContainer;
    const maxEditorScroll = editor.scrollHeight - editor.clientHeight;
    if (maxEditorScroll > 0) {
      const ratio = editor.scrollTop / maxEditorScroll;
      preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight);
    }
  }
}

function toggleSyncScroll() {
  state.isSyncScroll = !state.isSyncScroll;
  elements.btnSyncScroll.classList.toggle('active', state.isSyncScroll);
}

function handleFormatAction(action) {
  const textarea = elements.markdownEditor;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = textarea.value.substring(start, end);
  let replacement = '';

  switch (action) {
    case 'bold': replacement = `**${selectedText || 'teks'}**`; break;
    case 'italic': replacement = `*${selectedText || 'teks'}*`; break;
    case 'h1': replacement = `\n# ${selectedText || 'Judul'}\n`; break;
    case 'h2': replacement = `\n## ${selectedText || 'Subjudul'}\n`; break;
    case 'h3': replacement = `\n### ${selectedText || 'Bagian'}\n`; break;
    case 'table': replacement = `\n| Kolom 1 | Kolom 2 |\n| --- | --- |\n| Isi 1 | Isi 2 |\n\n`; break;
    case 'list': replacement = `\n- Item 1\n- Item 2\n`; break;
    case 'check': replacement = `\n- [ ] Tugas 1\n- [x] Tugas 2\n`; break;
    case 'code': replacement = `\n\`\`\`\n${selectedText || 'kode'}\n\`\`\`\n`; break;
    case 'quote': replacement = `\n> ${selectedText || 'Kutipan'}\n`; break;
    case 'link': replacement = `[${selectedText || 'tautan'}](https://example.com)`; break;
  }

  textarea.setRangeText(replacement, start, end, 'end');
  state.currentMarkdown = textarea.value;
  renderMarkdown();
  updateEditorStats();
  updateLineNumbers();
  textarea.focus();
}

function handleViewMode(mode) {
  document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`.view-btn[data-view="${mode}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  if (mode === 'split') {
    elements.editorPane.style.display = 'flex';
    elements.previewPane.style.display = 'flex';
    elements.panesResizer.style.display = 'block';
    elements.editorPane.style.flex = '1';
    elements.previewPane.style.flex = '1';
  } else if (mode === 'editor') {
    elements.editorPane.style.display = 'flex';
    elements.previewPane.style.display = 'none';
    elements.panesResizer.style.display = 'none';
    elements.editorPane.style.flex = '1';
  } else if (mode === 'preview') {
    elements.editorPane.style.display = 'none';
    elements.previewPane.style.display = 'flex';
    elements.panesResizer.style.display = 'none';
    elements.previewPane.style.flex = '1';
  }
}

function setupPanesResizer() {
  const resizer = elements.panesResizer;
  const leftPane = elements.editorPane;
  const container = elements.panesWrapper;
  let isDragging = false;

  resizer.addEventListener('mousedown', () => {
    isDragging = true;
    resizer.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const rect = container.getBoundingClientRect();
    const nextWidth = e.clientX - rect.left;
    if (nextWidth > 220 && nextWidth < rect.width - 220) {
      leftPane.style.flex = `0 0 ${(nextWidth / rect.width) * 100}%`;
    }
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      resizer.classList.remove('dragging');
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    }
  });
}

function copyMarkdown() {
  if (!state.currentMarkdown) {
    showToast('Editor kosong', 'info');
    return;
  }
  navigator.clipboard.writeText(state.currentMarkdown).then(() => {
    showToast('Markdown disalin', 'success');
  }).catch(err => {
    showToast(`Gagal menyalin: ${err.message}`, 'error');
  });
}

function downloadMarkdownFile() {
  if (!state.currentMarkdown) {
    showToast('Editor kosong', 'info');
    return;
  }
  const filename = state.currentDocName.endsWith('.md')
    ? state.currentDocName
    : `${state.currentDocName.replace(/\.[^/.]+$/, '')}.md`;

  const blob = new Blob([state.currentMarkdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadHtmlFile() {
  if (!state.currentMarkdown) {
    showToast('Editor kosong', 'info');
    return;
  }
  const cleanHtml = DOMPurify.sanitize(marked.parse(state.currentMarkdown));
  const title = state.currentDocName;

  const fullHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.65; max-width: 760px; margin: 48px auto; padding: 0 20px; color: #111318; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { border-bottom: 1px solid #e5e7eb; padding: 10px 12px; text-align: left; }
    pre { background: #161822; color: #f4f6fa; padding: 16px; border-radius: 12px; overflow-x: auto; }
    blockquote { padding: 12px 16px; background: #f7f8fa; border-radius: 10px; color: #4b5162; margin: 16px 0; }
  </style>
</head>
<body>
${cleanHtml}
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/\.[^/.]+$/, '')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

function clearWorkspace() {
  if (!state.currentMarkdown) return;
  if (confirm('Bersihkan isi editor?')) {
    setMarkdownContent('', 'Untitled.md', '0 KB');
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem('md_history');
    if (raw) {
      state.history = JSON.parse(raw);
    }
  } catch {
    state.history = [];
  }
  updateHistoryUI();
}

function addToHistory(title, markdown, type) {
  const item = {
    id: Date.now(),
    title,
    markdown,
    type,
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    chars: markdown.length
  };
  state.history.unshift(item);
  if (state.history.length > 25) state.history.pop();
  localStorage.setItem('md_history', JSON.stringify(state.history));
  updateHistoryUI();
}

function updateHistoryUI() {
  elements.historyCounter.innerText = state.history.length;
  elements.historyList.innerHTML = '';

  if (state.history.length === 0) {
    elements.historyList.innerHTML = '<div class="history-empty">Belum ada riwayat.</div>';
    return;
  }

  state.history.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="history-item-left">
        <i data-lucide="${item.type === 'url' ? 'globe' : 'file-text'}"></i>
        <div>
          <div class="history-title">${item.title}</div>
          <div class="history-meta">${item.time}, ${item.chars.toLocaleString()} karakter</div>
        </div>
      </div>
      <span class="btn-mini">Buka</span>
    `;
    div.onclick = () => {
      setMarkdownContent(item.markdown, item.title, `${item.chars} chars`);
      elements.historyModal.classList.add('hidden');
    };
    elements.historyList.appendChild(div);
  });
  initLucide();
}

function loadAiSettings() {
  elements.aiApiKey.value = state.aiSettings.apiKey;
  elements.aiModelSelect.value = state.aiSettings.model;
  elements.aiCustomPrompt.value = state.aiSettings.prompt;
}

function saveAiSettings() {
  state.aiSettings.apiKey = elements.aiApiKey.value.trim();
  state.aiSettings.model = elements.aiModelSelect.value;
  state.aiSettings.prompt = elements.aiCustomPrompt.value.trim();

  localStorage.setItem('ai_api_key', state.aiSettings.apiKey);
  localStorage.setItem('ai_model', state.aiSettings.model);
  localStorage.setItem('ai_prompt', state.aiSettings.prompt);

  elements.aiModal.classList.add('hidden');
  showToast('Pengaturan disimpan', 'success');
}

function clearAiSettings() {
  state.aiSettings.apiKey = '';
  elements.aiApiKey.value = '';
  localStorage.removeItem('ai_api_key');
  elements.aiModal.classList.add('hidden');
  showToast('Kunci dihapus', 'info');
}

function setupModals() {
  elements.btnAiSettings.addEventListener('click', () => {
    elements.aiModal.classList.remove('hidden');
  });
  elements.btnCloseAiModal.addEventListener('click', () => {
    elements.aiModal.classList.add('hidden');
  });
  elements.btnSaveAi.addEventListener('click', saveAiSettings);
  elements.btnClearAi.addEventListener('click', clearAiSettings);

  elements.btnHistory.addEventListener('click', () => {
    elements.historyModal.classList.remove('hidden');
  });
  elements.btnCloseHistoryModal.addEventListener('click', () => {
    elements.historyModal.classList.add('hidden');
  });
  elements.btnClearHistory.addEventListener('click', () => {
    state.history = [];
    localStorage.removeItem('md_history');
    updateHistoryUI();
  });

  [elements.aiModal, elements.historyModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      elements.aiModal.classList.add('hidden');
      elements.historyModal.classList.add('hidden');
    }
  });
}

function showProcessing(show, title = '') {
  if (show) {
    elements.processingTitle.innerText = title;
    elements.processingBar.classList.remove('hidden');
  } else {
    elements.processingBar.classList.add('hidden');
  }
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = 'info';
  if (type === 'success') icon = 'check';
  if (type === 'error') icon = 'alert-circle';

  toast.innerHTML = `<i data-lucide="${icon}"></i><span>${message}</span>`;
  elements.toastContainer.appendChild(toast);
  initLucide();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(6px)';
    toast.style.transition = 'opacity 160ms ease, transform 160ms ease';
    setTimeout(() => toast.remove(), 180);
  }, 2800);
}

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}
