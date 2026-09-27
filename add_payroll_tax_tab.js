import fs from 'fs';

let code = fs.readFileSync('src/components/SecurityBrandingModal.tsx', 'utf8');

const insertion = `
            {activeTab === 'payroll' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500/10 rounded-xl flex items-center justify-center border border-orange-500/20">
                    <FileSpreadsheet className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Tax Deductions & Slabs</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Configure global Professional Tax or Basic Income Tax auto-deductions.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-orange-500">
                    Active Salary Tax Slabs
                  </h4>
                  {(formData.taxSlabs || []).map((slab, idx) => (
                    <div key={slab.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3">
                      <div className="flex-1 grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Salary (₹)</label>
                          <input type="number" value={slab.minSalary} onChange={(e) => {
                            const newSlabs = [...(formData.taxSlabs || [])];
                            newSlabs[idx].minSalary = Number(e.target.value);
                            setFormData({...formData, taxSlabs: newSlabs});
                          }} className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max Salary (₹)</label>
                          <input type="number" value={slab.maxSalary || ''} placeholder="Infinity" onChange={(e) => {
                            const newSlabs = [...(formData.taxSlabs || [])];
                            newSlabs[idx].maxSalary = e.target.value ? Number(e.target.value) : null;
                            setFormData({...formData, taxSlabs: newSlabs});
                          }} className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Deduction Amt (₹)</label>
                          <input type="number" value={slab.deductionAmount} onChange={(e) => {
                            const newSlabs = [...(formData.taxSlabs || [])];
                            newSlabs[idx].deductionAmount = Number(e.target.value);
                            setFormData({...formData, taxSlabs: newSlabs});
                          }} className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-red-500" />
                        </div>
                      </div>
                      <button onClick={() => {
                        const newSlabs = [...(formData.taxSlabs || [])];
                        newSlabs.splice(idx, 1);
                        setFormData({...formData, taxSlabs: newSlabs});
                      }} className="w-8 h-8 flex items-center justify-center bg-red-50 dark:bg-red-500/10 text-red-500 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button onClick={() => {
                    const newSlabs = [...(formData.taxSlabs || []), { id: Date.now().toString(), minSalary: 0, maxSalary: null, deductionAmount: 0, isPercentage: false }];
                    setFormData({...formData, taxSlabs: newSlabs});
                  }} className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 font-bold text-xs rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-900 transition">
                    <PlusCircle className="w-4 h-4" />
                    <span>Add Tax Slab</span>
                  </button>
                </div>
              </div>
            )}
`;

code = code.replace("            )}", "            )}\n" + insertion);

fs.writeFileSync('src/components/SecurityBrandingModal.tsx', code);
console.log('Payroll tax tab added');
