import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const oldPrintTds = `                        <td className="p-2 text-right font-mono font-bold text-emerald-700">
                          {tx.type === 'INCOME' ? formatCurrency(tx.amount) : '-'}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-rose-700">
                          {tx.type !== 'INCOME' ? formatCurrency(tx.amount) : '-'}
                        </td>`;

const newPrintTds = `                        <td className="p-2 text-right font-mono font-bold text-emerald-700">
                          {(tx as any).computedDebit > 0 ? formatCurrency((tx as any).computedDebit) : '-'}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-rose-700">
                          {(tx as any).computedCredit > 0 ? formatCurrency((tx as any).computedCredit) : '-'}
                        </td>`;

code = code.replace(oldPrintTds, newPrintTds);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("Print section fixed.");
