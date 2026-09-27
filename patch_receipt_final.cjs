const fs = require('fs');
let content = fs.readFileSync('src/components/PaymentReceiptModal.tsx', 'utf-8');

content = content.replace(/  \/\/ Generate Authentic QR Code for Verification & Payment Proof\n  useEffect\(\(\) => \{\n    if \(transaction\) \{[\s\S]*?      \}\)\n        \.then\(\(url\) => setQrCodeUrl\(url\)\)\n        \.catch\(\(err\) => console\.error\('QR generation error:', err\)\);\n    \}\n  \}, \[transaction, settings\]\);\n\n/g, "");

fs.writeFileSync('src/components/PaymentReceiptModal.tsx', content);
