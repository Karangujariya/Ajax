import React, { useState, useMemo } from 'react';
import {
  PartnerEquity,
  CompanySettings,
  Language,
  PartnerMaintenanceExpense,
  LedgerTransaction
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  X,
  Share2,
  Printer,
  PieChart,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Download,
  PlusCircle,
  FileText
} from 'lucide-react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  partner: PartnerEquity | null;
  settings: CompanySettings;
  lang: Language;
  netProfit: number;
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  ledger?: LedgerTransaction[];
  onRecordPartnerDraw?: (partnerId: string, amount: number) => void;
}

export const PartnerCapitalStatementModal: React.FC<Props> = ({
  isOpen,
  onClose,
  partner,
  settings,
  lang,
  netProfit,
  partnerMaintenanceExpenses = [],
  ledger = [],
  onRecordPartnerDraw,
}) => {
  const [activeTab, setActiveTab] = useState<'statement' | 'transactions'>('statement');
  const [quickDrawAmount, setQuickDrawAmount] = useState<number>(25000);
  const [isRecordingDraw, setIsRecordingDraw] = useState(false);

  if (!isOpen || !partner) return null;

  const partnerName = partner.partnerName || partner.name || 'Partner';
  const ownershipPercent = partner.ownershipPercent ?? partner.sharePercent ?? 50;
  const initialCapital = partner.initialCapitalInvested ?? partner.capitalInvested ?? 0;
  const totalDraws = partner.totalDrawsTaken ?? partner.totalDrawingsWithdrawn ?? 0;

  // Calculate maintenance funded & settled by this partner
  let totalMaintenanceFunded = 0;
  let totalMaintenanceOwedByOther = 0;
  let totalMaintenanceSettledByPartner = 0;

  partnerMaintenanceExpenses.forEach((exp) => {
    // If funded upfront by this partner
    if (exp.fundedByPartnerId === partner.id || exp.fundedByPartnerName?.toLowerCase() === partnerName.toLowerCase()) {
      totalMaintenanceFunded += exp.grandTotal || 0;
      totalMaintenanceOwedByOther += exp.amountOwed || 0;
    }
    // If allocated to this partner and settled
    (exp.splits || []).forEach((sp) => {
      if (sp.partnerId === partner.id) {
        totalMaintenanceSettledByPartner += sp.settledAmount || 0;
      }
    });
  });

  // Calculate profit allocation share
  const calculatedProfitShare = Math.round((Math.max(0, netProfit) * ownershipPercent) / 100);

  // Net Closing Capital Worth = Initial Capital + Maintenance Contributed + Profit Share - Draws
  const netClosingCapital = initialCapital + totalMaintenanceSettledByPartner + calculatedProfitShare - totalDraws;

  // Transactions affecting this partner from the ledger
  const partnerTransactions = useMemo(() => {
    return ledger.filter((tx) => {
      const matchName = tx.partyName?.toLowerCase().includes(partnerName.toLowerCase());
      const matchId = tx.partyId === partner.id;
      const isDraw = tx.type === 'PARTNER_DRAW';
      return (matchName || matchId) && (isDraw || tx.category === 'Partner Dividend');
    });
  }, [ledger, partner.id, partnerName]);

  // WhatsApp Share statement
  const handleShareWhatsApp = () => {
    const text = `🤝 *${settings.companyName || 'ADRINO CONSTRUCTIONS'} - PARTNER CAPITAL STATEMENT (ખાતાવહી)*\n` +
      `*Partner Name:* ${partnerName} (${ownershipPercent}% Equity)\n` +
      `*Date:* ${new Date().toLocaleDateString('en-IN')}\n` +
      `-----------------------------------\n` +
      `• *Initial Capital Invested:* ₹${initialCapital.toLocaleString('en-IN')}\n` +
      `• *Net Profit Share Credited:* ₹${calculatedProfitShare.toLocaleString('en-IN')}\n` +
      `• *Maintenance Contributed:* ₹${totalMaintenanceSettledByPartner.toLocaleString('en-IN')}\n` +
      `• *Total Draws/Dividends Taken:* -₹${totalDraws.toLocaleString('en-IN')}\n` +
      `-----------------------------------\n` +
      `*CURRENT NET CAPITAL WORTH:* ₹${netClosingCapital.toLocaleString('en-IN')}\n` +
      `*Net Dividend Due (Available to Draw):* ₹${Math.max(0, calculatedProfitShare - totalDraws).toLocaleString('en-IN')}\n\n` +
      `_Generated via Adrino Heavy Equipment & Fleet ERP_`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExecuteDraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickDrawAmount > 0 && onRecordPartnerDraw) {
      onRecordPartnerDraw(partner.id, quickDrawAmount);
      setIsRecordingDraw(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/70 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 dark:text-slate-100 flex flex-col max-h-[92vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-slate-900 text-white border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  {partnerName}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-mono font-bold">
                  {ownershipPercent}% Equity Share
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Partner Capital Passbook & Dividend Statement • {partner.phone || 'Fleet Partner'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShareWhatsApp}
              className="p-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40 rounded-xl transition"
              title="Share Statement on WhatsApp"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={handlePrint}
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition"
              title="Print Statement"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center justify-between px-5 py-2 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('statement')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'statement'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Capital Passbook (ખાતાવહી)
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'transactions'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Draws & Dividend History ({partnerTransactions.length})
            </button>
          </div>

          <button
            onClick={() => setIsRecordingDraw(!isRecordingDraw)}
            className="flex items-center gap-1 px-3 py-1 bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 rounded-xl text-xs font-bold transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Record Draw</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          
          {/* Quick Draw Input Form */}
          {isRecordingDraw && (
            <form onSubmit={handleExecuteDraw} className="p-4 bg-orange-50/70 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900 rounded-2xl space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-orange-950 dark:text-orange-200">
                  Record Capital Withdrawal / Dividend Draw for {partnerName}:
                </span>
                <span className="text-[10px] font-mono text-orange-800 dark:text-orange-300">
                  Available Due: {formatCurrency(Math.max(0, calculatedProfitShare - totalDraws))}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  required
                  min="500"
                  step="1000"
                  value={quickDrawAmount}
                  onChange={(e) => setQuickDrawAmount(Number(e.target.value))}
                  className="p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold w-48 focus:ring-1 focus:ring-orange-500"
                  placeholder="Draw amount (₹)"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  Confirm & Post to Ledger
                </button>
                <button
                  type="button"
                  onClick={() => setIsRecordingDraw(false)}
                  className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {activeTab === 'statement' && (
            <div className="space-y-4">
              
              {/* Highlight Hero Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 text-white border border-teal-500/30 space-y-3 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-teal-300 block">
                      Total Net Capital Balance (Current Worth)
                    </span>
                    <div className="text-2xl sm:text-3xl font-black font-mono text-white mt-1">
                      {formatCurrency(netClosingCapital)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                      Net Distributable Dividend Due
                    </span>
                    <div className="text-lg font-mono font-bold text-emerald-300 mt-0.5">
                      {formatCurrency(Math.max(0, calculatedProfitShare - totalDraws))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                  <div>
                    <span className="text-[10px] text-teal-200 uppercase font-semibold block">Base Invested</span>
                    <strong className="font-mono text-white text-sm">{formatCurrency(initialCapital)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-200 uppercase font-semibold block">Profit Share Credited</span>
                    <strong className="font-mono text-emerald-300 text-sm">+{formatCurrency(calculatedProfitShare)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-rose-200 uppercase font-semibold block">Total Draws Taken</span>
                    <strong className="font-mono text-rose-300 text-sm">-{formatCurrency(totalDraws)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-indigo-200 uppercase font-semibold block">Shared Maintenance</span>
                    <strong className="font-mono text-indigo-300 text-sm">+{formatCurrency(totalMaintenanceSettledByPartner)}</strong>
                  </div>
                </div>
              </div>

              {/* Statement Breakdown Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800/80 font-bold text-xs text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                  <span>Capital Account Statement (ખાતાવહી વિગત)</span>
                  <span className="text-[11px] font-mono text-slate-500">As of {new Date().toLocaleDateString('en-IN')}</span>
                </div>
                
                <table className="w-full text-left text-xs font-sans">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        1. Initial Capital Invested (મૂળ રોકાણ)
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(initialCapital)}
                      </td>
                    </tr>

                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        2. Net Operating Fleet Profit Share ({ownershipPercent}% of ₹{netProfit.toLocaleString('en-IN')})
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(calculatedProfitShare)}
                      </td>
                    </tr>

                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        3. Shared Machinery Maintenance & Parts Contributed
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        +{formatCurrency(totalMaintenanceSettledByPartner)}
                      </td>
                    </tr>

                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        4. Total Capital Drawings & Dividends Withdrawn (ઉપાડ)
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                        -{formatCurrency(totalDraws)}
                      </td>
                    </tr>

                    <tr className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-900 dark:text-white border-t-2 border-slate-200 dark:border-slate-700">
                      <td className="py-3 px-4 uppercase tracking-wider text-xs">
                        Net Closing Capital Worth (આખર મૂડી બેલેન્સ)
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-base text-teal-600 dark:text-teal-400">
                        {formatCurrency(netClosingCapital)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Maintenance Upfront Exposure Note if applicable */}
              {totalMaintenanceOwedByOther > 0 && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
                  <div className="space-y-0.5">
                    <span className="font-bold block">Upfront Workshop Payments Receivable:</span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-300">
                      {partnerName} paid machinery repair bills upfront. Co-partner reimbursement due:
                    </span>
                  </div>
                  <strong className="font-mono font-black text-sm text-amber-950 dark:text-amber-100">
                    {formatCurrency(totalMaintenanceOwedByOther)}
                  </strong>
                </div>
              )}
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-3">
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="py-2.5 px-3">Voucher Ref</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Narration</th>
                      <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px] font-sans">
                    {partnerTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400">
                          No direct withdrawals or dividend transactions logged yet.
                        </td>
                      </tr>
                    ) : (
                      partnerTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-mono font-bold text-orange-600 dark:text-orange-400">
                            {tx.serialRef}
                          </td>
                          <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                            {formatDate(tx.date)}
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium text-[10px]">
                              {tx.category}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                            {tx.narration}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                            -{formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
