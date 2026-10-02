import React, { useState, useMemo, useRef } from 'react';
import { AssetLoan, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  generateAmortizationSchedule,
  simulatePrepayment,
  calculateForeclosureSummary,
  AmortizationRow
} from '../utils/loanCalculations';
import {
  X,
  Printer,
  Download,
  Share2,
  Calendar,
  CreditCard,
  Landmark,
  ShieldCheck,
  TrendingDown,
  Sparkles,
  CheckCircle2,
  FileText,
  Clock,
  HelpCircle,
  Percent
} from 'lucide-react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  loan: AssetLoan | null;
  settings: CompanySettings;
  lang: Language;
  onUpdateLoan?: (loan: AssetLoan) => void;
}

export const LoanAmortizationAndForeclosureModal: React.FC<Props> = ({
  isOpen,
  onClose,
  loan,
  settings,
  lang,
  onUpdateLoan
}) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'simulator' | 'foreclosure' | 'noc'>('schedule');
  const [prepaymentAmount, setPrepaymentAmount] = useState<number>(200000);
  const [prepaymentStrategy, setPrepaymentStrategy] = useState<'reduce_tenure' | 'reduce_emi'>('reduce_tenure');
  const [foreclosureChargePercent, setForeclosureChargePercent] = useState<number>(2.0);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !loan) return null;

  const principal = loan.principalAmount || loan.totalPrincipal || 2600000;
  const annualRate = loan.interestRatePercent || loan.annualInterestRate || 8.5;
  const tenureMonths = loan.tenureMonths || 48;
  const paidCount = loan.paidEmisCount || loan.totalPaidEmis || 0;
  const monthlyEmi = loan.monthlyEmiAmount || 0;
  const remainingEmis = Math.max(0, tenureMonths - paidCount);
  const remainingBalance = loan.remainingBalance ?? Math.max(0, remainingEmis * monthlyEmi);
  const isClosed = loan.status === 'closed' || remainingBalance <= 0;

  // 1. Full Base Amortization Schedule
  const scheduleRows: AmortizationRow[] = useMemo(() => {
    return generateAmortizationSchedule(
      principal,
      annualRate,
      tenureMonths,
      loan.startDate || '2026-09-05',
      loan.interestType || 'reducing',
      monthlyEmi > 0 ? monthlyEmi : undefined
    );
  }, [principal, annualRate, tenureMonths, loan.startDate, loan.interestType, monthlyEmi]);

  // 2. Prepayment Simulation
  const prepaymentResult = useMemo(() => {
    return simulatePrepayment(
      remainingBalance,
      annualRate,
      monthlyEmi,
      remainingEmis,
      prepaymentAmount,
      prepaymentStrategy,
      loan.nextEmiDueDate || '2026-09-05'
    );
  }, [remainingBalance, annualRate, monthlyEmi, remainingEmis, prepaymentAmount, prepaymentStrategy, loan.nextEmiDueDate]);

  // 3. Foreclosure Calculation
  const foreclosureResult = useMemo(() => {
    return calculateForeclosureSummary(
      remainingBalance,
      annualRate,
      monthlyEmi,
      remainingEmis,
      foreclosureChargePercent
    );
  }, [remainingBalance, annualRate, monthlyEmi, remainingEmis, foreclosureChargePercent]);

  // CSV Export for schedule
  const handleExportCsv = () => {
    const rows = [
      ['Installment #', 'Due Date', 'Opening Balance (INR)', 'EMI Amount (INR)', 'Principal (INR)', 'Interest (INR)', 'Closing Balance (INR)'],
      ...scheduleRows.map((r) => [
        r.installmentNo,
        r.dueDate,
        r.openingBalance,
        r.emiAmount,
        r.principalPortion,
        r.interestPortion,
        r.closingBalance,
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Amortization_${loan.machineCode}_${loan.loanAccountNo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print NOC Certificate
  const handlePrint = () => {
    window.print();
  };

  // WhatsApp Share NOC Summary
  const handleShareWhatsApp = () => {
    const text = `🏦 *${settings.companyName || 'MASTER MACHINERY'} - LOAN STATUS & NOC SUMMARY*\n` +
      `*Asset:* ${loan.machineCode} - ${loan.machineName}\n` +
      `*Financier:* ${loan.financerName || 'Bank'}\n` +
      `*Loan Account:* ${loan.loanAccountNo}\n` +
      `*Principal:* ₹${principal.toLocaleString('en-IN')}\n` +
      `*Status:* ${isClosed ? 'CLOSED / FULLY PAID (NOC ISSUED)' : 'ACTIVE'}\n` +
      `*Paid EMIs:* ${paidCount} of ${tenureMonths}\n` +
      `*Remaining Balance:* ₹${remainingBalance.toLocaleString('en-IN')}\n` +
      `*Foreclosure Payout (Today):* ₹${foreclosureResult.totalForeclosureSettlement.toLocaleString('en-IN')} (Net Savings: ₹${foreclosureResult.netCompanySavings.toLocaleString('en-IN')})\n\n` +
      `_Generated via Adrino Heavy Equipment & Fleet ERP_`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  // Mark Loan as Closed / Foreclosed
  const handleMarkAsClosed = () => {
    if (!onUpdateLoan) return;
    const updated: AssetLoan = {
      ...loan,
      status: 'closed',
      remainingBalance: 0,
      paidEmisCount: tenureMonths,
      nocNumber: loan.nocNumber || `NOC-${loan.financerName?.slice(0, 3).toUpperCase() || 'BNK'}-${Date.now().toString().slice(-6)}`,
      closureDate: new Date().toISOString().split('T')[0],
      foreclosureAmount: foreclosureResult.totalForeclosureSettlement,
    };
    onUpdateLoan(updated);
    setShowConfirmClose(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/70 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 dark:text-slate-100 flex flex-col max-h-[92vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-slate-900 text-white border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-orange-500 text-white font-mono font-bold text-xs">
                  {loan.machineCode}
                </span>
                <h3 className="text-base font-bold text-white">
                  {loan.financerName || 'Financing Facility'}
                </h3>
                {isClosed ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase">
                    Closed / NOC
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-black uppercase">
                    Active Facility
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Loan A/c: {loan.loanAccountNo} • Principal: {formatCurrency(principal)} @ {annualRate}% p.a.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShareWhatsApp}
              className="p-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40 rounded-xl transition"
              title="Share Loan Status on WhatsApp"
            >
              <Share2 className="w-4 h-4" />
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

        {/* Tab Controls Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-x-auto shrink-0 gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('schedule')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                activeTab === 'schedule'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Full Amortization ({scheduleRows.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('simulator')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                activeTab === 'simulator'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Prepayment Simulator</span>
            </button>

            <button
              onClick={() => setActiveTab('foreclosure')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                activeTab === 'foreclosure'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Foreclosure Payout</span>
            </button>

            <button
              onClick={() => setActiveTab('noc')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                activeTab === 'noc'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Loan NOC & Hypothecation Release</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'schedule' && (
              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-orange-500 transition"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
            )}
            {activeTab === 'noc' && (
              <button
                onClick={handlePrint}
                className="flex items-center gap-1 px-3 py-1 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </button>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          
          {/* TAB 1: FULL AMORTIZATION TABLE */}
          {activeTab === 'schedule' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Principal</span>
                  <strong className="font-mono text-base text-slate-900 dark:text-white">{formatCurrency(principal)}</strong>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Monthly Installment</span>
                  <strong className="font-mono text-base text-rose-600 dark:text-rose-400">{formatCurrency(monthlyEmi)}</strong>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Paid So Far</span>
                  <strong className="font-mono text-base text-emerald-600 dark:text-emerald-400">
                    {paidCount} of {tenureMonths} EMIs
                  </strong>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Remaining Liability</span>
                  <strong className="font-mono text-base text-amber-600 dark:text-amber-400">{formatCurrency(remainingBalance)}</strong>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 text-[10px] uppercase font-bold sticky top-0 backdrop-blur-sm">
                      <tr>
                        <th className="py-2.5 px-3">Inst #</th>
                        <th className="py-2.5 px-3">Due Date</th>
                        <th className="py-2.5 px-3 text-right">Opening Bal</th>
                        <th className="py-2.5 px-3 text-right">EMI Amount</th>
                        <th className="py-2.5 px-3 text-right">Principal</th>
                        <th className="py-2.5 px-3 text-right">Interest</th>
                        <th className="py-2.5 px-3 text-right">Closing Bal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px] font-mono">
                      {scheduleRows.map((row) => {
                        const isPastPaid = row.installmentNo <= paidCount;
                        return (
                          <tr
                            key={row.installmentNo}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition ${
                              isPastPaid ? 'bg-emerald-500/5 text-slate-500 dark:text-slate-400' : ''
                            }`}
                          >
                            <td className="py-2 px-3 font-bold">
                              <span className="flex items-center gap-1">
                                {isPastPaid && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                                #{row.installmentNo}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-sans">{formatDate(row.dueDate)}</td>
                            <td className="py-2 px-3 text-right">{formatCurrency(row.openingBalance)}</td>
                            <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">
                              {formatCurrency(row.emiAmount)}
                            </td>
                            <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(row.principalPortion)}
                            </td>
                            <td className="py-2 px-3 text-right text-amber-600 dark:text-amber-400">
                              {formatCurrency(row.interestPortion)}
                            </td>
                            <td className="py-2 px-3 text-right font-bold">
                              {formatCurrency(row.closingBalance)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRE-PAYMENT & SAVINGS SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-orange-50/60 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-orange-950 dark:text-orange-200">
                      Lump-Sum Pre-Payment & Interest Savings Simulator
                    </h4>
                    <p className="text-xs text-orange-800 dark:text-orange-300">
                      Simulate paying down a chunk of principal today to cut future interest costs.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-xl border border-orange-200 dark:border-orange-900">
                    <button
                      onClick={() => setPrepaymentStrategy('reduce_tenure')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        prepaymentStrategy === 'reduce_tenure'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Reduce Tenure (Early Close)
                    </button>
                    <button
                      onClick={() => setPrepaymentStrategy('reduce_emi')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        prepaymentStrategy === 'reduce_emi'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Reduce Monthly EMI
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-orange-200 dark:border-orange-900/50">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Current Outstanding Principal:
                    </label>
                    <div className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                      {formatCurrency(remainingBalance)}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Pre-Payment Lump Sum (₹):
                    </label>
                    <input
                      type="number"
                      step="10000"
                      min="10000"
                      max={remainingBalance}
                      value={prepaymentAmount}
                      onChange={(e) => setPrepaymentAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold text-xs focus:ring-1 focus:ring-orange-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      New Adjusted Principal:
                    </label>
                    <div className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(prepaymentResult.revisedBalance)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Simulation Impact KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl">
                  <span className="text-[10px] text-emerald-800 dark:text-emerald-300 uppercase font-black block">
                    Total Interest Saved
                  </span>
                  <div className="font-mono font-black text-lg text-emerald-900 dark:text-emerald-200 mt-1">
                    {formatCurrency(prepaymentResult.totalInterestSaved)}
                  </div>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                    {prepaymentResult.percentageInterestSaved}% less interest
                  </span>
                </div>

                {prepaymentStrategy === 'reduce_tenure' ? (
                  <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-2xl">
                    <span className="text-[10px] text-indigo-800 dark:text-indigo-300 uppercase font-black block">
                      Loan Closes Early By
                    </span>
                    <div className="font-mono font-black text-lg text-indigo-900 dark:text-indigo-200 mt-1">
                      {prepaymentResult.tenureMonthsSaved} Months
                    </div>
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-bold">
                      {prepaymentResult.newRemainingEmis} EMIs remaining (was {remainingEmis})
                    </span>
                  </div>
                ) : (
                  <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 rounded-2xl">
                    <span className="text-[10px] text-indigo-800 dark:text-indigo-300 uppercase font-black block">
                      New Reduced Monthly EMI
                    </span>
                    <div className="font-mono font-black text-lg text-indigo-900 dark:text-indigo-200 mt-1">
                      {formatCurrency(prepaymentResult.newMonthlyEmi)}
                    </div>
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-bold">
                      Saves {formatCurrency(prepaymentResult.monthlyEmiReduction)}/month
                    </span>
                  </div>
                )}

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                    Unadjusted Future Interest
                  </span>
                  <div className="font-mono font-bold text-base text-slate-800 dark:text-slate-200 mt-1">
                    {formatCurrency(prepaymentResult.originalFutureInterest)}
                  </div>
                  <span className="text-[10px] text-slate-400">Scheduled under base plan</span>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">
                    New Future Interest
                  </span>
                  <div className="font-mono font-bold text-base text-emerald-600 dark:text-emerald-400 mt-1">
                    {formatCurrency(prepaymentResult.newFutureInterest)}
                  </div>
                  <span className="text-[10px] text-slate-400">Post pre-payment</span>
                </div>
              </div>

              {/* Revised Schedule Preview Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-4 py-2 bg-slate-900 text-white text-xs font-bold flex items-center justify-between">
                  <span>Revised Amortization Schedule Post-Prepayment ({prepaymentResult.revisedSchedule.length} Months)</span>
                  <span className="text-orange-400 text-[10px] font-mono">Strategy: {prepaymentStrategy}</span>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Month</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3 text-right">Opening</th>
                        <th className="py-2 px-3 text-right">EMI</th>
                        <th className="py-2 px-3 text-right">Principal</th>
                        <th className="py-2 px-3 text-right">Interest</th>
                        <th className="py-2 px-3 text-right">Closing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                      {prepaymentResult.revisedSchedule.map((row) => (
                        <tr key={row.installmentNo} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-1.5 px-3 font-bold text-orange-600 dark:text-orange-400">#{row.installmentNo}</td>
                          <td className="py-1.5 px-3 font-sans text-slate-500">{formatDate(row.dueDate)}</td>
                          <td className="py-1.5 px-3 text-right">{formatCurrency(row.openingBalance)}</td>
                          <td className="py-1.5 px-3 text-right font-bold text-slate-900 dark:text-white">{formatCurrency(row.emiAmount)}</td>
                          <td className="py-1.5 px-3 text-right text-emerald-600">{formatCurrency(row.principalPortion)}</td>
                          <td className="py-1.5 px-3 text-right text-amber-600">{formatCurrency(row.interestPortion)}</td>
                          <td className="py-1.5 px-3 text-right font-bold">{formatCurrency(row.closingBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FORECLOSURE SETTLEMENT PAYOUT */}
          {activeTab === 'foreclosure' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-emerald-400" />
                      Foreclosure & Full Loan Early Settlement Calculator
                    </h4>
                    <p className="text-xs text-slate-400">
                      Determine the exact settlement amount required to fully close the loan today and release the bank hypothecation.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 font-semibold">Bank Preclosure Fee (%):</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="10"
                      value={foreclosureChargePercent}
                      onChange={(e) => setForeclosureChargePercent(Math.max(0, Number(e.target.value)))}
                      className="w-16 p-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono font-bold text-white text-center focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Outstanding Principal</span>
                    <strong className="text-lg font-mono text-white block mt-1">{formatCurrency(foreclosureResult.outstandingPrincipal)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Preclosure Fee ({foreclosureChargePercent}%)</span>
                    <strong className="text-base font-mono text-amber-400 block mt-1">{formatCurrency(foreclosureResult.foreclosureChargeAmount)}</strong>
                    <span className="text-[9px] text-slate-500">+ {formatCurrency(foreclosureResult.gstOnCharge)} (18% GST)</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Future Interest Avoided</span>
                    <strong className="text-base font-mono text-emerald-400 block mt-1">{formatCurrency(foreclosureResult.futureInterestAvoided)}</strong>
                    <span className="text-[9px] text-slate-500">over {remainingEmis} remaining EMIs</span>
                  </div>
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                    <span className="text-[10px] text-emerald-400 uppercase font-black block">Net Company Savings</span>
                    <strong className="text-lg font-mono text-emerald-300 block mt-1">{formatCurrency(foreclosureResult.netCompanySavings)}</strong>
                  </div>
                </div>
              </div>

              {/* Settlement Payout Summary Card */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                  <div>
                    <span className="text-xs uppercase font-bold text-slate-500 dark:text-slate-400">Total Final Settlement Amount</span>
                    <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1">
                      {formatCurrency(foreclosureResult.totalForeclosureSettlement)}
                    </div>
                  </div>
                  {!isClosed ? (
                    <button
                      onClick={() => setShowConfirmClose(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Settle & Mark Loan as Closed (Issue NOC)</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Loan Closed & Fully Settled</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span>Loan Facility:</span>
                      <strong className="text-slate-900 dark:text-white">{loan.financerName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Loan Account No:</span>
                      <strong className="font-mono text-slate-900 dark:text-white">{loan.loanAccountNo}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Machine Asset:</span>
                      <strong className="text-slate-900 dark:text-white">{loan.machineCode} • {loan.machineName}</strong>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span>Outstanding Principal:</span>
                      <strong className="font-mono text-slate-900 dark:text-white">{formatCurrency(foreclosureResult.outstandingPrincipal)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Bank Foreclosure Charges + GST:</span>
                      <strong className="font-mono text-amber-600">{formatCurrency(foreclosureResult.foreclosureChargeAmount + foreclosureResult.gstOnCharge)}</strong>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
                      <span>Net Cash Savings:</span>
                      <strong className="font-mono">{formatCurrency(foreclosureResult.netCompanySavings)}</strong>
                    </div>
                  </div>
                </div>

                {showConfirmClose && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl space-y-2">
                    <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                      Confirm Full Settlement & Foreclosure Closure:
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      This will mark the loan facility as <strong>CLOSED</strong>, zero out remaining liability, generate the official NOC Certificate, and update the fleet ledger.
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={handleMarkAsClosed}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                      >
                        Confirm Foreclosure & Generate NOC
                      </button>
                      <button
                        onClick={() => setShowConfirmClose(false)}
                        className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: OFFICIAL PRINTABLE LOAN NOC & HYPOTHECATION RELEASE */}
          {activeTab === 'noc' && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-2xl flex items-center justify-between text-xs text-blue-900 dark:text-blue-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>
                    Official Loan No Objection Certificate (NOC) & RTO Hypothecation Release statement. Ready for print or official bank archiving.
                  </span>
                </div>
                <button
                  onClick={handlePrint}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition text-xs flex items-center gap-1 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print NOC</span>
                </button>
              </div>

              {/* Printable Document Sheet */}
              <div
                ref={printRef}
                className="bg-white text-slate-900 p-8 sm:p-10 rounded-2xl border border-slate-300 shadow-md font-serif space-y-6 max-w-2xl mx-auto print:m-0 print:p-0 print:border-none print:shadow-none"
              >
                {/* Certificate Letterhead */}
                <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                  <div className="flex justify-center mb-2">
                    <PrintableCompanyLogo
                      logoUrl={settings.logoUrl}
                      alt={settings.companyName}
                      className="h-12 w-auto object-contain"
                      fallbackVariant="badge"
                    />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-sans text-slate-950">
                    {settings.companyName || 'ADRINO CONSTRUCTIONS'}
                  </h2>
                  <p className="text-xs text-slate-600 font-sans">
                    {settings.tagline || 'Heavy Commercial Vehicle & Construction Fleet Management'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    {settings.address} • Phone: {settings.phone} • GSTIN: {settings.gstin}
                  </p>
                </div>

                <div className="text-center space-y-1 py-1">
                  <span className="inline-block px-4 py-1 rounded-full bg-slate-100 border border-slate-300 text-xs font-sans font-black tracking-widest uppercase">
                    NO OBJECTION & LOAN CLOSURE CERTIFICATE
                  </span>
                  <div className="text-[11px] font-sans text-slate-500 mt-1">
                    Certificate Ref No: <strong className="font-mono text-slate-900">{loan.nocNumber || `NOC-${loan.financerName?.slice(0, 4).toUpperCase() || 'FIN'}-${loan.loanAccountNo.slice(-6)}`}</strong>
                  </div>
                </div>

                <div className="text-xs leading-relaxed space-y-3 font-sans text-slate-800">
                  <p>
                    <strong>TO WHOMSOEVER IT MAY CONCERN / REGIONAL TRANSPORT AUTHORITY (RTO)</strong>
                  </p>

                  <p>
                    This is to certify and declare that the Commercial Vehicle & Machinery Equipment Loan facility availed for the following asset has been <strong>FULLY REPAID, SATISFIED, AND SETTLED IN FULL</strong>:
                  </p>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-3 text-xs font-sans">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Financing Bank / NBFC</span>
                      <strong className="text-slate-900">{loan.financerName || 'Commercial Bank'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Loan Account Number</span>
                      <strong className="font-mono text-slate-900">{loan.loanAccountNo}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Equipment Model & Asset</span>
                      <strong className="text-slate-900">{loan.machineName || 'Self-Loading Mixer'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Fleet Asset Code</span>
                      <strong className="font-mono text-slate-900">{loan.machineCode}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Sanctioned Principal</span>
                      <strong className="font-mono text-slate-900">{formatCurrency(principal)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Closure / Settlement Date</span>
                      <strong className="font-mono text-emerald-800">
                        {loan.closureDate ? formatDate(loan.closureDate) : formatDate(new Date().toISOString().split('T')[0])}
                      </strong>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-700">
                    All financial liabilities, principal sums, monthly interest obligations, and applicable charges connected to the above loan account have been cleared with zero outstanding balance remaining. Consequently, there is <strong>NO OBJECTION</strong> from the financing entity or the enterprise to the cancellation of hypothecation / lien endorsement on the vehicle Registration Certificate (RC Book) by the relevant Regional Transport Authority.
                  </p>
                </div>

                {/* Signatory Box */}
                <div className="pt-8 border-t border-slate-300 flex justify-between items-end text-xs font-sans">
                  <div>
                    <div className="w-24 h-10 border-b border-slate-400 flex items-end pb-1 font-mono text-[10px] text-slate-400">
                      [Bank Endorsement]
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-1">Authorized Bank Signatory</span>
                  </div>

                  <div className="text-right">
                    <div className="w-36 h-10 border-b border-slate-400 flex items-end justify-end pb-1 font-mono text-xs font-bold text-slate-800">
                      {settings.ownerName || 'Karan Kumar'}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-1">
                      Managing Partner / Fleet Owner
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono block">
                      {settings.companyName || 'ADRINO CONSTRUCTIONS'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
