import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Plus,
  Truck,
  FileText,
  Menu,
} from 'lucide-react';
import { Language } from '../types/erp';
import { getTranslation, t } from '../utils/translations';

interface Props {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenQuickAction?: () => void;
  onOpenQuickActions?: () => void;
  onOpenDrawer?: () => void;
  badgeAlerts?: number;
  isVisible?: boolean;
  lang?: Language;
}

export const MobileBottomNav: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  onOpenQuickAction,
  onOpenQuickActions,
  onOpenDrawer,
  badgeAlerts = 0,
  isVisible = true,
  lang = 'en',
}) => {
  const triggerQuickActions = onOpenQuickAction || onOpenQuickActions || (() => {});
  
  const isSubModuleActive = !['overview', 'ledger', 'fleet'].includes(activeTab);

  const leftNavItems = [
    {
      id: 'overview',
      label: lang === 'gu' ? 'ડેશબોર્ડ' : lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard',
      icon: LayoutDashboard,
      onClick: () => onSelectTab('overview'),
      isActive: activeTab === 'overview',
    },
    {
      id: 'ledger',
      label: lang === 'gu' ? 'ખાતાવહી' : lang === 'hi' ? 'रोकड़ बही' : 'Ledger',
      icon: BookOpen,
      onClick: () => onSelectTab('ledger'),
      isActive: activeTab === 'ledger',
    },
  ];

  const rightNavItems = [
    {
      id: 'fleet',
      label: lang === 'gu' ? 'વાહનો' : lang === 'hi' ? 'मशीनरी' : 'Fleet',
      icon: Truck,
      onClick: () => onSelectTab('fleet'),
      isActive: activeTab === 'fleet',
    },
    {
      id: 'menu',
      label: lang === 'gu' ? 'મેનુ' : lang === 'hi' ? 'मेन्यू' : 'Menu',
      icon: Menu,
      onClick: () => {
        if (onOpenDrawer) {
          onOpenDrawer();
        } else {
          onSelectTab('contracts');
        }
      },
      isActive: isSubModuleActive,
    },
  ];

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 max-w-xl mx-auto z-40 bg-slate-900/95 dark:bg-black/95 backdrop-blur-lg border-t border-slate-800 text-slate-300 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 ease-in-out print:hidden pb-[env(safe-area-inset-bottom)] ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-center justify-around px-2 h-16 relative">
        {/* Left 2 items */}
        {leftNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.isActive;
          return (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`flex-1 flex flex-col items-center justify-center py-1 relative min-h-[44px] transition active:scale-95 ${
                isActive ? 'text-orange-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-orange-400' : ''}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-500 rounded-full" />
                )}
              </div>
              <span className="text-[10px] mt-1 tracking-tight truncate max-w-[64px]">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* Center Quick Action Floating Button */}
        <div className="relative -top-5 flex flex-col items-center">
          <button
            onClick={triggerQuickActions}
            aria-label="Create New Entry"
            className="w-13 h-13 rounded-full bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-400 text-white p-3.5 shadow-lg shadow-orange-500/40 flex items-center justify-center hover:scale-105 active:scale-90 transition transform ring-4 ring-slate-900 dark:ring-black"
          >
            <Plus className="w-6 h-6 text-white stroke-[2.5]" />
          </button>
          <span className="text-[9px] font-extrabold text-orange-400 uppercase tracking-widest mt-0.5">
            {lang === 'gu' ? 'એક્શન' : lang === 'hi' ? 'क्रिया' : 'Action'}
          </span>
        </div>

        {/* Right 2 items */}
        {rightNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.isActive;
          return (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`flex-1 flex flex-col items-center justify-center py-1 relative min-h-[44px] transition active:scale-95 ${
                isActive ? 'text-orange-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-orange-400' : ''}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-500 rounded-full" />
                )}
              </div>
              <span className="text-[10px] mt-1 tracking-tight truncate max-w-[64px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

