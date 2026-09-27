import React, { useState, useMemo } from 'react';
import { StaffMember, PayrollRecord, CompanySettings, Language } from '../../types/erp';
import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';
import {
  FileSpreadsheet,
  PlusCircle,
  Search,
  Filter,
  Download,
  Share2,
  Printer,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  UserCheck,
  TrendingUp,
  CreditCard,
  Building,
} from 'lucide-react';
import { UniversalShareModal, SharePayload } from '../UniversalShareModal';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';

interface Props {
  staff: StaffMember[];
  payroll: PayrollRecord[];
  settings: CompanySettings;
  lang?: Language;
  onOpenCalculator: (staffId?: string, record?: PayrollRecord) => void;
  onSelectRecordForPrint: (record: PayrollRecord) => void;
  onToggleStatus: (id: string) => void;
  onToggleApproval?: (id: string) => void;
  onDeleteRecord: (id: string) => void;
}

export const SalaryLedgerView: React.FC<Props> = ({
  staff,
  payroll,
  settings,
  lang = 'en',
  onOpenCalculator,
  onSelectRecordForPrint,
  onToggleStatus,
  onToggleApproval,
  onDeleteRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [deletePayrollTarget, setDeletePayrollTarget] = useState<PayrollRecord | null>(null);

  const handleSharePayslip = (pay: PayrollRecord) => {
    const staffMember = staff.find((s) => s.id === pay.staffId);
    const formattedText = `*OFFICIAL SALARY PAYSLIP - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 *Employee:* ${pay.staffName}
📅 *Period:* ${pay.salaryPeriod || pay.month}
🔖 *Slip No:* ${pay.slipNumber || `PS-${pay.month}-${pay.staffId.slice(-3)}`}
💼 *Monthly Base:* ${formatCurrency(pay.baseSalary)}
💵 *Earned Basic Wage:* ${formatCurrency(pay.earnedBasicWage || pay.baseSalary)}
${pay.overtimePay ? `⏱️ *Overtime Pay:* +${formatCurrency(pay.overtimePay)}\n` : ''}${pay.foodBattaAllowance ? `🍲 *Site Food Batta:* +${formatCurrency(pay.foodBattaAllowance)}\n` : ''}${pay.advanceDeducted ? `📉 *Advance Recovered:* -${formatCurrency(pay.advanceDeducted)}\n` : ''}━━━━━━━━━━━━━━━━━━━━━━━━━━
💰 *NET SALARY:* *${formatCurrency(pay.netSalaryPaid)}*
📌 *Status:* ${pay.paymentStatus?.toUpperCase() || 'PAID'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino ERP Fleet Payroll Portal_`;

    setSharePayload({
      title: `Payslip - ${pay.staffName}`,
      subtitle: `${pay.salaryPeriod || pay.month} • ${formatCurrency(pay.netSalaryPaid)}`,
      category: 'PAYSLIP',
      referenceNo: pay.slipNumber || `PS-${pay.month}`,
      amount: pay.netSalaryPaid,
      partyName: pay.staffName,
      partyPhone: staffMember?.phone || '9825012345',
      date: formatDate(pay.paymentDate || new Date().toISOString()),
      formattedText,
      onPrint: () => onSelectRecordForPrint(pay),
    });
    setIsShareModalOpen(true);
  };

  // Available unique months
  const availableMonths = useMemo(() => {
    const months = Array.from(new Set(payroll.map((p) => p.month).filter(Boolean)));
    months.sort((a, b) => b.localeCompare(a));
    return months;
  }, [payroll]);

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalGross = 0;
    let totalAdvancesDeducted = 0;
    let totalOvertime = 0;
    let totalNetPaid = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    payroll.forEach((pay) => {
      totalGross += pay.grossSalary || pay.baseSalary;
      totalAdvancesDeducted += pay.advanceDeducted || 0;
      totalOvertime += pay.overtimePay || 0;
      totalNetPaid += pay.netSalaryPaid || 0;

      if ((pay.paymentStatus || '').toUpperCase() === 'PAID') {
        paidCount++;
      } else {
        unpaidCount++;
      }
    });

    return {
      totalGross,
      totalAdvancesDeducted,
      totalOvertime,
      totalNetPaid,
      paidCount,
      unpaidCount,
      totalCount: payroll.length,
    };
  }, [payroll]);

  // Filtered Payroll Records
  const filteredPayroll = useMemo(() => {
    return payroll.filter((pay) => {
      const staffMember = staff.find((s) => s.id === pay.staffId);
      const name = pay.staffName || staffMember?.name || '';
      const slip = pay.slipNumber || '';
      const role = pay.staffRole || staffMember?.role || '';

      const matchesSearch =
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        slip.toLowerCase().includes(searchQuery.toLowerCase()) ||
        role.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesMonth = monthFilter === 'ALL' || pay.month === monthFilter;
      const isPaid = (pay.paymentStatus || '').toUpperCase() === 'PAID';
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'PAID' && isPaid) ||
        (statusFilter === 'UNPAID' && !isPaid);
      const matchesStaff = staffFilter === 'ALL' || pay.staffId === staffFilter;

      return matchesSearch && matchesMonth && matchesStatus && matchesStaff;
    });
  }, [payroll, staff, searchQuery, monthFilter, statusFilter, staffFilter]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Payslip No',
      'Month/Period',
      'Staff Name',
      'Role',
      'Base Salary (INR)',
      'Days Worked',
      'Earned Basic (INR)',
      'Overtime Pay (INR)',
      'Food Batta (INR)',
      'Gross Salary (INR)',
      'Advance Deducted (INR)',
      'Net Salary Disbursed (INR)',
      'Status',
      'Payment Mode',
      'Bank Account No',
      'IFSC',
    ];

    const rows = filteredPayroll.map((pay) => {
      const staffMember = staff.find((s) => s.id === pay.staffId);
      return [
        pay.slipNumber || pay.id,
        `"${pay.salaryPeriod || pay.month}"`,
        `"${pay.staffName}"`,
        `"${pay.staffRole || staffMember?.role || 'Operator'}"`,
        pay.baseSalary,
        `${pay.presentDays}/${pay.totalDaysInMonth || 30}`,
        pay.earnedBasicWage || pay.baseSalary,
        pay.overtimePay || 0,
        pay.foodBattaAllowance || 0,
        pay.grossSalary || pay.baseSalary,
        pay.advanceDeducted || 0,
        pay.netSalaryPaid,
        pay.paymentStatus,
        `"${pay.paymentMode || 'Bank Transfer'}"`,
        `"${pay.bankAccountNo || staffMember?.bankAccountNo || ''}"`,
        `"${pay.bankIfsc || staffMember?.bankIfsc || ''}"`,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Salary_Ledger_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Metrics Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Net Salary Disbursed
            </span>
            <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {formatCurrency(metrics.totalNetPaid)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{metrics.totalCount} monthly payslips</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Advances Recovered
            </span>
            <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">
              -{formatCurrency(metrics.totalAdvancesDeducted)}
            </div>
            <p className="text-[11px] text-rose-700 mt-0.5">Recovered at payroll disbursement</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Overtime Wages Paid
            </span>
            <div className="text-xl font-extrabold font-mono text-emerald-600 mt-1">
              +{formatCurrency(metrics.totalOvertime)}
            </div>
            <p className="text-[11px] text-emerald-700 mt-0.5">Shift & night operations</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Settlement Status
            </span>
            <div className="text-sm font-bold text-slate-800 mt-1.5 flex items-center gap-2">
              <span className="text-emerald-700 font-mono font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {metrics.paidCount} PAID
              </span>
              <span className="text-amber-700 font-mono font-extrabold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                {metrics.unpaidCount} UNPAID
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Direct Master Ledger integration</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by staff name, slip #, role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Download className="w-4 h-4 text-slate-600" />
              Export CSV
            </button>
            <button
              onClick={() => onOpenCalculator()}
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20 flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              + Compute Monthly Wage
            </button>
          </div>
        </div>

        {/* Sub-Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-semibold flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </span>

          {/* Status Tabs */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg">
            {(['ALL', 'PAID', 'UNPAID'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {/* Month Filter */}
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium"
          >
            <option value="ALL">All Salary Periods</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {/* Staff Filter */}
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium"
          >
            <option value="ALL">All Staff Members</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Salary Ledger Master: Mobile Cards (< md) & Desktop Table (>= md) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
          {filteredPayroll.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-xs">No salary ledger entries matching the criteria.</p>
            </div>
          ) : (
            filteredPayroll.map((pay) => {
              const staffMember = staff.find((s) => s.id === pay.staffId);
              const isPaid = (pay.paymentStatus || '').toUpperCase() === 'PAID';
              const staffName = pay.staffName || staffMember?.name || 'Staff';

              return (
                <div
                  key={pay.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-bold text-xs text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                        {pay.slipNumber || `SLIP-${pay.id.slice(-4)}`}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {pay.salaryPeriod || pay.month}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleApproval && onToggleApproval(pay.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase transition flex items-center ${
                          pay.approvalStatus === 'APPROVED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {pay.approvalStatus === 'APPROVED' ? 'APPV' : 'DRAFT'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleStatus(pay.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase transition flex items-center gap-1 ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-700" />
                        )}
                        {pay.paymentStatus}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-xs text-slate-900">{staffName}</div>
                      <span className="text-[10px] text-slate-500">
                        {pay.staffRole || staffMember?.role || 'Operator'}
                      </span>
                      <div className="mt-1">
                        <span className="font-mono text-[10px] font-semibold text-slate-700 bg-slate-200/80 px-1.5 py-0.5 rounded">
                          {pay.presentDays} / {pay.totalDaysInMonth || 30} days worked
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Net Disbursed</span>
                      <span className="font-mono font-extrabold text-sm text-slate-900">
                        {formatCurrency(pay.netSalaryPaid)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-2 bg-white rounded-lg border border-slate-200 text-[10px]">
                    <div>
                      <span className="text-slate-400 block">Base / Earned</span>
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

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 text-[11px]">
                    <span className="text-[10px] text-slate-400">
                      Gross: {formatCurrency(pay.grossSalary || pay.baseSalary)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onSelectRecordForPrint(pay)}
                        title="Print Official Payslip"
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-50 text-orange-600 border border-orange-200 text-xs font-semibold"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Slip</span>
                      </button>

                      <button
                        onClick={() => handleSharePayslip(pay)}
                        title="Share Payslip Options"
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>

                      <button
                        onClick={() => onOpenCalculator(pay.staffId, pay)}
                        title="Edit / Recalculate"
                        className="p-1.5 rounded-lg text-slate-600 bg-white border border-slate-200"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setDeletePayrollTarget(pay);
                        }}
                        title="Delete Record"
                        className="p-1.5 rounded-lg text-rose-600 bg-rose-50 border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="py-3 px-4">Payslip No</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3">Staff / Driver</th>
                <th className="py-3 px-3 text-right">Base Wage</th>
                <th className="py-3 px-3 text-center">Days</th>
                <th className="py-3 px-3 text-right font-mono text-emerald-600">OT (₹)</th>
                <th className="py-3 px-3 text-right font-mono text-emerald-600">Batta (₹)</th>
                <th className="py-3 px-3 text-right font-mono text-rose-600">Advance (₹)</th>
                <th className="py-3 px-4 text-right font-mono font-bold text-slate-900">Net Wage (₹)</th>
                <th className="py-3 px-3 text-center">Approval & Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPayroll.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No salary ledger entries matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredPayroll.map((pay) => {
                  const staffMember = staff.find((s) => s.id === pay.staffId);
                  const isPaid = (pay.paymentStatus || '').toUpperCase() === 'PAID';
                  const staffName = pay.staffName || staffMember?.name || 'Staff';

                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {pay.slipNumber || `SLIP-${pay.id.slice(-4)}`}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap font-medium">
                        {pay.salaryPeriod || pay.month}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{staffName}</div>
                        <span className="text-[11px] text-slate-500">
                          {pay.staffRole || staffMember?.role || 'Operator'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                        {formatCurrency(pay.baseSalary)}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                          {pay.presentDays} / {pay.totalDaysInMonth || 30}d
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-emerald-600 whitespace-nowrap">
                        +{formatCurrency(pay.overtimePay || 0)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-emerald-600 whitespace-nowrap">
                        +{formatCurrency(pay.foodBattaAllowance || 0)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-rose-600 whitespace-nowrap font-medium">
                        -{formatCurrency(pay.advanceDeducted || 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-extrabold text-sm text-slate-900 whitespace-nowrap">
                        {formatCurrency(pay.netSalaryPaid)}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleApproval && onToggleApproval(pay.id)}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase transition ${
                              pay.approvalStatus === 'APPROVED'
                                ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            {pay.approvalStatus === 'APPROVED' ? 'APPROVED' : 'DRAFT'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(pay.id)}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase transition flex items-center gap-1 ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                          >
                            {isPaid ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                            ) : (
                              <Clock className="w-3 h-3 text-amber-700" />
                            )}
                            {pay.paymentStatus}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onSelectRecordForPrint(pay)}
                            title="Print Official Payslip"
                            className="p-1.5 rounded-lg bg-orange-50 text-orange-600 hover:bg-orange-100 transition border border-orange-200"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleSharePayslip(pay)}
                            title="Share Payslip Options"
                            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition border border-indigo-200"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onOpenCalculator(pay.staffId, pay)}
                            title="Edit / Recalculate"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition border border-slate-200"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setDeletePayrollTarget(pay);
                            }}
                            title="Delete Record"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition border border-rose-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />

      <ConfirmDeleteModal
        isOpen={!!deletePayrollTarget}
        title={lang === 'gu' ? 'પગાર સ્લિપ કાઢી નાખો' : lang === 'hi' ? 'वेतन पर्ची हटाएं' : 'Delete Salary Slip Record'}
        itemName={deletePayrollTarget ? `${deletePayrollTarget.slipNumber || deletePayrollTarget.id} • ${formatCurrency(deletePayrollTarget.netSalaryPaid, '₹', lang)} (${deletePayrollTarget.staffName} - ${deletePayrollTarget.salaryPeriod || deletePayrollTarget.month})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deletePayrollTarget) {
            onDeleteRecord(deletePayrollTarget.id);
            setDeletePayrollTarget(null);
          }
        }}
        onClose={() => setDeletePayrollTarget(null)}
      />
    </div>
  );
};
