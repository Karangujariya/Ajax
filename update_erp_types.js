import fs from 'fs';

let code = fs.readFileSync('src/types/erp.ts', 'utf8');

code = code.replace(
  /theme\?: 'light' \| 'dark' \| 'system';/,
  "theme?: 'light' | 'dark' | 'system';\n  syncThemeToCloud?: boolean;"
);

fs.writeFileSync('src/types/erp.ts', code);
console.log('updated src/types/erp.ts');
