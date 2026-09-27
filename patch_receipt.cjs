const fs = require('fs');
let content = fs.readFileSync('src/components/PaymentReceiptModal.tsx', 'utf-8');

content = content.replace("import QRCode from 'qrcode';\n", "");
content = content.replace("  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');\n", "");

content = content.replace(/  useEffect\(\(\) => \{\n    if \(transaction && transaction.upiPaymentQrString\) \{[\s\S]*?      \}\)\n        \.then\(\(url\) => setQrCodeUrl\(url\)\)\n        \.catch\(\(err\) => console\.error\('QR Code generation failed:', err\)\);\n    \} else \{\n      setQrCodeUrl\(''\);\n    \}\n  \}, \[transaction\]\);\n\n/g, "");

fs.writeFileSync('src/components/PaymentReceiptModal.tsx', content);
