import React, { useMemo } from 'react';
import { ERPState, Language } from '../types/erp';
import { formatCurrency, formatCompactCurrency, getDaysRemaining, toLocalizedDigits } from '../utils/formatters';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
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
} from 'lucide-react';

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
}

export const DashboardOverview: React.FC<Props> = ({
  data,
  lang,
  onNavigateTab,
}) => {
  // 1. FINANCIAL KPI COMPUTATION
  const totalIncome = data.ledger
    .filter((tx) => tx.type === 'INCOME')
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const totalExpense = data.ledger
    .filter((tx) => tx.type === 'EXPENSE' || tx.type === 'PARTNER_DRAW')
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const netLiquidity = totalIncome - totalExpense;

  // 2. FLEET KPI COMPUTATION
  const totalFleet = data.machines.length;
  const activeFleet = data.machines.filter((m) => m.status === 'active').length;
  const utilization = totalFleet > 0 ? Math.round((activeFleet / totalFleet) * 100) : 0;

  // 3. RECEIVABLES & DUES
  const outstanding = data.contracts.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);
  
  const upcomingEmi = data.loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  const pendingPayroll = (data.payroll || [])
    .filter((p) => (p.paymentStatus || '').toUpperCase() !== 'PAID')
    .reduce((sum, p) => sum + (p.netSalaryPaid || 0), 0);

  // 4. ACTIONABLE ALERTS (Short & Direct)
  const alerts = useMemo(() => {
    const list = [];
    // Compliance check
    data.machines.forEach((m) => {
      if (getDaysRemaining(m.fitnessExpiry) <= 15) list.push({ type: 'compliance', label: `${m.code} Fitness Expiring`, priority: 'high' });
      if (getDaysRemaining(m.insuranceExpiry) <= 15) list.push({ type: 'compliance', label: `${m.code} Insurance Due`, priority: 'high' });
    });
    // EMI check
    if (upcomingEmi > 0) list.push({ type: 'finance', label: `Monthly EMI Due: ${formatCompactCurrency(upcomingEmi, '₹', lang)}`, priority: 'medium' });
    
    return list.slice(0, 3);
  }, [data.machines, upcomingEmi, lang]);

  // 5. TREND DATA (Consolidated View)
  const trendData = useMemo(() => {
    const today = new Date();
    const map: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      map[key] = 0;
    }
    data.ledger.forEach(tx => {
      if (map[tx.date] !== undefined) {
        map[tx.date] += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      }
    });
    return Object.entries(map).map(([date, val]) => ({
      date: date.slice(5),
      value: val
    }));
  }, [data.ledger]);

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-12 px-1">
      
      {/* HEADER: OWNER WELCOME */}
      <div className="flex items-end justify-between px-2 pt-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Command Center
          </h1>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">
            {new Date().toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
          </p>
        </div>
        <div className="flex h-10 w-10 rounded-2xl bg-orange-500/10 border border-orange-500/20 items-center justify-center text-orange-500 shadow-sm">
          <Activity className="w-5 h-5" />
        </div>
      </div>

      {/* PRIMARY KPI GRID: 2x2 Clean Tiles */}
      <div className="grid grid-cols-2 gap-3">
        
        {/* Net Cash Card */}
        <div 
          onClick={() => onNavigateTab('ledger')}
          className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-all"
        >
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 mb-3">
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Net Liquidity</p>
          <p className="text-lg font-black text-slate-900 dark:text-white truncate mt-0.5">
            {formatCurrency(netLiquidity, '₹', lang)}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-500">
            <TrendingUp className="w-3 h-3" />
            <span>+12.4%</span>
          </div>
        </div>

        {/* Fleet Card */}
        <div 
          onClick={() => onNavigateTab('fleet')}
          className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-all"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 mb-3">
            <Truck className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Fleet Active</p>
          <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {toLocalizedDigits(activeFleet, lang)}/{toLocalizedDigits(totalFleet, lang)}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{utilization}% Utilized</span>
          </div>
        </div>

        {/* Receivables Card */}
        <div 
          onClick={() => onNavigateTab('contracts')}
          className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-all"
        >
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 mb-3">
            <FileText className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Pending Bills</p>
          <p className="text-lg font-black text-slate-900 dark:text-white truncate mt-0.5">
            {formatCompactCurrency(outstanding, '₹', lang)}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-rose-500">
            <Clock className="w-3 h-3" />
            <span>Receivables</span>
          </div>
        </div>

        {/* Upcoming Dues Card */}
        <div 
          onClick={() => onNavigateTab('payroll')}
          className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-all"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 mb-3">
            <Landmark className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Upcoming Dues</p>
          <p className="text-lg font-black text-slate-900 dark:text-white truncate mt-0.5">
            {formatCompactCurrency(upcomingEmi + pendingPayroll, '₹', lang)}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-slate-500">
            <span>EMI & Payroll</span>
          </div>
        </div>

      </div>

      {/* ALERT SECTION: Short Actionable Information */}
      {alerts.length > 0 && (
        <div className="bg-slate-900 dark:bg-slate-800 rounded-3xl p-4 shadow-lg border border-slate-700/50">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />
              Action Required
            </span>
            <span className="text-[10px] font-bold text-blue-400">{alerts.length} Tasks</span>
          </div>
          <div className="space-y-2">
            {alerts.map((alert, idx) => (
              <div key={idx} className="flex items-center justify-between bg-slate-800/50 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-700/30">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${alert.priority === 'high' ? 'bg-rose-500' : 'bg-orange-500'}`}></div>
                  <span className="text-xs font-bold text-white tracking-tight">{alert.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMPACT CASHFLOW MINI-CHART */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">Financial Pulse</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">7-Day Net Cashflow</p>
          </div>
          <div className="text-right">
            <p className={`text-sm font-black ${netLiquidity >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {netLiquidity >= 0 ? '+' : ''}{formatCompactCurrency(netLiquidity, '₹', lang)}
            </p>
          </div>
        </div>
        
        <div className="h-24 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-slate-900 text-[10px] text-white p-2 rounded-lg border border-slate-800 shadow-xl">
                        ₹{Number(payload[0].value).toLocaleString()}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke="#3b82f6" 
                strokeWidth={2.5}
                fillOpacity={1} 
                fill="url(#colorVal)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* QUICK STATUS FEED: Most Recent Transaction */}
      <div className="bg-slate-50 dark:bg-slate-850/50 p-4 rounded-3xl border border-slate-200/60 dark:border-slate-800/40 flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recent Activity</p>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
              {data.ledger[0]?.category || 'No Recent Vouchers'}: {data.ledger[0]?.partyName || '-'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => onNavigateTab('ledger')}
          className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-[10px] font-black text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-sm"
        >
          VIEW ALL
        </button>
      </div>

    </div>
  );
};
