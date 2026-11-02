export function exportToCSV<T extends Record<string, any>>(
  arg1: T[] | string,
  arg2?: { key: string; header: string }[] | T[],
  arg3?: string
): void {
  let data: T[];
  let columns: { key: string; header: string }[] | undefined;
  let filename = 'export';

  if (typeof arg1 === 'string') {
    filename = arg1;
    data = (arg2 as T[]) || [];
    if (data.length > 0) {
      columns = Object.keys(data[0]).map((k) => ({ key: k, header: k }));
    }
  } else {
    data = arg1 || [];
    if (Array.isArray(arg2)) {
      columns = arg2 as { key: string; header: string }[];
    } else if (data.length > 0) {
      columns = Object.keys(data[0]).map((k) => ({ key: k, header: k }));
    }
    if (typeof arg3 === 'string') {
      filename = arg3;
    }
  }

  if (!data || data.length === 0 || !columns || columns.length === 0) return;

  const headers = columns.map((c) => c.header).join(';');
  const rows = data.map((item) => {
    return columns!
      .map((col) => {
        const val = item[col.key];
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `${filename}_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const exportToCsv = exportToCSV;
