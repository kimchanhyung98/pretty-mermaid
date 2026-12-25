export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Use one corner radius per theme family for cards, groups, and bars.
export const radius = ({ family }, size = 14) => family === 'linework' ? 5 : family ? 4 : size

// A single field is the title. Keep labels with more than three fields intact.
export function splitLabel(label, id) {
  const fields = label.split('|').map(field => field.trim())
  if (fields.length > 3) return { name: '', title: label }
  if (fields.length === 1) fields.unshift('')
  const [name, title, note] = fields
  return { name, title: name || title || note ? title : id, note }
}

function content({ title, note, tag }) {
  return (title ? `<span class="mf-title">${title}</span>` : '') +
    (tag ? `<span class="mf-note mf-tech">${tag}</span>` : '') +
    (note ? `<span class="mf-note">${note}</span>` : '')
}

export function cardLabel(node, { name, title, note, icon, tag, tables }, theme) {
  const folder = theme.family === 'explorer'
  const body = content({ title, note, tag: folder && tag }) + (tables ?? '')
  if (folder) {
    if (!body) return `<span class="mf-card mf-solo">${name}</span>`
    return name ? `<span class="mf-card mf-tabbed"><span class="mf-tab">${name}</span><span class="mf-face">${body}</span></span>`
      : `<span class="mf-card"><span class="mf-face">${body}</span></span>`
  }
  if (!name) return `<span class="mf-card mf-compact"><span class="mf-inline"><span class="mf-badge"><i data-icon="${icon}"></i></span>` +
    `<span>${content({ title, note })}</span></span>${tables ?? ''}</span>`
  return `<span class="mf-card"><span class="mf-meta"><span class="mf-badge"><i data-icon="${icon}"></i>${name}</span>` +
    // Show a table name once because it matches the ID. C4 uses the ID field for the technology.
    (tag || (body && tables === undefined && node.id !== title) ? `<span class="mf-id">${tag || '#' + escape(node.id)}</span>` : '') + `</span>${body}</span>`
}

// Keep meaningful outlines such as cylinders and pills and style only their text.
export function shapeLabel({ name, title, note, icon, tag }, theme) {
  const mark = icon && theme.family !== 'explorer' ? `<i data-icon="${icon}"></i>` : ''
  return `<span class="mf-shape">${mark}<span>${name ? `<span class="mf-role">${name}</span>` : ''}${content({ title, note, tag })}</span></span>`
}
