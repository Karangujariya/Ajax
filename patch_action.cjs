const fs = require('fs');
let content = fs.readFileSync('src/components/MobileQuickActionSheet.tsx', 'utf-8');

content = content.replace(/    \{\n      id: 'ai_scan',[\s\S]*?    \},\n/g, "");

fs.writeFileSync('src/components/MobileQuickActionSheet.tsx', content);
