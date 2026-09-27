const fs = require('fs');
let content = fs.readFileSync('src/components/MasterLedger.tsx', 'utf-8');

content = content.replace(/    \} else if \(pendingAction\.action === 'ai_scan'\) \{\n      const fileInput = document\.getElementById\('ai-receipt-scan'\) as HTMLInputElement;\n      if \(fileInput\) fileInput\.click\(\);\n      else handleOpenAdd\(\);\n/g, "");

fs.writeFileSync('src/components/MasterLedger.tsx', content);
