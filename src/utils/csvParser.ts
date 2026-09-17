import { Student } from '../types';

/**
 * Parses raw text or CSV string into an array of Student objects.
 * Supports:
 * - CSV files with or without headers (e.g., 姓名, 座號 / Name, Number)
 * - Single-column CSV
 * - Comma-delimited or tab-delimited text
 * - Newline-separated pasted text
 */
export function parseStudentsInput(rawContent: string): { students: Student[]; error?: string } {
  if (!rawContent || !rawContent.trim()) {
    return { students: [], error: '輸入內容為空' };
  }

  // Strip BOM if present
  const cleanContent = rawContent.replace(/^\uFEFF/, '').trim();
  const lines = cleanContent.split(/\r\n|\n|\r/).map(line => line.trim()).filter(Boolean);

  if (lines.length === 0) {
    return { students: [], error: '找不到有效的學生資料' };
  }

  // Detect delimiter in the first line
  const firstLine = lines[0];
  const hasComma = firstLine.includes(',');
  const hasTab = firstLine.includes('\t');
  const hasSemicolon = firstLine.includes(';');

  const delimiter = hasTab ? '\t' : hasComma ? ',' : hasSemicolon ? ';' : null;

  const parsedStudents: Student[] = [];
  let startIndex = 0;

  if (delimiter) {
    // Check if the first line is a header
    const firstCols = firstLine.split(delimiter).map(c => c.trim().replace(/^["']|["']$/g, ''));
    const headerKeywords = ['姓名', '學生', '名字', '座號', '學號', '編號', 'name', 'student', 'no', 'id', 'seat'];
    const isHeader = firstCols.some(col => 
      headerKeywords.some(keyword => col.toLowerCase().includes(keyword))
    );

    let nameColIndex = -1;
    let seatColIndex = -1;

    if (isHeader) {
      startIndex = 1;
      firstCols.forEach((col, idx) => {
        const lower = col.toLowerCase();
        if (lower.includes('姓名') || lower.includes('名字') || lower.includes('學生') || lower.includes('name')) {
          if (nameColIndex === -1) nameColIndex = idx;
        } else if (lower.includes('座號') || lower.includes('號碼') || lower.includes('seat') || lower.includes('no')) {
          if (seatColIndex === -1) seatColIndex = idx;
        }
      });
      // Fallbacks if not recognized specifically
      if (nameColIndex === -1 && firstCols.length > 0) {
        nameColIndex = firstCols.length > 1 && seatColIndex === 0 ? 1 : 0;
      }
    }

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const cols = line.split(delimiter).map(c => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length === 0 || cols.every(c => !c)) continue;

      let name = '';
      let seatNumber: string | undefined = undefined;

      if (nameColIndex !== -1 && cols[nameColIndex]) {
        name = cols[nameColIndex];
        if (seatColIndex !== -1 && cols[seatColIndex]) {
          seatNumber = cols[seatColIndex];
        } else if (cols.length > 1 && nameColIndex !== 0 && cols[0]) {
          seatNumber = cols[0];
        }
      } else {
        // No header detected, auto-detect seat/name
        if (cols.length >= 2) {
          // If first column is digits, treat as seat number
          if (/^\d+$/.test(cols[0])) {
            seatNumber = cols[0];
            name = cols[1];
          } else {
            name = cols[0];
            seatNumber = cols[1];
          }
        } else {
          name = cols[0];
        }
      }

      if (name && name.trim()) {
        parsedStudents.push({
          id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${i}`,
          name: name.trim(),
          seatNumber: seatNumber?.trim() || undefined,
        });
      }
    }
  } else {
    // Plain line by line or comma-separated names in a single block
    lines.forEach((line, idx) => {
      // If line contains multiple names separated by comma or spaces
      const items = line.split(/[,，\s]+/).filter(Boolean);
      items.forEach((item, itemIdx) => {
        // Check if item has format like "01.王小明" or "1號 張三"
        const match = item.match(/^(\d+)[\.\s、號-]?\s*(.+)$/);
        if (match) {
          parsedStudents.push({
            id: `stu-${Date.now()}-${idx}-${itemIdx}`,
            name: match[2].trim(),
            seatNumber: match[1],
          });
        } else {
          parsedStudents.push({
            id: `stu-${Date.now()}-${idx}-${itemIdx}`,
            name: item.trim(),
          });
        }
      });
    });
  }

  if (parsedStudents.length === 0) {
    return { students: [], error: '未能解析出任何學生姓名，請確認格式' };
  }

  return { students: parsedStudents };
}

/**
 * Exports current students list to CSV format.
 */
export function exportStudentsToCSV(students: Student[], filename: string = '學生名單.csv') {
  const header = '座號,姓名\n';
  const rows = students
    .map((s, idx) => `"${s.seatNumber || idx + 1}","${s.name.replace(/"/g, '""')}"`)
    .join('\n');
  const csvContent = '\uFEFF' + header + rows;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
