import React, { useState, useMemo } from 'react';
import { StaffMember, SalaryAdvance, CompanySettings, Language } from '../../types/erp';
import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';
import {
  CreditCard,
  PlusCircle,
  Search,
  Filter,
  Download,
  Share2,
  Trash2,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingDown,
  Receipt,
  FileSpreadsheet,
} from 'lucide-react';
import { UniversalShareModal, SharePayload } from '../UniversalShareModal';
import { ConfirmDeleteModal } from '../ConfirmDeleteModal';

interface Props {
  staff: StaffMember[];
  advances: SalaryAdvance[];
  settings: CompanySettings;
  lang?: Language;
  onOpenDisburseModal: (staffId?: string) => void;
  onDeleteAdvance: (id: string) => void;
  onToggleAdvanceStatus: (id: string) => void;
}

export const AdvanceLedgerView: React.FC<Props> = ({
  staff,
  advances,
  settings,
  lang = 'en',
  onOpenDisburseModal,
  onDeleteAdvance,
  onToggleAdvanceStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'RECOVERED'>('ALL');
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<string>('ALL');
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [deleteAdvanceTarget, setDeleteAdvanceTarget] = useState<SalaryAdvance | null>(null);

  const handleShareAdvance = (adv: SalaryAdvance) => {
    const staffMember = staff.find((s) => s.id === adv.staffId);
    const formattedText = `*SALARY ADVANCE RECEIPT - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
🔖 *Voucher No:* ${adv.voucherNumber || adv.id}
👤 *Employee:* ${adv.staffName}
📅 *Date:* ${formatDate(adv.date)}
💳 *Payment Mode:* ${adv.paymentMode}
💰 *ADVANCE AMOUNT:* *${formatCurrency(adv.amount)}*
📌 *Recovery Month:* ${adv.deductedInMonth || 'Upcoming Payroll'}
${adv.reason ? `📝 *Reason:* ${adv.reason}\n` : ''}━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino ERP Payroll Management_`;

    setSharePayload({
      title: `Advance Receipt - ${adv.staffName}`,
      subtitle: `${adv.voucherNumber || 'VOUCHER'} • ${formatCurrency(adv.amount)}`,
      category: 'RECEIPT',
      referenceNo: adv.voucherNumber || adv.id,
      amount: adv.amount,
      partyName: adv.staffName,
      partyPhone: staffMember?.phone || '9825012345',
      date: formatDate(adv.date),
      formattedText,
      onPrint: () => window.print(),
    });
    setIsShareModalOpen(true);
  };

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalDisbursed = 0;
    let totalRecovered = 0;
    let totalPending = 0;

    advances.forEach((adv) => {
      totalDisbursed += adv.amount || 0;
      if (adv.isDeducted || adv.status === 'RECOVERED') {
        totalRecovered += adv.recoveredAmount || adv.amount || 0;
      } else {
        totalPending += adv.amount - (adv.recoveredAmount || 0);
      }
    });

    // Also calculate from staff state for cross-verification
    const staffPendingTotal = staff.reduce(
      (sum, s) => sum + (s.pendingAdvanceDeduction || 0),
      0
    );

    return {
      totalDisbursed,
      totalRecovered,
      totalPending: Math.max(totalPending, staffPendingTotal),
      totalCount: advances.length,
      pendingCount: advances.filter((a) => !a.isDeducted && a.status !== 'RECOVERED').length,
    };
  }, [advances, staff]);

  // Filtered Advances
  const filteredAdvances = useMemo(() => {
    return advances.filter((adv) => {
      const staffMember = staff.find((s) => s.id === adv.staffId);
      const staffName = adv.staffName || staffMember?.name || '';
      const voucher = adv.voucherNumber || '';
      const reason = adv.reason || '';

      const matchesSearch =
        staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        voucher.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reason.toLowerCase().includes(searchQuery.toLowerCase());

      const isRecovered = adv.isDeducted || adv.status === 'RECOVERED';
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'PENDING' && !isRecovered) ||
        (statusFilter === 'RECOVERED' && isRecovered);

      const matchesStaff = staffFilter === 'ALL' || adv.staffId === staffFilter;
      const matchesMode = modeFilter === 'ALL' || adv.paymentMode === modeFilter;

      return matchesSearch && matchesStatus && matchesStaff && matchesMode;
    });
  }, [advances, staff, searchQuery, statusFilter, staffFilter, modeFilter]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Voucher No',
      'Date',
      'Staff Name',
      'Amount (INR)',
      'Payment Mode',
      'Reason',
      'Status',
      'Recovered In Month',
      'Notes',
    ];

    const rows = filteredAdvances.map((adv) => {
      const staffMember = staff.find((s) => s.id === adv.staffId);
      return [
        adv.voucherNumber || adv.id,
        adv.date,
        `"${adv.staffName || staffMember?.name || 'Staff'}"`,
        adv.amount,
        adv.paymentMode || 'Cash',
        `"${(adv.reason || '').replace(/"/g, '""')}"`,
        adv.isDeducted || adv.status === 'RECOVERED' ? 'RECOVERED' : 'PENDING',
        adv.deductedInMonth || '-',
        `"${(adv.notes || '').replace(/"/g, '""')}"`,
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
      `Advance_Payment_Ledger_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Advances Disbursed
            </span>
            <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {formatCurrency(metrics.totalDisbursed)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{metrics.totalCount} cash / UPI loan vouchers</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center font-bold">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Recovered in Payroll
            </span>
            <div className="text-xl font-extrabold font-mono text-emerald-600 mt-1">
              {formatCurrency(metrics.totalRecovered)}
            </div>
            <p className="text-[11px] text-emerald-700 mt-0.5">Deducted from monthly wages</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Net Outstanding Advance Balance
            </span>
            <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">
              {formatCurrency(metrics.totalPending)}
            </div>
            <p className="text-[11px] text-rose-700 mt-0.5">
              {metrics.pendingCount} vouchers pending recovery
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Bar & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by staff name, voucher #, reason..."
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
              onClick={() => onOpenDisburseModal()}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-md shadow-amber-900/20 flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              + Disburse New Advance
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
            {(['ALL', 'PENDING', 'RECOVERED'] as const).map((status) => (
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

          {/* Payment Mode Filter */}
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium"
          >
            <option value="ALL">All Payment Modes</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cheque">Cheque</option>
          </select>
        </div>
      </div>

      {/* Advance Payment Ledger: Mobile Cards (< md) & Desktop Table (>= md) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
          {filteredAdvances.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <CreditCard className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-xs">No advance vouchers matching criteria.</p>
            </div>
          ) : (
            filteredAdvances.map((adv) => {
              const staffMember = staff.find((s) => s.id === adv.staffId);
              const isRecovered = adv.isDeducted || adv.status === 'RECOVERED';
              const staffName = adv.staffName || staffMember?.name || 'Staff Member';

              return (
                <div
                  key={adv.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                        {adv.voucherNumber || `ADV-${adv.id.slice(-4)}`}
                      </span>
                      <span className="text-[10px] text-slate-500">{formatDate(adv.date)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleAdvanceStatus(adv.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase transition flex items-center gap-1 ${
                        isRecovered
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isRecovered ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Clock className="w-3 h-3 text-amber-700" />
                      )}
                      {isRecovered ? 'RECOVERED' : 'PENDING'}
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-xs text-slate-900">{staffName}</div>
                      <span className="text-[10px] text-slate-500">{staffMember?.role || 'Operator'}</span>
                      {adv.reason && (
                        <p className="text-[11px] text-slate-700 mt-1 font-medium">{adv.reason}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Advance</span>
                      <span className="font-mono font-bold text-sm text-slate-900">
                        {formatCurrency(adv.amount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white text-slate-700 border border-slate-200">
                        {adv.paymentMode || 'Cash'}
                      </span>
                      {adv.deductedInMonth ? (
                        <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                          {adv.deductedInMonth}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Upcoming</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleShareAdvance(adv)}
                        title="Share Advance Receipt"
                        className="p-1.5 rounded-lg text-indigo-700 bg-indigo-50 border border-indigo-200"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteAdvanceTarget(adv);
                        }}
                        title="Delete Voucher"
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
                <th className="py-3 px-4">Voucher No</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Staff / Driver</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-4">Purpose / Sanction Reason</th>
                <th className="py-3 px-3 text-right">Advance (₹)</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">Payroll Recovery</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredAdvances.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    <CreditCard className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No advance vouchers matching the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredAdvances.map((adv) => {
                  const staffMember = staff.find((s) => s.id === adv.staffId);
                  const isRecovered = adv.isDeducted || adv.status === 'RECOVERED';
                  const staffName = adv.staffName || staffMember?.name || 'Staff Member';

                  return (
                    <tr key={adv.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {adv.voucherNumber || `ADV-${adv.id.slice(-4)}`}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        {formatDate(adv.date)}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{staffName}</div>
                        <span className="text-[11px] text-slate-500">
                          {staffMember?.role || 'Operator'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {adv.paymentMode || 'Cash'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-800 line-clamp-1">{adv.reason}</p>
                        {adv.notes && (
                          <p className="text-[11px] text-slate-400 italic line-clamp-1">{adv.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-sm text-slate-900 whitespace-nowrap">
                        {formatCurrency(adv.amount)}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleAdvanceStatus(adv.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition flex items-center gap-1 mx-auto ${
                            isRecovered
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          {isRecovered ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Clock className="w-3 h-3 text-amber-700" />
                          )}
                          {isRecovered ? 'RECOVERED' : 'PENDING'}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap text-xs text-slate-500 font-medium">
                        {adv.deductedInMonth ? (
                          <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                            {adv.deductedInMonth}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Upcoming</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleShareAdvance(adv)}
                            title="Share Advance Receipt"
                            className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition border border-indigo-200"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setDeleteAdvanceTarget(adv);
                            }}
                            title="Delete Voucher"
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
        isOpen={!!deleteAdvanceTarget}
        title={lang === 'gu' ? 'એડવાન્સ વાઉચર કાઢી નાખો' : lang === 'hi' ? 'अग्रिम वाउचर हटाएं' : 'Delete Salary Advance Voucher'}
        itemName={deleteAdvanceTarget ? `${deleteAdvanceTarget.voucherNumber || deleteAdvanceTarget.id} • ${formatCurrency(deleteAdvanceTarget.amount, '₹', lang)} (${deleteAdvanceTarget.staffName})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteAdvanceTarget) {
            onDeleteAdvance(deleteAdvanceTarget.id);
            setDeleteAdvanceTarget(null);
          }
        }}
        onClose={() => setDeleteAdvanceTarget(null)}
      />
    </div>
  );
};
