import React from 'react';
import { ERPState, Language } from '../types/erp';
import { Search, FileText, User, Truck, FileSignature, Receipt, Settings } from 'lucide-react';

interface Props {
  query: string;
  data: ERPState;
  lang: Language;
  onNavigate: (tabId: string) => void;
  onClose: () => void;
}

export const GlobalSearchOverlay: React.FC<Props> = ({ query, data, lang, onNavigate, onClose }) => {
  if (!query || query.trim().length < 2) return null;

  const q = query.toLowerCase().trim();
  const results = [];

  // Search Settings
  if ('settings'.includes(q) || 'setting'.includes(q) || 'profile'.includes(q) || 'branding'.includes(q) || 'pin'.includes(q) || 'theme'.includes(q) || 'password'.includes(q) || 'સેટિંગ્સ'.includes(q)) {
    results.push({
      type: 'settings',
      title: lang === 'gu' ? 'કંપની પ્રોફાઇલ અને સેટિંગ્સ' : 'Company Profile & Settings',
      sub: 'Admin Security, Branding, Banking, Tax & Theme',
      icon: Settings,
      tab: 'settings',
    });
  }

  // Search Machines
  data.machines?.forEach(m => {
    if (m.name.toLowerCase().includes(q) || m.code?.toLowerCase().includes(q) || m.registrationNumber?.toLowerCase().includes(q)) {
      results.push({ type: 'fleet', title: m.name, sub: m.code || m.registrationNumber, icon: Truck, tab: 'fleet' });
    }
  });

  // Search Staff
  data.staff?.forEach(s => {
    if (s.name.toLowerCase().includes(q) || s.phone?.includes(q) || s.role?.toLowerCase().includes(q)) {
      results.push({ type: 'staff', title: s.name, sub: s.role, icon: User, tab: 'payroll' });
    }
  });

  // Search Ledger
  data.ledger?.forEach(tx => {
    if (tx.narration?.toLowerCase().includes(q) || tx.serialRef?.toLowerCase().includes(q) || tx.partyName?.toLowerCase().includes(q)) {
      results.push({ type: 'ledger', title: tx.narration || tx.partyName, sub: tx.serialRef || `₹${tx.amount}`, icon: FileText, tab: 'ledger' });
    }
  });

  // Search Contracts
  data.contracts?.forEach(c => {
    if (c.clientName.toLowerCase().includes(q) || c.contractNumber?.toLowerCase().includes(q) || c.clientCompany?.toLowerCase().includes(q)) {
      results.push({ type: 'contract', title: c.clientName, sub: c.clientCompany || c.contractNumber, icon: FileSignature, tab: 'contracts' });
    }
  });

  // Search Invoices
  data.invoices?.forEach(i => {
    if (i.clientName?.toLowerCase().includes(q) || i.invoiceNumber?.toLowerCase().includes(q)) {
      results.push({ type: 'invoice', title: i.invoiceNumber, sub: i.clientName, icon: Receipt, tab: 'ledger' });
    }
  });

  if (results.length === 0) {
    return (
      <div className="absolute top-full mt-2 w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-4 text-center">
        <p className="text-sm text-slate-500">No results found for "{query}"</p>
      </div>
    );
  }

  // Group and limit
  const limited = results.slice(0, 10);

  return (
    <div className="absolute top-full mt-2 w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden">
      <div className="max-h-[60vh] overflow-y-auto p-2">
        <div className="px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
          Search Results ({results.length})
        </div>
        {limited.map((res, idx) => {
          const Icon = res.icon;
          return (
            <button
              key={idx}
              onClick={() => {
                onNavigate(res.tab);
                onClose();
              }}
              className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
            >
              <div className="p-2 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{res.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{res.sub}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
