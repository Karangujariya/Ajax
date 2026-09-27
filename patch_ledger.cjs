const fs = require('fs');
let content = fs.readFileSync('src/components/MasterLedger.tsx', 'utf-8');

// Remove the AI Scan input and label from the main header
// It looks like:
//             <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
//               <input ... id="ai-receipt-scan" ... />
//               <label htmlFor="ai-receipt-scan" ... >
//                 ...
//               </label>
//               <button onClick={handleOpenAdd} ... >
//                 <PlusCircle className="w-3.5 h-3.5" />
//                 <span>+ New Voucher</span>
//               </button>
//             </div>

content = content.replace(/              <input\n                type="file"\n                id="ai-receipt-scan"[\s\S]*?              <\/label>\n/g, "");

fs.writeFileSync('src/components/MasterLedger.tsx', content);
