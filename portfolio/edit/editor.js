import './editor.css';
import { categories, draftStorageKey, escapeHtml, initialContent, safeUrl } from '../site-data.js';

const fileUrl = 'https://api.github.com/repos/ReachableX/ReachableX.github.io/contents/portfolio/site-content.json';
const maximumBytes = 800_000;
const fields = document.querySelector('#fields');
const preview = document.querySelector('#preview');
const draftStatus = document.querySelector('#draft-status');
const publishStatus = document.querySelector('#publish-status');
const publishDialog = document.querySelector('#publish-dialog');
const tokenInput = document.querySelector('#github-token');
const submitButton = document.querySelector('#publish-submit');
const closeButton = document.querySelector('#close');
let activePanel = 'profile';
let sessionToken = '';
let publishing = false;
let previewTimer;
let base = structuredClone(initialContent);
let draft = structuredClone(initialContent);

try {
  const saved = JSON.parse(localStorage.getItem(draftStorageKey) || 'null');
  if (saved?.base && saved?.draft?.profile && Array.isArray(saved.draft.works) && Array.isArray(saved.draft.projects)) {
    ({ base, draft } = saved);
    draftStatus.textContent = '已恢复浏览器草稿';
  }
} catch {
  draftStatus.textContent = '当前浏览器无法读取草稿';
}

function persist() {
  try {
    localStorage.setItem(draftStorageKey, JSON.stringify({ base, draft }));
    draftStatus.textContent = '草稿已保存在本浏览器';
  } catch {
    draftStatus.textContent = '草稿仅保留在当前标签页';
  }
}

function sendPreview(section) {
  preview.contentWindow.postMessage({ type: 'portfolio-preview', content: draft, section }, location.origin);
}

function changed(section) {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    persist();
    sendPreview(section);
  }, 100);
}

function textField(label, path, value, { multiline = false, max = 256 } = {}) {
  const attributes = `data-field="${path}" maxlength="${max}"`;
  const escaped = escapeHtml(value);
  const input = multiline
    ? `<textarea ${attributes} rows="4">${escaped}</textarea>`
    : `<input type="text" ${attributes} value="${escaped}">`;
  return `<label>${label}${input}</label>`;
}

function photoField(label, path, value) {
  const url = value?.startsWith('data:') ? '' : value;
  return `${textField(`${label}（HTTPS 链接）`, path, url, { max: 1700 })}
    <label>上传${label}<input type="file" data-image="${path}" accept="image/jpeg,image/png,image/webp"></label>
    ${value ? `<button type="button" data-clear="${path}">${value.startsWith('data:') ? '移除已上传的' : '清除'}${label}</button>` : ''}`;
}

function itemButtons(index, count) {
  return `<div class="row-tools">
    <button type="button" data-move="-1" data-index="${index}" ${index === 0 ? 'disabled' : ''}>上移</button>
    <button type="button" data-move="1" data-index="${index}" ${index === count - 1 ? 'disabled' : ''}>下移</button>
    <button type="button" data-remove="${index}">删除</button>
  </div>`;
}

function renderFields() {
  const profile = draft.profile;
  if (activePanel === 'profile') {
    fields.innerHTML = [
      textField('展示名', 'profile.name', profile.name, { max: 45 }),
      textField('首页标题', 'profile.title', profile.title, { max: 80 }),
      textField('一句话介绍', 'profile.subtitle', profile.subtitle, { max: 120 }),
      textField('胸卡上的岗位名', 'profile.role', profile.role, { max: 65 }),
      textField('GitHub 主页链接', 'profile.github', profile.github, { max: 1700 }),
    ].join('');
    return;
  }

  if (activePanel === 'about') {
    fields.innerHTML = textField('个人介绍', 'profile.about', profile.about, { multiline: true, max: 1800 })
      + photoField('竖版头像', 'profile.photo', profile.photo);
    return;
  }

  if (activePanel === 'projects') {
    fields.innerHTML = draft.projects.map((project, index) => {
      const key = `projects.${index}`;
      return `<fieldset data-item="${index}"><legend>经历 ${index + 1}</legend>
        ${itemButtons(index, draft.projects.length)}
        ${textField('标题', `${key}.name`, project.name, { max: 75 })}
        ${textField('时间或标签', `${key}.date`, project.date, { max: 75 })}
        ${textField('摘要', `${key}.description`, project.description, { multiline: true, max: 700 })}
        ${textField('卡片标题（每行一个）', `${key}.previews`, project.previews.join('\n'), { multiline: true, max: 300 })}
        ${textField('点开后的详情', `${key}.detail`, project.detail, { multiline: true, max: 2500 })}
      </fieldset>`;
    }).join('') + '<button type="button" data-add>新增经历</button>';
    return;
  }

  fields.innerHTML = draft.works.map((work, index) => {
    const key = `works.${index}`;
    const choices = categories.map((category) => `<option value="${category.id}" ${category.id === work.category ? 'selected' : ''}>${category.label}</option>`).join('');
    return `<fieldset data-item="${index}"><legend>作品 ${index + 1}</legend>
      ${itemButtons(index, draft.works.length)}
      ${textField('作品标题', `${key}.title`, work.title, { max: 80 })}
      ${textField('封面副标题', `${key}.label`, work.label, { max: 100 })}
      <label>分类<select data-field="${key}.category">${choices}</select></label>
      ${photoField('作品封面', `${key}.cover`, work.cover)}
      ${textField('作品、演示或源码链接', `${key}.url`, work.url, { max: 1700 })}
    </fieldset>`;
  }).join('') + '<button type="button" data-add>新增作品</button>';
}

