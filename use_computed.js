import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

// Replace Mobile view Key Amount Row
const oldMobileKeyAmount = `                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block">
                          {isDebit ? (lang === 'gu' ? 'આવક (+ ડેબિટ)' : lang === 'hi' ? 'आय (+ डेबिट)' : 'INFLOW (+ DEBIT)') : (lang === 'gu' ? 'જાવક (- ક્રેડિટ)' : lang === 'hi' ? 'जावक (- क्रेडिट)' : 'OUTFLOW (- CREDIT)')}
                        </span>
                        <span
                          className={\`text-base font-black font-mono \${
                            isDebit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }\`}
                        >
                          {isDebit ? '+' : '-'} {formatCurrency(tx.amount)}
                        </span>
                      </div>`;

const newMobileKeyAmount = `                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      <div className="flex items-center gap-4">
                        {(tx as any).computedDebit > 0 && (
                          <div>
                            <span className="text-[10px] text-emerald-600/70 font-bold uppercase block">
                              INFLOW (+ DR)
                            </span>
                            <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                              + {formatCurrency((tx as any).computedDebit)}
                            </span>
                          </div>
                        )}
                        {(tx as any).computedCredit > 0 && (
                          <div>
                            <span className="text-[10px] text-rose-600/70 font-bold uppercase block">
                              OUTFLOW (- CR)
                            </span>
                            <span className="text-base font-black font-mono text-rose-600 dark:text-rose-400">
                              - {formatCurrency((tx as any).computedCredit)}
                            </span>
                          </div>
                        )}
                        {/* Fallback if 0 */}
                        {(tx as any).computedDebit === 0 && (tx as any).computedCredit === 0 && (
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase block">NET</span>
                            <span className="text-base font-black font-mono text-slate-500">0.00</span>
                          </div>
                        )}
                      </div>`;

code = code.replace(oldMobileKeyAmount, newMobileKeyAmount);

// Replace Table View Debits/Credits
const oldTableDebitsCredits = `                      {/* Debit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-emerald-700 whitespace-nowrap">
                        {isDebit ? formatCurrency(tx.amount) : '-'}
                      </td>

                      {/* Credit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-rose-700 whitespace-nowrap">
                        {!isDebit ? formatCurrency(tx.amount) : '-'}
                      </td>`;

const newTableDebitsCredits = `                      {/* Debit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-emerald-700 whitespace-nowrap">
                        {(tx as any).computedDebit > 0 ? formatCurrency((tx as any).computedDebit) : '-'}
                      </td>

                      {/* Credit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-rose-700 whitespace-nowrap">
                        {(tx as any).computedCredit > 0 ? formatCurrency((tx as any).computedCredit) : '-'}
                      </td>`;

code = code.replace(oldTableDebitsCredits, newTableDebitsCredits);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("Replaced references with computed values");
