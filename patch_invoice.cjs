const fs = require('fs');
let content = fs.readFileSync('src/components/InvoicePrintModal.tsx', 'utf-8');

// Remove import
content = content.replace("import QRCode from 'qrcode';\n", "");

// Remove state
content = content.replace("  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');\n", "");

// Remove useEffect
content = content.replace(/  useEffect\(\(\) => \{\n    if \(invoice && invoice.upiPaymentQrString\) \{[\s\S]*?      \}\)\n        \.then\(\(url\) => setQrCodeDataUrl\(url\)\)\n        \.catch\(\(err\) => console\.error\('QR code generation error:', err\)\);\n    \}\n  \}, \[invoice\]\);\n\n/g, "");

// Remove JSX
// It's the {showBankQr && qrCodeDataUrl && ( ... )} block. Let's find it.
// The easiest way is to use regex or string replace. Let's just string replace the known content.
// Looking at the grep output:
// {showBankQr && qrCodeDataUrl && (
//   <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded p-1.5 mt-1.5 self-end">
//     <img src={qrCodeDataUrl} alt="UPI QR" className="w-12 h-12 shrink-0 mix-blend-multiply bg-white" />
//     <div className="text-[8.5px] font-mono leading-tight text-slate-800">
//       <p className="font-black text-slate-950 uppercase">Scan to Pay UPI</p>
//       <p className="text-orange-700 font-black truncate max-w-[120px]">{settings.upiId || 'adrino@upi'}</p>
//       <p className="text-[7.5px] text-slate-600 mt-0.5 font-semibold">Instant Settlement</p>
//     </div>
//   </div>
// )}
content = content.replace(/                      \{showBankQr && qrCodeDataUrl && \([\s\S]*?                      \}\)/, "");

fs.writeFileSync('src/components/InvoicePrintModal.tsx', content);
