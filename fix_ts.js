import fs from 'fs';

let code = fs.readFileSync('src/components/DashboardOverview.tsx', 'utf8');

code = code.replace(
  /const dataMap = \{\};/,
  'const dataMap: Record<string, { dateStr: string, income: number, expense: number }> = {};'
);

code = code.replace(
  /const categoryTotals = \{\};/,
  'const categoryTotals: Record<string, number> = {};'
);

fs.writeFileSync('src/components/DashboardOverview.tsx', code);
