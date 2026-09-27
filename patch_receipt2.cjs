const fs = require('fs');
let content = fs.readFileSync('src/components/PaymentReceiptModal.tsx', 'utf-8');

// Replace the grid container
content = content.replace(/                \{\/\* Verification QR Code & Real-Time Settlement Coordinates \*\/\}\n                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border border-slate-300 rounded p-2.5 bg-slate-50 items-center" style=\{\{ backgroundColor: '#f8fafc' \}\}>\n                  \n                  \{\/\* QR Code \*\/\}\n                  <div className="flex items-center gap-2">\n[\s\S]*?                  <\/div>\n\n                  \{\/\* Bank Coordinates \*\/\}\n                  <div className="sm:col-span-2 sm:border-l sm:border-slate-300 sm:pl-3 text-xs text-slate-800 space-y-0.5">/g, `                {/* Real-Time Settlement Coordinates */}
                <div className="border border-slate-300 rounded p-2.5 bg-slate-50 items-center" style={{ backgroundColor: '#f8fafc' }}>
                  {/* Bank Coordinates */}
                  <div className="text-xs text-slate-800 space-y-0.5">`);

fs.writeFileSync('src/components/PaymentReceiptModal.tsx', content);
