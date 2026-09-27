import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

code = code.replace(/<label className="block text-xs font-semibold text-slate-700 mb-1">\s*\{\/\* Line Items Editor \*\/\}/g, 
  "{/* Line Items Editor */}\n<label className=\"block text-xs font-semibold text-slate-700 mb-1\">Narration & Particulars</label>");

fs.writeFileSync('src/components/MasterLedger.tsx', code);
