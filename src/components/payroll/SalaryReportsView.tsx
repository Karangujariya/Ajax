import React, { useState, useMemo } from 'react';
import { PrintableCompanyLogo } from '../PrintableCompanyLogo';
import { StaffMember, PayrollRecord, SalaryAdvance, CompanySettings, Language } from '../../types/erp';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  FileSpreadsheet,
  Building2,
  Printer,
  Download,
  Calendar,
  CreditCard,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
} from 'lucide-react';

interface Props {
  staff: StaffMember[];
  payroll: PayrollRecord[];
  advances: SalaryAdvance[];
  settings: CompanySettings;
  lang?: Language;
}

export const SalaryReportsView: React.FC<Props> = ({
  staff,
  payroll,
  advances,
  settings,
}) => {
  const [selectedReport, setSelectedReport] = useState<
    'master_register' | 'bank_neft' | 'advance_audit'
  >('master_register');

  const [selectedMonth, setSelectedMonth] = useState<string>('2026-08');
  const [copySuccess, setCopySuccess] = useState(false);

  // Available unique months
  const availableMonths = useMemo(() => {
    const months = Array.from(new Set(payroll.map((p) => p.month).filter(Boolean)));
    if (!months.includes('2026-08')) months.push('2026-08');
    if (!months.includes('2026-07')) months.push('2026-07');
    months.sort((a, b) => b.localeCompare(a));
    return months;
  }, [payroll]);

  // Filtered Payroll for selected month
  const monthPayroll = useMemo(() => {
    return payroll.filter((p) => p.month === selectedMonth);
  }, [payroll, selectedMonth]);

  // Master Payroll Totals
  const masterTotals = useMemo(() => {
    return monthPayroll.reduce(
      (acc, p) => {
        acc.baseSalary += p.baseSalary || 0;
        acc.earnedWage += p.earnedBasicWage || p.baseSalary || 0;
        acc.overtime += p.overtimePay || 0;
        acc.foodBatta += p.foodBattaAllowance || 0;
        acc.bonus += p.bonusAmount || 0;
        acc.grossSalary += p.grossSalary || p.baseSalary || 0;
        acc.advanceDeductions += p.advanceDeducted || 0;
        acc.otherDeductions += p.otherDeductions || 0;
        acc.netPayable += p.netSalaryPaid || 0;
        return acc;
      },
      {
        baseSalary: 0,
        earnedWage: 0,
        overtime: 0,
        foodBatta: 0,
        bonus: 0,
        grossSalary: 0,
        advanceDeductions: 0,
        otherDeductions: 0,
        netPayable: 0,
      }
    );
  }, [monthPayroll]);

  // Advance Audit Data per staff
  const staffAdvanceAudit = useMemo(() => {
    return staff.map((s) => {
      const staffAdvances = advances.filter((a) => a.staffId === s.id);
      const totalGiven = staffAdvances.reduce((sum, a) => sum + (a.amount || 0), 0);
      const totalRecovered = staffAdvances.reduce(
        (sum, a) =>
          sum + (a.isDeducted || a.status === 'RECOVERED' ? a.recoveredAmount || a.amount : 0),
        0
      );
      const outstanding = Math.max(0, s.pendingAdvanceDeduction ?? (totalGiven - totalRecovered));

      return {
        staff: s,
        advanceCount: staffAdvances.length,
        totalGiven: s.totalAdvancesGiven || totalGiven,
        totalRecovered: s.totalAdvancesRecovered || totalRecovered,
        outstanding,
      };
    });
  }, [staff, advances]);

  // Export CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: any[][] = [];
    let fileName = '';

    if (selectedReport === 'master_register') {
      fileName = `Master_Salary_Register_${selectedMonth}.csv`;
      headers = [
        'Staff ID',
        'Staff Name',
        'Role',
        'Assigned Machine',
        'Base Salary',
        'Present Days',
        'Earned Wage',
        'Overtime Pay',
        'Food Batta',
        'Bonus',
        'Gross Wages',
        'Advance Recovered',
        'Net Wage Payable',
        'Status',
        'Payment Mode',
      ];
      rows = monthPayroll.map((p) => {
        const staffMember = staff.find((s) => s.id === p.staffId);
        return [
          p.staffId,
          `"${p.staffName}"`,
          `"${p.staffRole || staffMember?.role || 'Operator'}"`,
          `"${staffMember?.assignedMachineCode || 'Floater'}"`,
          p.baseSalary,
          p.presentDays,
          p.earnedBasicWage || p.baseSalary,
          p.overtimePay || 0,
          p.foodBattaAllowance || 0,
          p.bonusAmount || 0,
          p.grossSalary || p.baseSalary,
          p.advanceDeducted || 0,
          p.netSalaryPaid,
          p.paymentStatus,
          `"${p.paymentMode || 'Bank Transfer'}"`,
        ];
      });
    } else if (selectedReport === 'bank_neft') {
      fileName = `Bank_NEFT_Payout_Batch_${selectedMonth}.csv`;
      headers = [
        'Beneficiary Name',
        'Account Number',
        'IFSC Code',
        'Bank Name',
        'Amount (INR)',
        'Payment Narration',
        'Status',
      ];
      rows = monthPayroll.map((p) => {
        const staffMember = staff.find((s) => s.id === p.staffId);
        return [
          `"${p.staffName}"`,
          `"${p.bankAccountNo || staffMember?.bankAccountNo || ''}"`,
          `"${p.bankIfsc || staffMember?.bankIfsc || ''}"`,
          `"${p.bankName || staffMember?.bankName || 'State Bank of India'}"`,
          p.netSalaryPaid,
          `"SALARY-${selectedMonth.replace('-', '')}-${p.staffName.split(' ')[0]}"`,
          p.paymentStatus,
        ];
      });
    } else {
      fileName = `Staff_Advance_Audit_${new Date().toISOString().split('T')[0]}.csv`;
      headers = [
        'Staff Name',
        'Role',
        'Phone',
        'Monthly Base Salary',
        'Total Lifetime Advances',
        'Total Recovered in Payroll',
        'Current Outstanding Advance',
      ];
      rows = staffAdvanceAudit.map((a) => [
        `"${a.staff.name}"`,
        `"${a.staff.role}"`,
        `"${a.staff.phone || ''}"`,
        a.staff.monthlyBaseSalary,
        a.totalGiven,
        a.totalRecovered,
        a.outstanding,
      ]);
    }

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyNEFTData = () => {
    const text = monthPayroll
      .map((p) => {
        const staffMember = staff.find((s) => s.id === p.staffId);
        return `${p.staffName}\t${p.bankAccountNo || staffMember?.bankAccountNo || 'NA'}\t${
          p.bankIfsc || staffMember?.bankIfsc || 'NA'
        }\t${p.netSalaryPaid}\tSALARY-${selectedMonth}`;
      })
      .join('\n');

    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Report Selector Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-xs">
        <div className="flex overflow-x-auto pb-1 md:pb-0 items-center gap-2 no-scrollbar">
          <button
            onClick={() => setSelectedReport('master_register')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              selectedReport === 'master_register'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            📊 Master Register
          </button>
          <button
            onClick={() => setSelectedReport('bank_neft')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              selectedReport === 'bank_neft'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            🏦 NEFT Batch Payout
          </button>
          <button
            onClick={() => setSelectedReport('advance_audit')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              selectedReport === 'advance_audit'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            💳 Advance Audit
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedReport !== 'advance_audit' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-orange-500"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  Period: {m}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition print:hidden"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition print:hidden"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* REPORT 1: MASTER MONTHLY PAYROLL REGISTER */}
      {selectedReport === 'master_register' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-4 p-3 sm:p-5">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div className="flex items-center gap-3">
              <PrintableCompanyLogo
                logoUrl={settings.logoUrl}
                alt="Company Logo"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded border border-slate-200 p-0.5 hidden print:block bg-white shrink-0"
                fallbackVariant="badge"
              />
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-tight">
                  {settings.companyName || 'Adrino Constructions'} - MONTHLY SALARY REGISTER
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Staff Wage, Overtime, Site Food Batta & Advance Sheet • Period: <strong>{selectedMonth}</strong>
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Net Wage Payout</span>
              <span className="text-lg sm:text-xl font-mono font-black text-emerald-700">
                {formatCurrency(masterTotals.netPayable)}
              </span>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 space-y-2">
            {monthPayroll.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No payroll records generated for month {selectedMonth}.
              </div>
            ) : (
              monthPayroll.map((pay, idx) => (
                <div key={pay.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-500">#{idx + 1}</span>
                      <span className="font-bold text-xs text-slate-900">{pay.staffName}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        (pay.paymentStatus || '').toUpperCase() === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {pay.paymentStatus}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500">{pay.staffRole || 'Operator'}</span>
                      <div className="mt-0.5">
                        <span className="font-mono text-[10px] font-semibold text-slate-700 bg-slate-200/80 px-1.5 py-0.5 rounded">
                          {pay.presentDays} days worked
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Net Wage</span>
                      <span className="font-mono font-extrabold text-sm text-slate-900">
                        {formatCurrency(pay.netSalaryPaid)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-2 bg-white rounded-lg border border-slate-200 text-[10px]">
                    <div>
                      <span className="text-slate-400 block">Earned Base</span>
                      <span className="font-mono font-semibold text-slate-700">
                        {formatCurrency(pay.earnedBasicWage || pay.baseSalary)}
                      </span>
                    </div>
                    <div>
                      <span className="text-emerald-600 block">+OT & Batta</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        +{formatCurrency((pay.overtimePay || 0) + (pay.foodBattaAllowance || 0))}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-rose-600 block">-Advance</span>
                      <span className="font-mono font-semibold text-rose-600">
                        -{formatCurrency(pay.advanceDeducted || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">Designation</th>
                  <th className="py-2.5 px-3 text-right">Base Wage</th>
                  <th className="py-2.5 px-2 text-center">Days</th>
                  <th className="py-2.5 px-3 text-right">Earned Basic</th>
                  <th className="py-2.5 px-3 text-right text-emerald-700">OT (₹)</th>
                  <th className="py-2.5 px-3 text-right text-emerald-700">Batta (₹)</th>
                  <th className="py-2.5 px-3 text-right font-bold text-slate-800">Gross (₹)</th>
                  <th className="py-2.5 px-3 text-right text-rose-600">Advance (₹)</th>
                  <th className="py-2.5 px-3 text-right font-extrabold text-slate-900">Net Wage (₹)</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {monthPayroll.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-400">
                      No payroll records generated for month {selectedMonth}.
                    </td>
                  </tr>
                ) : (
                  monthPayroll.map((pay, idx) => (
                    <tr key={pay.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">{pay.staffName}</td>
                      <td className="py-3 px-3 text-slate-500">{pay.staffRole || 'Operator'}</td>
                      <td className="py-3 px-3 text-right font-mono">{formatCurrency(pay.baseSalary)}</td>
                      <td className="py-3 px-2 text-center font-mono font-medium">{pay.presentDays}d</td>
                      <td className="py-3 px-3 text-right font-mono font-medium text-slate-800">
                        {formatCurrency(pay.earnedBasicWage || pay.baseSalary)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700">
                        +{formatCurrency(pay.overtimePay || 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700">
                        +{formatCurrency(pay.foodBattaAllowance || 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                        {formatCurrency(pay.grossSalary || pay.baseSalary)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-rose-600">
                        -{formatCurrency(pay.advanceDeducted || 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-extrabold text-slate-900 bg-slate-50/70">
                        {formatCurrency(pay.netSalaryPaid)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            (pay.paymentStatus || '').toUpperCase() === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {pay.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                <tr>
                  <td colSpan={3} className="py-3 px-3 uppercase">Total Payroll Expenditure ({monthPayroll.length} Staff)</td>
                  <td className="py-3 px-3 text-right font-mono">{formatCurrency(masterTotals.baseSalary)}</td>
                  <td className="py-3 px-2 text-center">-</td>
                  <td className="py-3 px-3 text-right font-mono">{formatCurrency(masterTotals.earnedWage)}</td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700">+{formatCurrency(masterTotals.overtime)}</td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700">+{formatCurrency(masterTotals.foodBatta)}</td>
                  <td className="py-3 px-3 text-right font-mono">{formatCurrency(masterTotals.grossSalary)}</td>
                  <td className="py-3 px-3 text-right font-mono text-rose-600">-{formatCurrency(masterTotals.advanceDeductions)}</td>
                  <td className="py-3 px-3 text-right font-mono font-black text-sm text-emerald-900 bg-emerald-100/60">
                    {formatCurrency(masterTotals.netPayable)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 2: BANK NEFT / RTGS BATCH SHEET */}
      {selectedReport === 'bank_neft' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-4 p-3 sm:p-5">
          <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Building2 className="w-5 h-5 text-orange-500" />
                BANK NEFT / RTGS PAYOUT BATCH SHEET
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Formatted for Corporate NetBanking Batch Upload & Authorization • {selectedMonth}
              </p>
            </div>
            <button
              onClick={handleCopyNEFTData}
              className="px-3.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              {copySuccess ? 'Copied to Clipboard!' : 'Copy Batch Data'}
            </button>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 space-y-2">
            {monthPayroll.map((pay) => {
              const staffMember = staff.find((s) => s.id === pay.staffId);
              return (
                <div key={pay.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900">{pay.staffName}</span>
                    <span className="font-mono font-bold text-sm text-emerald-700">
                      {formatCurrency(pay.netSalaryPaid)}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 bg-white p-2.5 rounded-lg border border-slate-200">
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[10px]">Bank:</span>
                      <span className="text-slate-700 font-medium">
                        {pay.bankName || staffMember?.bankName || 'State Bank of India'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[10px]">A/c No:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {pay.bankAccountNo || staffMember?.bankAccountNo || '30987123456'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[10px]">IFSC:</span>
                      <span className="font-mono text-orange-600 font-semibold">
                        {pay.bankIfsc || staffMember?.bankIfsc || 'SBIN0001234'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Beneficiary Staff Name</th>
                  <th className="py-2.5 px-3">Bank Name</th>
                  <th className="py-2.5 px-3 font-mono">Account Number</th>
                  <th className="py-2.5 px-3 font-mono">IFSC Code</th>
                  <th className="py-2.5 px-3 text-right">Net Amount (₹)</th>
                  <th className="py-2.5 px-3 font-mono">Narration</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {monthPayroll.map((pay) => {
                  const staffMember = staff.find((s) => s.id === pay.staffId);
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-bold text-slate-900">{pay.staffName}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {pay.bankName || staffMember?.bankName || 'State Bank of India'}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-800">
                        {pay.bankAccountNo || staffMember?.bankAccountNo || '30987123456'}
                      </td>
                      <td className="py-3 px-3 font-mono text-orange-600 font-semibold">
                        {pay.bankIfsc || staffMember?.bankIfsc || 'SBIN0001234'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-sm text-slate-900">
                        {formatCurrency(pay.netSalaryPaid)}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                        SAL-{selectedMonth.replace('-', '')}-{pay.staffName.split(' ')[0].toUpperCase()}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            (pay.paymentStatus || '').toUpperCase() === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {pay.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                <tr>
                  <td colSpan={4} className="py-3 px-3 uppercase">Total Bank Batch Payout</td>
                  <td className="py-3 px-3 text-right font-mono font-black text-sm text-emerald-900">
                    {formatCurrency(masterTotals.netPayable)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 3: STAFF ADVANCE VS RECOVERY AUDIT */}
      {selectedReport === 'advance_audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-4 p-3 sm:p-5">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-600" />
              STAFF ADVANCE LOAN & RECOVERY FINANCIAL AUDIT
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks lifetime cash advances disbursed, recoveries executed in monthly payroll, and outstanding company exposure.
            </p>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 space-y-2">
            {staffAdvanceAudit.map((a) => {
              const riskRatio = a.staff.monthlyBaseSalary > 0 ? (a.outstanding / a.staff.monthlyBaseSalary) * 100 : 0;
              const isHighRisk = riskRatio > 30;

              return (
                <div key={a.staff.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-xs text-slate-900 block">{a.staff.name}</span>
                      <span className="text-[10px] text-slate-500">{a.staff.role}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        a.outstanding === 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : isHighRisk
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {a.outstanding === 0 ? 'Clear (0)' : isHighRisk ? 'Moderate' : 'Low (<30%)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-2 bg-white rounded-lg border border-slate-200 text-[10px]">
                    <div>
                      <span className="text-slate-400 block">Total Adv</span>
                      <span className="font-mono font-semibold text-slate-700">
                        {formatCurrency(a.totalGiven)}
                      </span>
                    </div>
                    <div>
                      <span className="text-emerald-600 block">Recovered</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        {formatCurrency(a.totalRecovered)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-rose-600 block">Pending</span>
                      <span className="font-mono font-black text-rose-600">
                        {formatCurrency(a.outstanding)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">Designation</th>
                  <th className="py-2.5 px-3 text-right">Monthly Base Salary</th>
                  <th className="py-2.5 px-3 text-right font-mono text-slate-700">Lifetime Advances Disbursed</th>
                  <th className="py-2.5 px-3 text-right font-mono text-emerald-700">Recovered in Payroll</th>
                  <th className="py-2.5 px-3 text-right font-mono font-bold text-rose-700">Current Outstanding Balance</th>
                  <th className="py-2.5 px-3 text-center">Liability Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {staffAdvanceAudit.map((a) => {
                  const riskRatio = a.staff.monthlyBaseSalary > 0 ? (a.outstanding / a.staff.monthlyBaseSalary) * 100 : 0;
                  const isHighRisk = riskRatio > 30;

                  return (
                    <tr key={a.staff.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-bold text-slate-900">{a.staff.name}</td>
                      <td className="py-3 px-3 text-slate-500">{a.staff.role}</td>
                      <td className="py-3 px-3 text-right font-mono">{formatCurrency(a.staff.monthlyBaseSalary)}</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold">{formatCurrency(a.totalGiven)}</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-700">
                        {formatCurrency(a.totalRecovered)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-rose-600 text-sm">
                        {formatCurrency(a.outstanding)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            a.outstanding === 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : isHighRisk
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          {a.outstanding === 0 ? 'Clear (0)' : isHighRisk ? 'Moderate' : 'Low (<30%)'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                <tr>
                  <td colSpan={3} className="py-3 px-3 uppercase">Total Across All Staff</td>
                  <td className="py-3 px-3 text-right font-mono">
                    {formatCurrency(staffAdvanceAudit.reduce((s, a) => s + a.totalGiven, 0))}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700">
                    {formatCurrency(staffAdvanceAudit.reduce((s, a) => s + a.totalRecovered, 0))}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-rose-700 font-black text-sm">
                    {formatCurrency(staffAdvanceAudit.reduce((s, a) => s + a.outstanding, 0))}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
