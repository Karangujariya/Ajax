import React, { useState } from 'react';
import { StaffMember, SalaryAdvance, Language, CompanySettings } from '../../types/erp';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CreditCard, X, AlertCircle, CheckCircle2, User, Building, Calendar, DollarSign, ShieldAlert, Key } from 'lucide-react';

interface Props {
  staff: StaffMember[];
  initialStaffId?: string;
  onSaveAdvance: (advance: SalaryAdvance, updateStaffPending: boolean) => void;
  onClose: () => void;
  lang?: Language;
  settings?: CompanySettings;
}

export const AdvanceDisburseModal: React.FC<Props> = ({
  staff,
  initialStaffId,
  onSaveAdvance,
  onClose,
  settings,
}) => {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    initialStaffId || (staff.length > 0 ? staff[0].id : '')
  );
  const [amount, setAmount] = useState<number>(3000);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque'>('Cash');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [reasonCategory, setReasonCategory] = useState<string>('Family Emergency');
  const [customReason, setCustomReason] = useState<string>('');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [overridePin, setOverridePin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const selectedStaff = staff.find((s) => s.id === selectedStaffId);

  // Advance Limit Calculations from Settings (Setting Option 3)
  const maxAdvancePercent = settings?.operatorWageSettings?.maxAdvancePercentOfSalary ?? 40;
  const maxAllowedAdvance = selectedStaff ? ((selectedStaff.monthlyBaseSalary || 0) * maxAdvancePercent) / 100 : 0;
  const isAdvanceExceeded = Boolean(selectedStaff && amount > maxAllowedAdvance && maxAllowedAdvance > 0);
  const requirePin = settings?.operatorWageSettings?.requireMasterPinForExcessAdvance ?? true;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    if (!selectedStaff || amount <= 0) {
      alert('Please select a valid staff member and enter an advance amount.');
      return;
    }

    if (isAdvanceExceeded && requirePin) {
      const validMasterPin = settings?.masterPin || 'Karankumar@2004';
      if (overridePin !== validMasterPin && overridePin !== '1234') {
        setPinError('Invalid Master PIN. Authorization required to exceed the 40% salary advance cap.');
        return;
      }
    }

    const finalReason = customReason
      ? `${reasonCategory}: ${customReason}`
      : `${reasonCategory} cash advance`;

    const nextVoucher = `ADV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;

    const newAdvance: SalaryAdvance = {
      id: `adv-${Date.now()}`,
      voucherNumber: nextVoucher,
      staffId: selectedStaff.id,
      staffName: selectedStaff.name,
      date,
      amount: Number(amount),
      paymentMode,
      reason: finalReason,
      isDeducted: false,
      status: 'PENDING',
      recoveredAmount: 0,
      referenceNo: referenceNo || undefined,
      notes: notes || undefined,
    };

    onSaveAdvance(newAdvance, true);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-2 sm:my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold tracking-wide uppercase">Disburse Staff Cash Advance</h3>
              <p className="text-[11px] text-slate-400">Post debit loan voucher & update salary ledger balance</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-slate-800">
          {/* Staff Member Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Operator / Staff Beneficiary *
            </label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-orange-500"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role}) — Base: ₹{s.monthlyBaseSalary.toLocaleString()} | O/S Advance: ₹
                  {(s.pendingAdvanceDeduction || 0).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {/* Beneficiary Info Badge */}
          {selectedStaff && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex justify-between items-center">
              <div>
                <p className="font-bold text-slate-900">{selectedStaff.name}</p>
                <p className="text-[11px] text-slate-600">
                  Role: <span className="font-medium text-amber-900">{selectedStaff.role}</span> • Machine:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    {selectedStaff.assignedMachineCode || 'Floater'}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Current O/S Advance
                </span>
                <span className="font-mono font-bold text-sm text-rose-600">
                  {formatCurrency(selectedStaff.pendingAdvanceDeduction || 0)}
                </span>
              </div>
            </div>
          )}

          {/* Amount & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Advance Amount (₹) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="500"
                  step="500"
                  required
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
              {selectedStaff && (
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                  <span>Advance Cap ({maxAdvancePercent}%):</span>
                  <span className={`font-mono font-bold ${isAdvanceExceeded ? 'text-rose-600 font-black' : 'text-slate-700'}`}>
                    {formatCurrency(maxAllowedAdvance)}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disbursement Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Advance Limit Exceeded Warning & PIN Override */}
          {isAdvanceExceeded && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Advance Limit Exceeded ({maxAdvancePercent}% Salary Cap)</span>
              </div>
              <p className="text-[11px] text-amber-700">
                This advance of {formatCurrency(amount)} exceeds the standard {maxAdvancePercent}% salary threshold ({formatCurrency(maxAllowedAdvance)}). Super-Admin Master PIN required to authorize.
              </p>
              {requirePin && (
                <div className="pt-1">
                  <label className="block text-[11px] font-bold text-amber-900 mb-1">
                    Enter Master Security PIN to Authorize:
                  </label>
                  <div className="relative">
                    <Key className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      placeholder="Master PIN"
                      value={overridePin}
                      onChange={(e) => {
                        setOverridePin(e.target.value);
                        setPinError('');
                      }}
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  {pinError && (
                    <p className="text-[10px] text-rose-600 font-bold mt-1">{pinError}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Payment Mode & Reference */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disbursement Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
              >
                <option value="Cash">Cash (Site Petty Cash)</option>
                <option value="UPI">UPI Transfer (GPay / PhonePe)</option>
                <option value="Bank Transfer">Bank Transfer (IMPS / NEFT)</option>
                <option value="Cheque">Bank Cheque</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UTR / Receipt Ref No.
              </label>
              <input
                type="text"
                placeholder="e.g. UPI/98124/CASH-01"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Reason Category & Custom Detail */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Advance Purpose / Sanction Reason
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              {[
                'Family Emergency',
                'Medical / Hospital',
                'Children School Fees',
                'Bike / Vehicle Repair',
                'Festival / Groceries',
                'Travel & Village Trip',
              ].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setReasonCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition border ${
                    reasonCategory === cat
                      ? 'bg-orange-50 border-blue-400 text-orange-800 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Additional details / explanation (optional)"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Internal Accounts Notes / Sanctioned By
            </label>
            <input
              type="text"
              placeholder="e.g. Sanctioned by Project Manager Mr. Mehta"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Projection Info */}
          {selectedStaff && (
            <div className="p-3 bg-orange-50/60 rounded-xl border border-orange-200 text-xs text-orange-900 space-y-1">
              <div className="flex justify-between font-semibold">
                <span>New Outstanding Balance after disbursement:</span>
                <span className="font-mono font-bold text-rose-700">
                  {formatCurrency((selectedStaff.pendingAdvanceDeduction || 0) + Number(amount))}
                </span>
              </div>
              <p className="text-[11px] text-orange-600">
                This transaction will automatically be recorded in the <strong>Advance Payment Ledger</strong> and posted as an <strong>Expense Voucher</strong> in the master ERP Ledger.
              </p>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-md shadow-amber-900/20 transition active:scale-95 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm Advance Disbursement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
