import React, { useState, useMemo } from 'react';
import { AssetCategoryBudget, LedgerTransaction, CompanySettings, Language } from '../types/erp';
import { Target, TrendingUp, AlertTriangle, Save, CheckCircle2, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

interface Props {
  ledger: LedgerTransaction[];
  budgets: AssetCategoryBudget[];
  settings: CompanySettings;
  lang?: Language;
  onUpdateBudgets: (newBudgets: AssetCategoryBudget[]) => void;
}

const DEFAULT_CATEGORIES = [
  'Machinery Maintenance & Spares',
  'Diesel & Bulk Fuel',
  'Operator & Driver Wages',
  'Asset Loan EMI',
  'Site Travel & Food',
  'Lubricants & Consumables',
  'Other Operations'
];

export const ProjectBudgeting: React.FC<Props> = ({ ledger, budgets = [], settings, lang, onUpdateBudgets }) => {
  const [localBudgets, setLocalBudgets] = useState<AssetCategoryBudget[]>(
    DEFAULT_CATEGORIES.map(cat => ({
      category: cat,
      monthlyLimit: budgets.find(b => b.category === cat)?.monthlyLimit || 0
    }))
  );
  
  const [isSaved, setIsSaved] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthDisplay = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Calculate actual expenses for the current month per category
  const currentMonthExpenses = useMemo(() => {
    const expenses: Record<string, number> = {};
    DEFAULT_CATEGORIES.forEach(c => (expenses[c] = 0));

    ledger.forEach(tx => {
      if (tx.type === 'EXPENSE' && tx.date.startsWith(currentMonth)) {
        if (expenses[tx.category] !== undefined) {
          expenses[tx.category] += tx.amount;
        } else {
          expenses[tx.category] = tx.amount;
        }
      }
    });
    return expenses;
  }, [ledger, currentMonth]);

  const handleLimitChange = (category: string, value: string) => {
    const numValue = parseInt(value.replace(/[^0-9]/g, ''), 10) || 0;
    setLocalBudgets(prev =>
      prev.map(b => (b.category === category ? { ...b, monthlyLimit: numValue } : b))
    );
    setIsSaved(false);
  };

  const handleSave = () => {
    onUpdateBudgets(localBudgets);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const totalBudget = localBudgets.reduce((acc, b) => acc + b.monthlyLimit, 0);
  const totalSpent = Object.values(currentMonthExpenses).reduce((acc, val) => acc + val, 0);
  const totalProgress = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: BUDGET & SPENDING CONTROL (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-orange-600 via-amber-600 to-amber-700 p-6 sm:p-7 text-white shadow-xl shadow-orange-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Target className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-100">
            Monthly Expense Caps & Variance Control • {monthDisplay}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {formatCurrency(totalSpent)}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              Cap: {formatCurrency(totalBudget)}
            </span>
          </div>

          {/* Utilization bar */}
          <div className="space-y-1.5 mt-3 pt-3 border-t border-white/20">
            <div className="flex justify-between text-xs font-semibold text-amber-100">
              <span>Overall Utilization</span>
              <span className="font-bold text-white font-mono">{totalProgress.toFixed(1)}%</span>
            </div>
            <div className="w-full h-2.5 bg-black/20 rounded-full overflow-hidden p-0.5 border border-white/20">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  totalProgress > 100 ? 'bg-rose-300' : totalProgress > 80 ? 'bg-amber-200' : 'bg-emerald-300'
                }`}
                style={{ width: `${Math.min(totalProgress, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. CONTROLS HEADER BAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-3 rounded-[2rem] border border-slate-800">
        <div className="flex items-center gap-2 px-3">
          <Wallet className="w-4 h-4 text-orange-500" />
          <span className="text-xs font-bold text-white">Operational Expense Categories ({localBudgets.length})</span>
        </div>

        <button
          onClick={handleSave}
          className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md ${
            isSaved
              ? 'bg-emerald-500 text-white shadow-emerald-500/20'
              : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/20'
          }`}
        >
          {isSaved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{isSaved ? 'Budgets Saved' : 'Save Budgets'}</span>
        </button>
      </div>

      {/* 3. CATEGORY BUDGET CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {localBudgets.map((budget) => {
          const spent = currentMonthExpenses[budget.category] || 0;
          const limit = budget.monthlyLimit;
          const percentage = limit > 0 ? (spent / limit) * 100 : (spent > 0 ? 100 : 0);
          
          let statusColor = 'text-emerald-600 dark:text-emerald-400';
          let progressBg = 'bg-emerald-500';
          
          if (percentage > 100) {
            statusColor = 'text-rose-600 dark:text-rose-400';
            progressBg = 'bg-rose-500';
          } else if (percentage > 85) {
            statusColor = 'text-amber-600 dark:text-amber-400';
            progressBg = 'bg-amber-500';
          }

          return (
            <div
              key={budget.category}
              className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm transition hover:shadow-md text-slate-800 dark:text-white space-y-4"
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{budget.category}</h3>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Monthly Expense Threshold</span>
                </div>
                
                {/* Input for monthly limit */}
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Limit (₹)</span>
                  <input
                    type="text"
                    value={limit || ''}
                    onChange={(e) => handleLimitChange(budget.category, e.target.value)}
                    placeholder="Set Cap"
                    className="w-32 text-right bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none transition"
                  />
                </div>
              </div>

              {/* Progress and numbers */}
              <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex justify-between items-end">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Actual Spent:</span>
                    <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">{formatCurrency(spent)}</span>
                  </div>
                  {limit > 0 && (
                    <div className={`text-xs font-bold font-mono flex items-center gap-1 ${statusColor}`}>
                      {percentage > 100 && <AlertTriangle className="w-3.5 h-3.5" />}
                      {percentage.toFixed(1)}%
                    </div>
                  )}
                </div>
                
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full absolute left-0 top-0 transition-all duration-500 ${progressBg}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                
                {limit > 0 && percentage > 100 && (
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                    ⚠️ Over budget limit by {formatCurrency(spent - limit)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
