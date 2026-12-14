// Obsidian aligns table cells with spaces and may omit the outer pipes.
export function parseBookCategories(body: string) {
  const lines = body.split(/\r?\n/);
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll('\\|', '|'));
  const hasExtraValues = (columns: string[]) => columns.slice(3).some(Boolean);

  const divider = lines.findIndex((line, index) => {
    const columns = cells(line);
    return index > 0 && columns.length >= 3
      && columns.every(column => /^:?-+:?$/.test(column))
      && !hasExtraValues(cells(lines[index - 1]));
  });
  if (divider < 1) throw new Error('Expected a three-column table in books/categories.md');

  const categories: { id: string; titleEs: string; titleEn: string }[] = [];
  for (const line of lines.slice(divider + 1)) {
    if (!line.trim()) break;
    const columns = cells(line);
    const [id, titleEs, titleEn] = columns;
    if (columns.every(column => !column)) continue;
    if (!id || !titleEs || !titleEn || hasExtraValues(columns)) {
      throw new Error(`Expected ID, Spanish and English in books/categories.md row ${line}`);
    }
    if (categories.some(category => category.id === id)) {
      throw new Error(`Duplicate ID "${id}" in books/categories.md`);
    }
    categories.push({ id, titleEs, titleEn });
  }
  return categories;
}
