import React, { useMemo, useState } from 'react';
import { ERPState, Language, LedgerTransaction } from '../types/erp';
import {
  formatCurrency,
  formatCompactCurrency,
  getDaysRemaining,
  toLocalizedDigits,
  formatDate,
} from '../utils/formatters';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from 'recharts';
import {
  Wallet,
  Truck,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Landmark,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Activity,
  PlusCircle,
  Users,
  Printer,
  Pencil,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Layers,
  Fuel,
  Receipt,
  Calendar,
} from 'lucide-react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';

interface Props {
  data: ERPState;
  lang: Language;
  onNavigateTab: (tab: string) => void;
  onNewLedgerEntry: () => void;
  onNewHmrLog: () => void;
  onNewInvoice: () => void;
  onOpenMachineQr?: (machine: any) => void;
  onOpenUniversalAction?: () => void;
  onSelectAction?: (actionKey: string) => void;
  onViewReceipt?: (tx: LedgerTransaction) => void;
  onEditReceipt?: (tx: LedgerTransaction) => void;
}

export const DashboardOverview: React.FC<Props> = ({
  data,
  lang,
  onNavigateTab,
  onNewLedgerEntry,
  onNewHmrLog,
  onNewInvoice,
  onSelectAction,
  onViewReceipt,
  onEditReceipt,
}) => {
  const [chartMode, setChartMode] = useState<'net' | 'flow'>('net');

  // 1. FINANCIAL KPI COMPUTATION
  const totalIncome = useMemo(() => {
    return data.ledger
      .filter((tx) => tx.type === 'INCOME')
      .reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [data.ledger]);

  const totalExpense = useMemo(() => {
    return data.ledger
      .filter((tx) => tx.type === 'EXPENSE' || tx.type === 'PARTNER_DRAW')
      .reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [data.ledger]);

  const netLiquidity = totalIncome - totalExpense;

  // Breakdown of Cash vs Bank vs UPI
  const liquidityBreakdown = useMemo(() => {
    let cash = 45000;
    let bank = 850000;
    let upi = 125000;
    data.ledger.forEach((tx) => {
      const amt = tx.type === 'INCOME' ? tx.amount : -tx.amount;
      if (tx.paymentMode === 'Cash') cash += amt;
      else if (tx.paymentMode === 'UPI') upi += amt;
      else bank += amt;
    });
    return { cash, bank, upi };
  }, [data.ledger]);

  // 2. 50/50 PARTNERSHIP KPI COMPUTATION
  const partnershipStats = useMemo(() => {
    const entries = data.partnershipLedger || [];
    let totalJoint = 0;
    let karanPaid = 0;
    let jayeshPaid = 0;

    entries.forEach((e) => {
      if (e.status === 'DRAFT') return;
      if (e.type === 'Settlement') return;
      const amt = Number(e.amount) || 0;
      totalJoint += amt;
      const p = (e.payee || e.payer || '').toLowerCase();
      if (p.includes('karan') || p.includes('કરણ')) {
        karanPaid += amt;
      } else {
        jayeshPaid += amt;
      }
    });

    const target50 = totalJoint / 2;
    const diff = karanPaid - target50; // Positive = Jayesh owes Karan, Negative = Karan owes Jayesh

    return {
      totalJoint,
      karanPaid,
      jayeshPaid,
      target50,
      diff,
      entryCount: entries.length,
    };
  }, [data.partnershipLedger]);

  // 3. FLEET KPI COMPUTATION
  const totalFleet = data.machines.length;
  const activeFleet = data.machines.filter((m) => m.status === 'active').length;
  const maintenanceFleet = data.machines.filter((m) => m.status === 'maintenance').length;
  const utilization = totalFleet > 0 ? Math.round((activeFleet / totalFleet) * 100) : 0;
  const totalHmrHours = useMemo(() => {
    return (data.hmrLogs || []).reduce((acc, log) => acc + (log.workedHours || 0), 0);
  }, [data.hmrLogs]);

  // 4. RECEIVABLES & DUES
  const outstandingReceivables = useMemo(() => {
    return data.contracts.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);
  }, [data.contracts]);

  const upcomingEmi = useMemo(() => {
    return data.loans
      .filter((l) => l.status === 'active')
      .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);
  }, [data.loans]);

  const pendingPayroll = useMemo(() => {
    return (data.payroll || [])
      .filter((p) => (p.paymentStatus || '').toUpperCase() !== 'PAID')
      .reduce((sum, p) => sum + (p.netSalaryPaid || 0), 0);
  }, [data.payroll]);

  // 5. ACTIONABLE ALERTS (Maintenance, Expiries, Dues)
  const alerts = useMemo(() => {
    const list: Array<{ label: string; priority: 'high' | 'medium'; tag: string; actionTab: string }> = [];

    data.machines.forEach((m) => {
      const fitDays = getDaysRemaining(m.fitnessExpiry);
      if (fitDays <= 15) {
        list.push({
          label: `${m.code} (${m.name}): Fitness Expiry in ${fitDays > 0 ? `${fitDays}d` : 'EXPIRED'}`,
          priority: 'high',
          tag: 'Fitness',
          actionTab: 'fleet',
        });
      }
      const insDays = getDaysRemaining(m.insuranceExpiry);
      if (insDays <= 15) {
        list.push({
          label: `${m.code} (${m.name}): Insurance Due in ${insDays > 0 ? `${insDays}d` : 'EXPIRED'}`,
          priority: 'high',
          tag: 'Insurance',
          actionTab: 'fleet',
        });
      }
    });

    if (upcomingEmi > 0) {
      list.push({
        label: `Active EMI Installments: ${formatCompactCurrency(upcomingEmi, '₹', lang)} Scheduled`,
        priority: 'medium',
        tag: 'Loan EMI',
        actionTab: 'loans',
      });
    }

    if (outstandingReceivables > 100000) {
      list.push({
        label: `Client Outstanding Receivables: ${formatCompactCurrency(outstandingReceivables, '₹', lang)} Pending`,
        priority: 'medium',
        tag: 'Receivables',
        actionTab: 'contracts',
      });
    }

    return list.slice(0, 4);
  }, [data.machines, upcomingEmi, outstandingReceivables, lang]);

  // 6. 7-DAY FLOW TREND DATA
  const trendData = useMemo(() => {
    const today = new Date();
    const map: Record<string, { date: string; income: number; expense: number; net: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const shortDate = d.toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN', {
        weekday: 'short',
        day: 'numeric',
      });
      map[key] = { date: shortDate, income: 0, expense: 0, net: 0 };
    }
    data.ledger.forEach((tx) => {
      if (map[tx.date]) {
        if (tx.type === 'INCOME') {
          map[tx.date].income += tx.amount || 0;
          map[tx.date].net += tx.amount || 0;
        } else {
          map[tx.date].expense += tx.amount || 0;
          map[tx.date].net -= tx.amount || 0;
        }
      }
    });
    return Object.values(map);
  }, [data.ledger, lang]);

  // 7. NEWEST TRANSACTIONS AND VOUCHERS FIRST
  const recentTransactions = useMemo(() => {
    const getTxTimestamp = (tx: any): number => {
      if (tx?.createdAt) {
        const t = new Date(tx.createdAt).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      const digits = String(tx?.id || '').replace(/\D/g, '');
      if (digits.length >= 10) {
        const n = Number(digits.slice(0, 13));
        if (!isNaN(n) && n > 1000000000) return n;
      }
      return 0;
    };

    // Sort descending (newest first)
    return [...data.ledger].sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      if (timeA !== timeB) return timeB - timeA;
      const subA = getTxTimestamp(a);
      const subB = getTxTimestamp(b);
      if (subA !== subB) return subB - subA;
      return (b.id || '').localeCompare(a.id || '');
    });
  }, [data.ledger]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 px-2 sm:px-4">
      {/* 1. EXECUTIVE HERO COMMAND BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white p-5 sm:p-7 shadow-2xl border border-slate-700/60">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-gradient-to-br from-orange-500/20 to-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-56 h-56 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PrintableCompanyLogo
              logoUrl={data.settings.logoUrl}
              alt={data.settings.companyName || 'Company Logo'}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-orange-500/30 p-1 bg-slate-800/80 shadow-lg shrink-0"
              fallbackVariant="badge"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  {data.settings.companyName || 'Adrino Constructions ERP'}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  {lang === 'gu' ? 'ક્લાઉડ લાઈવ' : 'Cloud Live'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                {data.settings.tagline || 'Heavy Earthmoving, Hydraulic Machinery & Joint Operations'}
              </p>
              <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-orange-400" />
                  {new Date().toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-300 font-mono">
                  {data.ledger.length} {lang === 'gu' ? 'વાઉચર્સ નોંધાયેલ' : 'Total Vouchers'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Launchpad Buttons */}
          <div className="flex items-center flex-wrap gap-2 w-full md:w-auto pt-2 md:pt-0">
            <button
              onClick={onNewLedgerEntry}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{lang === 'gu' ? '+ નવું કેશ વાઉચર' : '+ New Voucher'}</span>
            </button>
            <button
              onClick={() => onNavigateTab('50_50_partnership')}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold text-xs shadow-md transition active:scale-95"
            >
              <Users className="w-4 h-4 text-indigo-400" />
              <span>{lang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : '50/50 Partner'}</span>
            </button>
            <button
              onClick={onNewHmrLog}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold transition"
            >
              <Fuel className="w-4 h-4 text-amber-400" />
              <span>{lang === 'gu' ? 'HMR લોગ' : 'HMR Log'}</span>
            </button>
            <button
              onClick={onNewInvoice}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold transition"
            >
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>{lang === 'gu' ? 'ઇનવોઇસ' : 'Invoice'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. ATTRACTIVE 4-TILE PRIMARY KPI GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tile 1: Net Liquidity & Treasury */}
        <div
          onClick={() => onNavigateTab('ledger')}
          className="group relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-blue-500/40 transition-all duration-300 cursor-pointer active:scale-98"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-inner">
              <Wallet className="w-5 h-5" />
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-full ${
                netLiquidity >= 0
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {netLiquidity >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {netLiquidity >= 0 ? 'Surplus' : 'Deficit'}
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
              {lang === 'gu' ? 'કુલ રોકડ શિલક (નેટ)' : 'Net Treasury & Cash'}
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              {formatCurrency(netLiquidity, '₹', lang)}
            </h3>
          </div>

          {/* Sub breakdown */}
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>Bank: {formatCompactCurrency(liquidityBreakdown.bank, '₹', lang)}</span>
            <span>Cash: {formatCompactCurrency(liquidityBreakdown.cash, '₹', lang)}</span>
            <span>UPI: {formatCompactCurrency(liquidityBreakdown.upi, '₹', lang)}</span>
          </div>
        </div>

        {/* Tile 2: 50/50 Partnership Status */}
        <div
          onClick={() => onNavigateTab('50_50_partnership')}
          className="group relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-indigo-500/40 transition-all duration-300 cursor-pointer active:scale-98"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">
              50:50 Joint
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
              {lang === 'gu' ? '૫૦/૫૦ ભાગીદારી ખર્ચ' : 'Joint Expenses Pool'}
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              {formatCurrency(partnershipStats.totalJoint, '₹', lang)}
            </h3>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] flex items-center justify-between">
            <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
              {Math.abs(partnershipStats.diff) < 1
                ? (lang === 'gu' ? 'સંપૂર્ણ સરભર (Settled)' : 'Fully Balanced')
                : partnershipStats.diff > 0
                ? (lang === 'gu' ? `જયેશ ચૂકવશે કરણને: ${formatCompactCurrency(partnershipStats.diff, '₹', lang)}` : `Jayesh owes Karan: ${formatCompactCurrency(partnershipStats.diff, '₹', lang)}`)
                : (lang === 'gu' ? `કરણ ચૂકવશે જયેશને: ${formatCompactCurrency(Math.abs(partnershipStats.diff), '₹', lang)}` : `Karan owes Jayesh: ${formatCompactCurrency(Math.abs(partnershipStats.diff), '₹', lang)}`)}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
        </div>

        {/* Tile 3: Fleet Assets & Operational Health */}
        <div
          onClick={() => onNavigateTab('fleet')}
          className="group relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-emerald-500/40 transition-all duration-300 cursor-pointer active:scale-98"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
              <Truck className="w-5 h-5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {utilization}% Active
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
              {lang === 'gu' ? 'મશીનરી કાફલો (સક્રિય)' : 'Active Fleet Machines'}
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              {toLocalizedDigits(activeFleet, lang)} / {toLocalizedDigits(totalFleet, lang)}{' '}
              <span className="text-xs font-bold text-slate-400">Units</span>
            </h3>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{maintenanceFleet > 0 ? `${maintenanceFleet} in Workshop` : 'All Healthy'}</span>
            <span className="font-mono">{toLocalizedDigits(totalHmrHours, lang)} HMR hrs</span>
          </div>
        </div>

        {/* Tile 4: Receivables & Pending Dues */}
        <div
          onClick={() => onNavigateTab('contracts')}
          className="group relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-purple-500/40 transition-all duration-300 cursor-pointer active:scale-98"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-inner">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
              Receivables
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
              {lang === 'gu' ? 'ક્લાયન્ટ બાકી લહેણું' : 'Client Receivables'}
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              {formatCurrency(outstandingReceivables, '₹', lang)}
            </h3>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>EMI Obligation:</span>
            <span className="font-mono font-bold text-amber-500">
              {formatCompactCurrency(upcomingEmi, '₹', lang)}/mo
            </span>
          </div>
        </div>
      </div>

      {/* 3. ALERTS & ACTION REQUIRED STRIP */}
      {alerts.length > 0 && (
        <div className="rounded-3xl bg-slate-900 dark:bg-slate-800/90 text-white p-4 sm:p-5 shadow-lg border border-slate-700/50">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                  {lang === 'gu' ? 'મહત્વપૂર્ણ ચેતવણીઓ અને સમયમર્યાદા' : 'Actionable Expiries & Tasks'}
                </h4>
                <p className="text-[10px] text-slate-400">Compliance fitness, insurance & due notifications</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20">
              {alerts.length} Pending
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {alerts.map((alert, idx) => (
              <div
                key={idx}
                onClick={() => onNavigateTab(alert.actionTab)}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/40 cursor-pointer transition active:scale-98"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      alert.priority === 'high' ? 'bg-rose-500 animate-ping' : 'bg-amber-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-100 truncate">{alert.label}</p>
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      {alert.tag}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. FINANCIAL FLOW PULSE (CHART SECTION) */}
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                {lang === 'gu' ? 'નાણાકીય પ્રવાહ અને રોકડ પ્રવાહ' : '7-Day Financial Cashflow Pulse'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Visual breakdown of inflows, outflows, and net balances across operations
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs font-bold">
            <button
              onClick={() => setChartMode('net')}
              className={`px-3 py-1.5 rounded-xl transition ${
                chartMode === 'net'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Net Flow
            </button>
            <button
              onClick={() => setChartMode('flow')}
              className={`px-3 py-1.5 rounded-xl transition ${
                chartMode === 'flow'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Inflow vs Outflow
            </button>
          </div>
        </div>

        <div className="h-48 sm:h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-2xl border border-slate-700 shadow-xl text-xs space-y-1">
                        <p className="font-bold text-slate-300">{d.date}</p>
                        <p className="text-emerald-400">Inflow: ₹{Number(d.income).toLocaleString()}</p>
                        <p className="text-rose-400">Outflow: ₹{Number(d.expense).toLocaleString()}</p>
                        <p className="text-blue-400 font-bold border-t border-slate-800 pt-1">
                          Net: ₹{Number(d.net).toLocaleString()}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {chartMode === 'net' ? (
                <Area
                  type="monotone"
                  dataKey="net"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fill="url(#netGrad)"
                />
              ) : (
                <>
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#incomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    fill="url(#expenseGrad)"
                  />
                </>
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. RECENT REAL-TIME VOUCHERS & ENTRIES STREAM (NEWEST FIRST) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                {lang === 'gu' ? 'તાજેતરના વાઉચર્સ અને એન્ટ્રીઓ (નવા પહેલા)' : 'Recent Vouchers (Newest First)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct view, edit receipt, or print cashbook vouchers
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('ledger')}
            className="flex items-center gap-1 text-xs font-black text-orange-600 dark:text-orange-400 hover:underline"
          >
            <span>{lang === 'gu' ? 'બધા જુઓ' : 'View Master Ledger'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
              No transactions recorded yet.
            </p>
            <button
              onClick={onNewLedgerEntry}
              className="mt-3 px-4 py-2 rounded-xl bg-orange-500 text-white font-bold text-xs"
            >
              + Create First Voucher
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.slice(0, 8).map((tx) => {
              const isIncome = tx.type === 'INCOME';
              const isSettlement = tx.type === 'TRANSFER' || tx.type === 'PARTNER_DRAW';

              return (
                <div
                  key={tx.id}
                  className="py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-2xl px-2.5 transition"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : isSettlement
                          ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpRight className="w-5 h-5" />
                      ) : isSettlement ? (
                        <Users className="w-5 h-5" />
                      ) : (
                        <ArrowDownRight className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-black text-slate-900 dark:text-white">
                          {tx.serialRef || tx.id.slice(-6)}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isIncome
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : isSettlement
                              ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {tx.category || tx.type}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {formatDate(tx.date)}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate mt-0.5">
                        {tx.partyName}
                      </p>
                      {tx.narration && (
                        <p className="text-[11px] text-slate-400 truncate italic mt-0.5">
                          {tx.narration}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right side: Amount and 1-Click Receipt / Edit Buttons */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <div className="text-left sm:text-right">
                      <p
                        className={`text-sm sm:text-base font-black font-mono ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isSettlement
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, '₹', lang)}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {tx.paymentMode || 'Bank'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* View & Print Official Receipt */}
                      <button
                        onClick={() => onViewReceipt && onViewReceipt(tx)}
                        className="px-2.5 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500 text-orange-600 hover:text-white text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                        title="View & Print Official Receipt"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{lang === 'gu' ? 'પ્રિન્ટ' : 'Print'}</span>
                      </button>

                      {/* Edit Voucher / Receipt */}
                      <button
                        onClick={() => onEditReceipt && onEditReceipt(tx)}
                        className="px-2.5 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-600 hover:text-white text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                        title="Edit Voucher / Receipt"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{lang === 'gu' ? 'સુધારો' : 'Edit'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
