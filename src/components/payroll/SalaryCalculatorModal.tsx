import React, { useState, useEffect } from 'react';
import { StaffMember, PayrollRecord, CompanySettings } from '../../types/erp';
import { formatCurrency } from '../../utils/formatters';
import {
  Calculator,
  X,
  CheckCircle2,
  Calendar,
  User,
  CreditCard,
  AlertCircle,
  HelpCircle,
  PlusCircle,
} from 'lucide-react';
import { VoucherUploadZone } from '../VoucherUploadZone';

interface Props {
  staff: StaffMember[];
  initialStaffId?: string;
  initialMonth?: string;
  existingRecord?: PayrollRecord;
  settings: CompanySettings;
  onSaveRecord: (record: PayrollRecord, advanceDeductionAmount: number) => void;
  onClose: () => void;
}

export const SalaryCalculatorModal: React.FC<Props> = ({
  staff,
  initialStaffId,
  initialMonth,
  existingRecord,
  settings,
  onSaveRecord,
  onClose,
}) => {
  const currentYearMonth = initialMonth || new Date().toISOString().slice(0, 7); // e.g. "2026-08"

  const [staffId, setStaffId] = useState<string>(
    existingRecord?.staffId || initialStaffId || (staff.length > 0 ? staff[0].id : '')
  );
  const [month, setMonth] = useState<string>(existingRecord?.month || currentYearMonth);
  const [totalDaysInMonth, setTotalDaysInMonth] = useState<number>(existingRecord?.totalDaysInMonth || 30);
  const [presentDays, setPresentDays] = useState<number>(existingRecord?.presentDays ?? 28);
  const [baseSalary, setBaseSalary] = useState<number>(existingRecord?.baseSalary || 28000);
  const [overtimeHours, setOvertimeHours] = useState<number>(existingRecord?.overtimeHours || 0);
  const [overtimeRate, setOvertimeRate] = useState<number>(existingRecord?.overtimeHourlyRate || 150);
  const [foodBatta, setFoodBatta] = useState<number>(existingRecord?.foodBattaAllowance || 0);
  const [specialAllowance, setSpecialAllowance] = useState<number>(existingRecord?.specialAllowance || 0);
  const [bonus, setBonus] = useState<number>(existingRecord?.bonusAmount || 0);
  const [advanceDeduction, setAdvanceDeduction] = useState<number>(existingRecord?.advanceDeducted || 0);
  const [taxDeduction, setTaxDeduction] = useState<number>(existingRecord?.taxDeduction || 0);
  const [otherDeductions, setOtherDeductions] = useState<number>(existingRecord?.otherDeductions || 0);
  const [paymentStatus, setPaymentStatus] = useState<'PAID' | 'UNPAID' | 'PARTIAL'>(
    (existingRecord?.paymentStatus as any) === 'PAID' ? 'PAID' : (existingRecord?.paymentStatus as any) === 'PARTIAL' ? 'PARTIAL' : 'UNPAID'
  );
  const [paymentMode, setPaymentMode] = useState<'Bank Transfer (NEFT/RTGS)' | 'Cash' | 'UPI' | 'Cheque'>(
    (existingRecord?.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)'
  );
  const [paymentRef, setPaymentRef] = useState<string>(existingRecord?.paymentRef || '');
  const [remarks, setRemarks] = useState<string>(existingRecord?.remarks || '');
  const [voucherUrl, setVoucherUrl] = useState<string | undefined>(existingRecord?.voucherUrl);
  const [voucherName, setVoucherName] = useState<string | undefined>(existingRecord?.voucherName);
  const [voucherType, setVoucherType] = useState<string | undefined>(existingRecord?.voucherType);
  const [voucherSize, setVoucherSize] = useState<number | undefined>(existingRecord?.voucherSize);

  const selectedStaff = staff.find((s) => s.id === staffId);

  // When staff changes, auto-fill base salary, OT rate, and default pending advance
  useEffect(() => {
    if (selectedStaff && !existingRecord) {
      setBaseSalary(selectedStaff.monthlyBaseSalary);
      setOvertimeRate(selectedStaff.overtimeHourlyRate || selectedStaff.dailyOvertimeRate || 150);
      // Auto recommend advance deduction up to pending amount
      setAdvanceDeduction(selectedStaff.pendingAdvanceDeduction || 0);
      setFoodBatta(presentDays * 50); // standard site batta helper default
    }
  }, [staffId, selectedStaff, existingRecord]);

  // Derived calculations
  const dailyRate = totalDaysInMonth > 0 ? baseSalary / totalDaysInMonth : 0;
  const absentDays = Math.max(0, totalDaysInMonth - presentDays);
  const earnedBasicWage = Math.round(dailyRate * presentDays);
  const overtimePay = Math.round(overtimeHours * overtimeRate);
  const grossSalary = earnedBasicWage + overtimePay + foodBatta + specialAllowance + bonus;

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

  const totalDeductions = advanceDeduction + taxDeduction + otherDeductions;
  const netPayable = Math.max(0, grossSalary - totalDeductions);

  // Format month name for display e.g. "August 2026"
  const monthDate = new Date(`${month}-01`);
  const salaryPeriodFormatted = isNaN(monthDate.getTime())
    ? month
    : monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) return;

    const slipNum =
      existingRecord?.slipNumber ||
      `SLIP-${month.replace('-', '')}-${selectedStaff.id.slice(-3)}`;

    const newRecord: PayrollRecord = {
      id: existingRecord?.id || `pay-${month}-${selectedStaff.id}-${Date.now().toString().slice(-4)}`,
      slipNumber: slipNum,
      staffId: selectedStaff.id,
      staffName: selectedStaff.name,
      staffRole: selectedStaff.role,
      month,
      salaryPeriod: salaryPeriodFormatted,
      baseSalary: Number(baseSalary),
      dailyRate: Math.round(dailyRate * 100) / 100,
      totalDaysInMonth: Number(totalDaysInMonth),
      presentDays: Number(presentDays),
      absentDays,
      earnedBasicWage,
      overtimeHours: Number(overtimeHours),
      overtimeHourlyRate: Number(overtimeRate),
      overtimePay,
      foodBattaAllowance: Number(foodBatta),
      specialAllowance: Number(specialAllowance),
      bonusAmount: Number(bonus),
      grossSalary,
      advanceDeducted: Number(advanceDeduction),
      otherDeductions: Number(otherDeductions),
      totalDeductions,
      netSalaryPaid: netPayable,
      paymentStatus,
      paymentDate:
        paymentStatus === 'PAID'
          ? existingRecord?.paymentDate || new Date().toISOString().split('T')[0]
          : undefined,
      paymentMode,
      paymentRef: paymentRef || undefined,
      bankAccountNo: selectedStaff.bankAccountNo,
      bankIfsc: selectedStaff.bankIfsc,
      bankName: selectedStaff.bankName,
      remarks: remarks || `Computed for ${salaryPeriodFormatted}`,
      voucherUrl,
      voucherName,
      voucherType,
      voucherSize,
    };

    onSaveRecord(newRecord, advanceDeduction);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-2 sm:my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider">
                {existingRecord ? 'Edit / Recalculate Monthly Salary' : 'Systematic Monthly Wage Calculator'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Attendance, Overtime, Food Batta & Advance Recovery Engine
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-slate-800 max-h-[85vh] overflow-y-auto">
          {/* Staff & Month Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Staff / Operator *
              </label>
              <select
                value={staffId}
                disabled={!!existingRecord}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-orange-500 disabled:opacity-70"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role}) — Base: ₹{s.monthlyBaseSalary.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Salary Month & Year *
              </label>
              <input
                type="month"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Beneficiary Quick Badge */}
          {selectedStaff && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-wrap justify-between items-center gap-2">
              <div>
                <span className="font-bold text-slate-900">{selectedStaff.name}</span> •{' '}
                <span className="text-slate-600 font-medium">{selectedStaff.role}</span> • Machine:{' '}
                <span className="font-mono font-bold text-orange-600">{selectedStaff.assignedMachineCode || 'Floater'}</span>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-slate-500">
                  Base: <strong>{formatCurrency(selectedStaff.monthlyBaseSalary)}</strong>
                </span>
                <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  Pending Advance: <strong>{formatCurrency(selectedStaff.pendingAdvanceDeduction || 0)}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Section 1: Attendance & Base Wage */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-orange-800 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-orange-500" />
              1. Attendance & Base Salary Computation
            </h4>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Monthly Base Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Month Days
                </label>
                <input
                  type="number"
                  min="28"
                  max="31"
                  required
                  value={totalDaysInMonth}
                  onChange={(e) => setTotalDaysInMonth(parseInt(e.target.value) || 30)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Days Present (Worked) *
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalDaysInMonth}
                  required
                  value={presentDays}
                  onChange={(e) => setPresentDays(parseInt(e.target.value) || 0)}
                  className="w-full bg-white border border-blue-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-blue-950 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-orange-50 border border-orange-200 text-xs flex justify-between items-center text-orange-900">
              <span>
                Earned Wage: <strong>{presentDays} days</strong> @ {formatCurrency(dailyRate)}/day
                (Absent: {absentDays}d)
              </span>
              <span className="font-mono font-extrabold text-sm">{formatCurrency(earnedBasicWage)}</span>
            </div>
          </div>

          {/* Section 2: Overtime & Allowances */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
              2. Overtime & Site Allowances
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  OT Hours Worked
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  OT Rate (₹/Hr)
                </label>
                <input
                  type="number"
                  min="0"
                  value={overtimeRate}
                  onChange={(e) => setOvertimeRate(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Food / Batta (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={foodBatta}
                  onChange={(e) => setFoodBatta(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Shift Bonus (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={bonus}
                  onChange={(e) => setBonus(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs flex justify-between items-center text-emerald-900 font-bold">
              <span>Total Gross Wages (Earned + OT + Batta + Bonus):</span>
              <span className="font-mono text-sm">{formatCurrency(grossSalary)}</span>
            </div>
          </div>

          {/* Section 3: Deductions & Advance Recovery */}
          <div className="border border-slate-200 rounded-xl p-4 bg-rose-50/40 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-rose-600" />
              3. Advance Cash Recovery & Deductions
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Advance Cash to Deduct (₹) *
                  </label>
                  {selectedStaff && selectedStaff.pendingAdvanceDeduction ? (
                    <button
                      type="button"
                      onClick={() => setAdvanceDeduction(selectedStaff.pendingAdvanceDeduction || 0)}
                      className="text-[10px] text-orange-600 hover:underline font-bold"
                    >
                      Deduct Full (₹{selectedStaff.pendingAdvanceDeduction})
                    </button>
                  ) : null}
                </div>
                <input
                  type="number"
                  min="0"
                  value={advanceDeduction}
                  onChange={(e) => setAdvanceDeduction(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-rose-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-rose-700 focus:outline-none focus:border-rose-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Available O/S advance: {formatCurrency(selectedStaff?.pendingAdvanceDeduction || 0)}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Other Deductions (Penalty / Damage / TDS) (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={otherDeductions}
                  onChange={(e) => setOtherDeductions(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Live Net Salary Summary Highlight */}
          <div className="p-4 rounded-xl bg-slate-900 text-white flex justify-between items-center shadow-lg">
            <div>
              <span className="text-[10px] uppercase tracking-wider font-bold text-blue-400 block">
                Calculated Net Payable Wage
              </span>
              <div className="text-xs text-slate-300 mt-0.5">
                Gross ({formatCurrency(grossSalary)}) - Deductions ({formatCurrency(totalDeductions)})
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black font-mono text-emerald-400">
                {formatCurrency(netPayable)}
              </span>
            </div>
          </div>

          {/* Section 4: Settlement & Payment Details */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              4. Payment Method & Status
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                >
                  <option value="UNPAID">UNPAID (Pending Month End)</option>
                  <option value="PAID">PAID (Disbursed & Settle Ledger)</option>
                  <option value="PARTIAL">PARTIAL PAYMENT</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                >
                  <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                  <option value="Cash">Cash (Site Petty Cash)</option>
                  <option value="UPI">UPI (GPay / PhonePe)</option>
                  <option value="Cheque">Bank Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  UTR / Reference Ref No.
                </label>
                <input
                  type="text"
                  placeholder="e.g. NEFT-SBI-49102"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Remarks / Voucher Notes
              </label>
              <input
                type="text"
                placeholder="e.g. Cleared with full night shift overtime & batta."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 mb-4"
              />
            </div>
            
            {/* Voucher Upload Zone */}
            <div className="pt-2 border-t border-slate-100">
              <VoucherUploadZone
                voucherUrl={voucherUrl}
                voucherName={voucherName}
                voucherType={voucherType}
                voucherSize={voucherSize}
                onVoucherChange={(data) => {
                  setVoucherUrl(data.voucherUrl);
                  setVoucherName(data.voucherName);
                  setVoucherType(data.voucherType);
                  setVoucherSize(data.voucherSize);
                }}
                label="Upload Salary Transfer Receipt / Voucher Proof"
                subLabel="Attach bank transfer screenshot, signed physical voucher, or NEFT/RTGS PDF"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20 transition active:scale-95 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {existingRecord ? 'Save Salary Updates' : 'Save & Generate Payslip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
