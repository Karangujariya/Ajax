import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

// Fix syntax error
code = code.replace(/const \[formData, setFormData\] = useState<Partial<LedgerTransaction>>\(\{\s*const \[lineItems, setLineItems\] = useState<\{ id: string; description: string; amount: number; type: 'DEBIT' \| 'CREDIT' \}\[\]>\(\[\]\);/g, 
  "const [lineItems, setLineItems] = useState<{ id: string; description: string; amount: number; type: 'DEBIT' | 'CREDIT' }[]>([]);\n  const [formData, setFormData] = useState<Partial<LedgerTransaction>>({");

// Remove injected blocks safely
const regexMobile = /\{tx\.lineItems \&\& tx\.lineItems\.length > 0 \&\& \([^]*?Detailed Line Items[^]*?<\/div>\s*\}\)\s*<\/div>\s*<\/div>\s*\)\}/g;
code = code.replace(regexMobile, '');

const regexDesktop = /\{tx\.lineItems \&\& tx\.lineItems\.length > 0 \&\& \(\s*<div className="mt-1 space-y-1">[^]*?<\/div>\s*\)\}/g;
code = code.replace(regexDesktop, '');

fs.writeFileSync('src/components/MasterLedger.tsx', code);
