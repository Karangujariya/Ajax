const fs = require('fs');
let content = fs.readFileSync('src/components/MachineQrModal.tsx', 'utf-8');
content = content.replace("import QRCode from 'qrcode';\n", "");
content = content.replace("  const [qrDataUrl, setQrDataUrl] = useState<string>('');\n", "");
content = content.replace("const [activeTab, setActiveTab] = useState<'specs' | 'checklist' | 'sticker'>('specs');", "const [activeTab, setActiveTab] = useState<'specs' | 'checklist'>('specs');");

content = content.replace(/  useEffect\(\(\) => \{\n    if \(!machine\) return;\n\n    \/\/ Create a structured technical JSON spec summary or direct URL for QR[\s\S]*?    \}\)[\s\S]*?      \.then\(\(url\) => setQrDataUrl\(url\)\)[\s\S]*?      \.catch\(\(err\) => console\.error\('QR generation error:', err\)\);\n  \}, \[machine, settings\]\);\n\n/g, "");

content = content.replace(/  const handleDownloadQr = \(\) => \{[\s\S]*?  \};\n\n/g, "");

fs.writeFileSync('src/components/MachineQrModal.tsx', content);