function setField(path, value) {
  const keys = path.split('.');
  const field = keys.pop();
  const target = keys.reduce((current, key) => current[key], draft);
  target[field] = field === 'previews' ? value.split(/\r?\n/).slice(0, 6) : value;
}

function focusSection() {
  return { about: 'about', projects: 'work', works: 'works' }[activePanel] || 'home';
}

async function imageToWebp(file) {
  if (!/^image\/(?:png|jpeg|webp)$/.test(file.type) || file.size > 15_000_000) throw new Error('请选择 15 MB 以内的 JPG、PNG 或 WebP 图片。');
  const photo = await createImageBitmap(file);
  const scale = Math.min(1, 700 / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(photo.width * scale));
  canvas.height = Math.max(1, Math.round(photo.height * scale));
  canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  const encoded = canvas.toDataURL('image/webp', 0.76);
  if (!safeUrl(encoded, true) || encoded.length > 200_000) throw new Error('图片处理后仍然太大。请先裁剪图片或选择较小的文件。');
  return encoded;
}

function selectPanel(panel) {
  activePanel = panel;
  document.querySelectorAll('[data-panel]').forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.panel === panel)));
  renderFields();
}

document.querySelector('.tabs').addEventListener('click', (event) => {
  const button = event.target.closest('[data-panel]');
  if (!button) return;
  selectPanel(button.dataset.panel);
  sendPreview(focusSection());
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== preview.contentWindow || event.data?.type !== 'portfolio-select') return;
  const { panel, index } = event.data;
  if (!['profile', 'about', 'projects', 'works'].includes(panel)) return;
  if (activePanel !== panel) selectPanel(panel);
  const target = Number.isInteger(index) ? fields.querySelector(`[data-item="${index}"] input`) : fields.querySelector('input, textarea');
  target?.focus();
});

fields.addEventListener('submit', (event) => event.preventDefault());
fields.addEventListener('input', (event) => {
  const path = event.target.dataset.field;
  if (!path) return;
  setField(path, event.target.value);
  changed();
});
fields.addEventListener('change', async (event) => {
  const path = event.target.dataset.image;
  const photo = event.target.files?.[0];
  if (!path || !photo) return;
  const originalDraft = draft;
  const target = path.split('.').slice(0, -1).reduce((current, key) => current[key], draft);
  try {
    const data = await imageToWebp(photo);
    const currentTarget = path.split('.').slice(0, -1).reduce((current, key) => current?.[key], draft);
    if (draft !== originalDraft || currentTarget !== target) return;
    setField(path, data);
    renderFields();
    changed();
  } catch (error) {
    draftStatus.textContent = error.message;
  }
});
fields.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.clear) {
    setField(button.dataset.clear, '');
  } else {
    const items = draft[activePanel];
    if (button.hasAttribute('data-add')) {
      if (items.length >= 30) {
        draftStatus.textContent = '单个模块最多 30 条';
        return;
      }
      items.push(activePanel === 'works'
        ? { title: '新作品', label: '', category: categories[0].id, cover: '', url: '' }
        : { name: '新经历', date: '', description: '', previews: [], detail: '' });
    } else if (button.dataset.remove !== undefined) {
      items.splice(Number(button.dataset.remove), 1);
    } else if (button.dataset.move) {
      const index = Number(button.dataset.index);
      const next = index + Number(button.dataset.move);
      [items[index], items[next]] = [items[next], items[index]];
    }
  }
  renderFields();
  changed();
});

