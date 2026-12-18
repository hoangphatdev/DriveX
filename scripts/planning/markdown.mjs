// Read the Markdown conventions used by the DriveX planning documents.
export function linesOf(text) {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/).map((text, index) => ({ text, line: index + 1 }));
}

export function headings(text) {
  let fence = null;
  const result = [];
  for (const row of linesOf(text)) {
    const marker = row.text.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;
    const match = row.text.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (match) result.push({ level: match[1].length, title: match[2], line: row.line });
  }
  return result;
}

export function splitTableRow(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  const cells = [];
  let cell = '';
  let escaped = false;
  for (const char of trimmed.slice(1, -1)) {
    if (escaped) {
      cell += char === '|' ? char : '\\' + char;
      escaped = false;
    } else if (char === '\\') escaped = true;
    else if (char === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += char;
  }
  if (escaped) cell += '\\';
  cells.push(cell.trim());
  return cells;
}

export function tables(text) {
  const lines = linesOf(text);
  const result = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const marker = lines[i].text.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;
    const header = splitTableRow(lines[i].text);
    const separator = i + 1 < lines.length && splitTableRow(lines[i + 1].text);
    if (!header || !separator || header.length !== separator.length ||
      !separator.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
    const table = { line: lines[i].line, header, rows: [] };
    i += 2;
    while (i < lines.length) {
      const cells = splitTableRow(lines[i].text);
      if (!cells) break;
      table.rows.push({ line: lines[i].line, cells });
      i++;
    }
    i--;
    result.push(table);
  }
  return result;
}
