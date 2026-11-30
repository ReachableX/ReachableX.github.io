import initialContent from './site-content.json';
import { categories, explorations as layout } from './content.js';

export { categories, initialContent };
export const draftStorageKey = 'reachablex-portfolio-editor-v1';

export function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function safeUrl(value, image = false) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const text = value.trim();
  if (image && /^data:image\/webp;base64,[a-z\d+/]+={0,2}$/i.test(text)) return text;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function renderData(content) {
  const rawProfile = { ...initialContent.profile, ...content.profile };
  const profile = Object.fromEntries(Object.entries(rawProfile).map(([key, value]) => [
    key, key === 'photo' ? safeUrl(value, true) : key === 'github' ? safeUrl(value) : escapeHtml(value),
  ]));
  const projects = content.projects.map((project, index) => ({
    slug: `section-${index + 1}`,
    name: escapeHtml(project.name),
    date: escapeHtml(project.date),
    description: escapeHtml(project.description),
    previews: project.previews.map(escapeHtml).filter(Boolean),
    detail: project.detail.split(/\r?\n/).filter((line) => line.trim())
      .map((line) => `<p>${escapeHtml(line)}</p>`).join(''),
  }));
  const explorations = content.works.map((item, index) => {
    const { left, top, rotate, kind, tone } = layout[index % layout.length];
    const category = categories.find((entry) => entry.id === item.category) ?? categories[0];
    return {
      left, top, rotate, kind, tone,
      category: category.id,
      color: category.color,
      title: escapeHtml(item.title),
      label: escapeHtml(item.label),
      cover: safeUrl(item.cover, true),
      url: safeUrl(item.url),
    };
  });
  return { profile, rawProfile, projects, explorations, grid: explorations.length !== layout.length };
}
