import React, { useRef } from 'react';
import { PayrollRecord, StaffMember, CompanySettings } from '../../types/erp';
import {
  formatCurrency,
  formatDate,
  numberToWordsIndian,
  createWhatsAppDetailedPayslipLink,
} from '../../utils/formatters';
import {
  Printer,
  Share2,
  X,
  Building2,
  CheckCircle2,
  Clock,
  User,
  CreditCard,
  FileSpreadsheet,
} from 'lucide-react';

interface Props {
  record: PayrollRecord;
  staffMember?: StaffMember;
  settings: CompanySettings;
  onClose: () => void;
  onToggleStatus?: (id: string) => void;
}

export const PayslipModal: React.FC<Props> = ({
  record,
  staffMember,
  settings,
  onClose,
  onToggleStatus,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const netPayableWords = numberToWordsIndian(record.netSalaryPaid);
  const isPaid = (record.paymentStatus || '').toUpperCase() === 'PAID';

  const whatsappUrl = createWhatsAppDetailedPayslipLink(
    staffMember?.phone || '9825012345',
    record.staffName,
    record.salaryPeriod || record.month,
    record.baseSalary,
    record.earnedBasicWage || record.baseSalary,
    record.overtimePay || 0,
    record.foodBattaAllowance || 0,
    record.advanceDeducted || 0,
    record.netSalaryPaid,
    record.paymentStatus,
    settings.companyName
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-auto print:border-none print:shadow-none print:w-full print:max-w-none">
        {/* Modal Action Bar (Hidden during Print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-sm font-bold tracking-wide">OFFICIAL SALARY PAYSLIP</h3>
              <p className="text-[11px] text-slate-400">
                {record.slipNumber || `SLIP-${record.month}-${record.staffId.slice(-3)}`} • {record.salaryPeriod || record.month}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleStatus && (
              <button
                type="button"
                onClick={() => onToggleStatus(record.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  isPaid
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30'
                }`}
              >
                {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                {isPaid ? 'Status: PAID' : 'Mark as PAID'}
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp
            </a>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-900/30 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Container */}
        <div ref={printRef} className="p-6 sm:p-8 bg-white text-slate-900 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-slate-800 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                  AR
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {settings.companyName || 'ARGO 4000 INFRASTRUCTURE & FLEET ERP'}
                  </h1>
                  <p className="text-xs text-slate-600 font-medium">
                    Self-Loading Transit Mixers & Heavy Earthmoving Equipment Fleet Operations
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {settings.address || 'Plot 48, GIDC Industrial Estate, Phase 2, Ahmedabad, Gujarat - 382445'}
              </p>
              <div className="flex flex-wrap gap-4 text-xs font-mono text-slate-600 mt-1">
                <span>GSTIN: <strong>{settings.gstin || '24AAACL0123L1Z2'}</strong></span>
                <span>PAN: <strong>{settings.panNumber || 'AAACL0123L'}</strong></span>
                <span>Phone: <strong>{settings.phone || '+91 98795 00112'}</strong></span>
              </div>
            </div>

            <div className="text-right sm:self-center bg-slate-50 p-3.5 rounded-xl border border-slate-200 min-w-[200px]">
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-700 block mb-0.5">
                SALARY PAY VOUCHER
              </span>
              <div className="text-sm font-mono font-bold text-slate-900">
                {record.slipNumber || `PS-${record.month}-${record.staffId.slice(-3)}`}
              </div>
              <div className="text-xs font-semibold text-slate-600 mt-1">
                Period: <span className="text-blue-700 font-bold">{record.salaryPeriod || record.month}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Generated: {formatDate(record.paymentDate || new Date().toISOString())}
              </div>
            </div>
          </div>

          {/* Employee & Deployment Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <span className="text-slate-500">Employee Name:</span>
                <span className="font-bold text-slate-900 text-sm">{record.staffName}</span>
              </div>
              <div>
                <span className="text-slate-500">Designation / Role:</span>{' '}
                <span className="font-semibold text-slate-800">{record.staffRole || staffMember?.role || 'Machine Operator'}</span>
              </div>
              <div>
                <span className="text-slate-500">Assigned Machine:</span>{' '}
                <span className="font-mono font-bold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                  {staffMember?.assignedMachineCode || 'Fleet Asset Floater'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Phone:</span>{' '}
                <span className="font-medium text-slate-700">{staffMember?.phone || 'N/A'}</span>
              </div>
            </div>

            <div className="space-y-1.5 sm:border-l sm:border-slate-200 sm:pl-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span className="text-slate-500">Bank Name:</span>
                <span className="font-semibold text-slate-800">{record.bankName || staffMember?.bankName || 'State Bank of India'}</span>
              </div>
              <div>
                <span className="text-slate-500">Bank Account No:</span>{' '}
                <span className="font-mono font-bold text-slate-900">
                  {record.bankAccountNo || staffMember?.bankAccountNo || '•••• •••• 4567'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">IFSC Code:</span>{' '}
                <span className="font-mono font-bold text-slate-700">
                  {record.bankIfsc || staffMember?.bankIfsc || 'SBIN0001234'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Attendance / Days:</span>{' '}
                <span className="font-bold text-slate-800">
                  {record.presentDays} Days Present (of {record.totalDaysInMonth || 30} Days)
                </span>
              </div>
            </div>
          </div>

          {/* Earnings & Deductions Dual Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Earnings Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 flex justify-between items-center">
                <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                  1. Wage Earnings (A)
                </span>
                <span className="text-xs font-bold text-emerald-800">Amount (₹)</span>
              </div>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="py-2.5 px-4 font-medium">Monthly Base Rate</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                      {formatCurrency(record.baseSalary)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-medium">
                      Earned Basic Wage ({record.presentDays}d @ {formatCurrency(record.dailyRate || record.baseSalary / 30)}/d)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                      {formatCurrency(record.earnedBasicWage || record.baseSalary)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium">
                      Overtime Wages ({record.overtimeHours || 0} Hours @ {formatCurrency(record.overtimeHourlyRate || 150)}/hr)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700">
                      +{formatCurrency(record.overtimePay || 0)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-medium">Site Food / Batta Allowance</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700">
                      +{formatCurrency(record.foodBattaAllowance || 0)}
                    </td>
                  </tr>
                  {record.specialAllowance ? (
                    <tr>
                      <td className="py-2.5 px-4 font-medium">Special Site / Hard Duty Allowance</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700">
                        +{formatCurrency(record.specialAllowance)}
                      </td>
                    </tr>
                  ) : null}
                  {record.bonusAmount ? (
                    <tr className="bg-slate-50/50">
                      <td className="py-2.5 px-4 font-medium">Performance / Shift Bonus</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700">
                        +{formatCurrency(record.bonusAmount)}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
                <tfoot>
                  <tr className="bg-emerald-100/70 border-t border-emerald-300 font-bold text-emerald-950 text-xs">
                    <td className="py-2.5 px-4">TOTAL GROSS EARNINGS (A)</td>
                    <td className="py-2.5 px-4 text-right font-mono text-sm">
                      {formatCurrency(
                        record.grossSalary ||
                          (record.earnedBasicWage || record.baseSalary) +
                            (record.overtimePay || 0) +
                            (record.foodBattaAllowance || 0) +
                            (record.specialAllowance || 0) +
                            (record.bonusAmount || 0)
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Deductions Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between">
              <div>
                <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex justify-between items-center">
                  <span className="text-xs font-bold text-rose-900 uppercase tracking-wider">
                    2. Deductions & Recoveries (B)
                  </span>
                  <span className="text-xs font-bold text-rose-800">Amount (₹)</span>
                </div>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-2.5 px-4 font-medium">
                        Advance Cash Recovered (Vouchers)
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-700">
                        -{formatCurrency(record.advanceDeducted || 0)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/50">
                      <td className="py-2.5 px-4 font-medium">Other Deductions / Loss Recovery / TDS</td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                        -{formatCurrency(record.otherDeductions || 0)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-slate-500 italic">
                        Remaining Pending Advance Balance
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-medium text-slate-600">
                        {formatCurrency(staffMember?.pendingAdvanceDeduction || 0)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-rose-100/70 border-t border-rose-300 px-4 py-2.5 flex justify-between items-center font-bold text-rose-950 text-xs">
                <span>TOTAL DEDUCTIONS (B)</span>
                <span className="font-mono text-sm text-right">
                  -{formatCurrency((record.advanceDeducted || 0) + (record.otherDeductions || 0))}
                </span>
              </div>
            </div>
          </div>

          {/* Net Wage Disbursed Summary Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-md">
            <div>
              <span className="text-[11px] font-bold tracking-wider uppercase text-blue-400 block mb-1">
                NET SALARY DISBURSED (A - B)
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-emerald-400">
                {formatCurrency(record.netSalaryPaid)}
              </div>
              <p className="text-xs text-slate-300 mt-1 italic">
                In Words: <strong className="text-white font-medium">{netPayableWords}</strong>
              </p>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 p-3.5 rounded-xl text-xs space-y-1 min-w-[220px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Status:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                    isPaid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {record.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Mode:</span>
                <span className="font-medium text-slate-200">{record.paymentMode || 'Bank Transfer (NEFT/RTGS)'}</span>
              </div>
              {record.paymentRef && (
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400">Txn / UTR Ref:</span>
                  <span className="text-blue-300 font-bold">{record.paymentRef}</span>
                </div>
              )}
            </div>
          </div>

          {/* Remarks */}
          {record.remarks && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
              <strong className="text-slate-900">Notes / Remarks:</strong> {record.remarks}
            </div>
          )}

          {/* Signatures & Authorization */}
          <div className="pt-8 border-t border-slate-300 grid grid-cols-2 gap-8 text-center text-xs">
            <div className="space-y-8">
              <div className="h-10 border-b border-dashed border-slate-400 mx-6"></div>
              <div>
                <p className="font-bold text-slate-900">Employee Signature / Thumb Impression</p>
                <p className="text-[11px] text-slate-500">{record.staffName}</p>
              </div>
            </div>

            <div className="space-y-8">
              <div className="h-10 border-b border-dashed border-slate-400 mx-6 flex items-end justify-center">
                <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  DIGITALLY VERIFIED ACCOUNTS
                </span>
              </div>
              <div>
                <p className="font-bold text-slate-900">Authorized Accounts Signatory</p>
                <p className="text-[11px] text-slate-500">{settings.companyName || 'ARGO 4000 Fleet Management'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
