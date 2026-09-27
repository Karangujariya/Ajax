import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const mobileTarget = "{tx.narration && (";
const mobileInsert = `{tx.lineItems && tx.lineItems.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">Detailed Line Items</span>
                          <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                            {tx.lineItems.map((item, i) => (
                              <div key={item.id} className="flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-700 dark:text-slate-300">{i+1}. {item.description}</span>
                                <span className={\`font-mono font-bold \${item.type === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}\`}>{item.type === 'CREDIT' ? '+' : '-'} {formatCurrency(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}`;

// The first occurrence of tx.narration && ( is in mobile view. 
// The second is in desktop view.

let parts = code.split(mobileTarget);
if (parts.length === 3) {
  code = parts[0] + mobileInsert + "\n                      " + mobileTarget + parts[1] + 
         mobileInsert.replace('bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2', 'mt-1 space-y-1')
                     .replace('flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0', 'flex items-center justify-between text-[10px] font-medium')
         + "\n                        " + mobileTarget + parts[2];
  fs.writeFileSync('src/components/MasterLedger.tsx', code);
  console.log("Patched rendering successfully.");
} else {
  console.log("Could not find the exact targets. Parts length: " + parts.length);
}
