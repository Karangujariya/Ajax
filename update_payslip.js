import fs from 'fs';

let code = fs.readFileSync('src/components/payroll/PayslipModal.tsx', 'utf8');

const targetStr = `                      <div className="flex justify-between text-slate-800 font-medium">
                        <span>{effectiveLang === 'gu' ? 'અન્ય કાપ / દંડ:' : 'Other Deductions / Fines:'}</span>
                        <span className="font-mono text-slate-700 font-bold">-{formatCurrency(record.otherDeductions || 0, effectiveLang)}</span>
                      </div>
                      <div className="flex justify-between font-black text-slate-950 border-t-2 border-slate-950 pt-1.5 bg-slate-100 px-2 py-1 rounded mt-4" style={{ backgroundColor: '#f1f5f9' }}>
                        <span>{effectiveLang === 'gu' ? 'કુલ કાપ:' : 'Total Deductions:'}</span>
                        <span className="font-mono text-rose-900 text-xs sm:text-sm">-{formatCurrency((record.advanceDeducted || 0) + (record.otherDeductions || 0), effectiveLang)}</span>
                      </div>`;

const newStr = `                      <div className="flex justify-between text-slate-800 font-medium">
                        <span>{effectiveLang === 'gu' ? 'અન્ય કાપ / દંડ:' : 'Other Deductions / Fines:'}</span>
                        <span className="font-mono text-slate-700 font-bold">-{formatCurrency(record.otherDeductions || 0, effectiveLang)}</span>
                      </div>
                      {(record.taxDeduction || 0) > 0 && (
                        <div className="flex justify-between text-slate-800 font-medium">
                          <span>{effectiveLang === 'gu' ? 'વ્યાવસાયિક વેરો / ટેક્સ:' : 'Tax (PT / IT):'}</span>
                          <span className="font-mono text-slate-700 font-bold">-{formatCurrency(record.taxDeduction || 0, effectiveLang)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-black text-slate-950 border-t-2 border-slate-950 pt-1.5 bg-slate-100 px-2 py-1 rounded mt-4" style={{ backgroundColor: '#f1f5f9' }}>
                        <span>{effectiveLang === 'gu' ? 'કુલ કાપ:' : 'Total Deductions:'}</span>
                        <span className="font-mono text-rose-900 text-xs sm:text-sm">-{formatCurrency((record.advanceDeducted || 0) + (record.otherDeductions || 0) + (record.taxDeduction || 0), effectiveLang)}</span>
                      </div>`;

code = code.replace(targetStr, newStr);
fs.writeFileSync('src/components/payroll/PayslipModal.tsx', code);
console.log('Payslip updated');
