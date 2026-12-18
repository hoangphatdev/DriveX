export function renderText(value, indent = 0) {
  const pad = ' '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return pad + '(none)';
    return value.map((item) => typeof item === 'object' && item !== null
      ? pad + '-\n' + renderText(item, indent + 2)
      : pad + '- ' + String(item)).join('\n');
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([key, item]) =>
      item && typeof item === 'object'
        ? pad + key + '\n' + renderText(item, indent + 2)
        : pad + key + ': ' + String(item ?? '')).join('\n');
  }
  return pad + String(value ?? '');
}