preview.addEventListener('load', () => sendPreview(focusSection()));
document.querySelector('#viewport').addEventListener('click', (event) => {
  event.currentTarget.setAttribute('aria-pressed', String(preview.classList.toggle('narrow')));
});
window.addEventListener('pagehide', () => {
  if (previewTimer) persist();
});

function apiHeaders(token = '') {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function describeGitHubError(status) {
  if (status === 401) return 'GitHub 令牌无效或已过期。请重新输入。';
  if (status === 403 || status === 404) return 'GitHub 拒绝访问。请确认令牌选中了该仓库，并授予 Contents 读写权限。';
  if (status === 409 || status === 422) return '仓库更新发生冲突或被拒绝。草稿仍在，请检查仓库的最新版本。';
  return `GitHub 请求失败（${status}）。请稍后重试。`;
}

async function readPublished(token = '') {
  const response = await fetch(`${fileUrl}?ref=main`, { headers: apiHeaders(token), cache: 'no-store', redirect: 'error' });
  if (!response.ok) throw new Error(describeGitHubError(response.status));
  const file = await response.json();
  const bytes = Uint8Array.from(atob(file.content), (character) => character.charCodeAt(0));
  return { sha: file.sha, content: JSON.parse(new TextDecoder().decode(bytes)) };
}

function encodeFile(text) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > maximumBytes) throw new Error('内容超过 800 KB。请减少上传的图片，或改用 HTTPS 图片链接。');
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 16384) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  }
  return btoa(binary);
}

document.querySelector('#reset').addEventListener('click', async () => {
  if (!confirm('重新载入将清除当前草稿。继续吗？')) return;
  try {
    const { content } = await readPublished();
    base = structuredClone(content);
    draft = structuredClone(content);
    persist();
    renderFields();
    sendPreview(focusSection());
    draftStatus.textContent = '已载入仓库版本';
  } catch (error) {
    draftStatus.textContent = error.message;
  }
});

document.querySelector('#publish').addEventListener('click', () => {
  persist();
  tokenInput.placeholder = sessionToken ? '已为此标签页授权' : 'github_pat_…';
  publishStatus.textContent = '';
  publishDialog.showModal();
});
closeButton.addEventListener('click', () => publishDialog.close());
publishDialog.addEventListener('cancel', (event) => { if (publishing) event.preventDefault(); });

document.querySelector('#publish-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (publishing) return;
  const token = tokenInput.value.trim() || sessionToken;
  tokenInput.value = '';
  if (!token.startsWith('github_pat_')) {
    publishStatus.textContent = '请输入 GitHub 细粒度令牌。';
    return;
  }
  publishing = true;
  submitButton.disabled = closeButton.disabled = true;
  publishStatus.textContent = '正在检查仓库版本…';
  try {
    const payload = structuredClone(draft);
    if (!payload.profile.name.trim() || !payload.profile.title.trim()) throw new Error('请填写首页的展示名和标题。');
    const urls = [payload.profile.github, ...payload.works.map((item) => item.url)];
    const images = [payload.profile.photo, ...payload.works.map((item) => item.cover)];
    if (urls.some((value) => value.trim() && !safeUrl(value)) || images.some((value) => value.trim() && !safeUrl(value, true))) {
      throw new Error('请检查填写的链接，网址需要以 https:// 开头。');
    }
    const content = encodeFile(JSON.stringify(payload, null, 2) + '\n');
    const remote = await readPublished(token);
    if (JSON.stringify(remote.content) === JSON.stringify(payload)) {
      sessionToken = token;
      base = payload;
      persist();
      publishStatus.textContent = '仓库已包含这些内容。';
      return;
    }
    if (JSON.stringify(remote.content) !== JSON.stringify(base)) {
      throw new Error('仓库已被更新。发布已暂停，浏览器草稿仍在。');
    }
    publishStatus.textContent = '正在提交并启动部署…';
    const response = await fetch(fileUrl, {
      method: 'PUT',
      headers: { ...apiHeaders(token), 'Content-Type': 'application/json' },
      redirect: 'error',
      body: JSON.stringify({ message: 'Update portfolio from web editor', content, sha: remote.sha, branch: 'main' }),
    });
    if (!response.ok) throw new Error(describeGitHubError(response.status));
    base = payload;
    sessionToken = token;
    persist();
    draftStatus.textContent = '已提交到 GitHub';
    publishStatus.textContent = '已提交。GitHub Actions 部署成功后，访客就会看到新版。';
  } catch (error) {
    sessionToken = '';
    publishStatus.textContent = error.message;
  } finally {
    publishing = false;
    submitButton.disabled = closeButton.disabled = false;
  }
});

renderFields();
