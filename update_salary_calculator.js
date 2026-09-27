import fs from 'fs';

let code = fs.readFileSync('src/components/payroll/SalaryCalculatorModal.tsx', 'utf8');

// 1. Add taxDeduction state
const stateReplacement = `  const [advanceDeduction, setAdvanceDeduction] = useState<number>(existingRecord?.advanceDeducted || 0);
  const [taxDeduction, setTaxDeduction] = useState<number>(existingRecord?.taxDeduction || 0);
  const [otherDeductions, setOtherDeductions] = useState<number>(existingRecord?.otherDeductions || 0);`;

code = code.replace(`  const [advanceDeduction, setAdvanceDeduction] = useState<number>(existingRecord?.advanceDeducted || 0);
  const [otherDeductions, setOtherDeductions] = useState<number>(existingRecord?.otherDeductions || 0);`, stateReplacement);


// 2. Adjust totalDeductions
const totalDeductionsReplacement = `  const grossSalary = earnedBasicWage + overtimePay + foodBatta + specialAllowance + bonus;

  // Auto-calculate tax based on gross salary if not editing an existing record, or if taxSlabs exist
  useEffect(() => {
    if (!existingRecord && settings.taxSlabs && settings.taxSlabs.length > 0) {
      let applicableTax = 0;
      for (const slab of settings.taxSlabs) {
        if (grossSalary >= slab.minSalary && (slab.maxSalary === null || grossSalary <= slab.maxSalary)) {
          applicableTax = slab.isPercentage ? Math.round(grossSalary * (slab.deductionAmount / 100)) : slab.deductionAmount;
          // Continue loop or break based on how slabs are structured. Assuming mutually exclusive slabs.
          break;
        }
      }
      setTaxDeduction(applicableTax);
    }
  }, [grossSalary, settings.taxSlabs, existingRecord]);

  const totalDeductions = advanceDeduction + taxDeduction + otherDeductions;`;

code = code.replace(`  const grossSalary = earnedBasicWage + overtimePay + foodBatta + specialAllowance + bonus;
  const totalDeductions = advanceDeduction + otherDeductions;`, totalDeductionsReplacement);


// 3. Include taxDeduction in record payload
const payloadReplacement = `      grossSalary,
      advanceDeducted: advanceDeduction,
      taxDeduction,
      otherDeductions,
      totalDeductions,`;

code = code.replace(`      grossSalary,
      advanceDeducted: advanceDeduction,
      otherDeductions,
      totalDeductions,`, payloadReplacement);


// 4. UI addition for Tax Deduction
const uiReplacement = `                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Advance Deducted
                  </label>
                  <input
                    type="number"
                    value={advanceDeduction}
                    onChange={(e) => setAdvanceDeduction(Number(e.target.value))}
                    className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700 font-bold focus:outline-none focus:border-red-500"
                  />
                  {selectedStaff && selectedStaff.pendingAdvanceDeduction > 0 && (
                    <p className="text-[10px] text-red-500 mt-1">Pending: {formatCurrency(selectedStaff.pendingAdvanceDeduction)}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Tax Deducted (PT/IT)
                  </label>
                  <input
                    type="number"
                    value={taxDeduction}
                    onChange={(e) => setTaxDeduction(Number(e.target.value))}
                    className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700 font-bold focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Other Deductions
                  </label>
                  <input
                    type="number"
                    value={otherDeductions}
                    onChange={(e) => setOtherDeductions(Number(e.target.value))}
                    className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700 font-bold focus:outline-none focus:border-red-500"
                  />
                </div>`;

code = code.replace(`                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Advance Deducted
                  </label>
                  <input
                    type="number"
                    value={advanceDeduction}
                    onChange={(e) => setAdvanceDeduction(Number(e.target.value))}
                    className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700 font-bold focus:outline-none focus:border-red-500"
                  />
                  {selectedStaff && selectedStaff.pendingAdvanceDeduction > 0 && (
                    <p className="text-[10px] text-red-500 mt-1">Pending: {formatCurrency(selectedStaff.pendingAdvanceDeduction)}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Other Deductions
                  </label>
                  <input
                    type="number"
                    value={otherDeductions}
                    onChange={(e) => setOtherDeductions(Number(e.target.value))}
                    className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700 font-bold focus:outline-none focus:border-red-500"
                  />
                </div>`, uiReplacement);

fs.writeFileSync('src/components/payroll/SalaryCalculatorModal.tsx', code);
console.log('SalaryCalculatorModal updated');
