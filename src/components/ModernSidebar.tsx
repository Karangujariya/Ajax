import React, { useState, useEffect } from 'react';
import {
  PanelLeft,
  LayoutGrid,
  Truck,
  BookOpen,
  Scale,
  Building,
  FolderOpen,
  Wrench,
  Users,
  Target,
  CreditCard,
  Landmark,
  Moon,
  Sun,
  ShieldCheck,
  Activity,
  Settings
} from 'lucide-react';
import { CompanySettings, Language } from '../types/erp';
import { getTranslation } from '../utils/translations';

interface ModernSidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  lang: Language;
  settings: CompanySettings;
  onOpenBranding: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  activeMachinesCount?: number;
  ledgerCount?: number;
}

export const ModernSidebar: React.FC<ModernSidebarProps> = ({
  activeTab,
  onSelectTab,
  lang,
  settings,
  onOpenBranding,
  isDark,
  onToggleTheme,
  activeMachinesCount = 0,
  ledgerCount = 0,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    {
      id: 'overview',
      label: settings.customAliases?.dashboard || getTranslation(lang, 'overview') || 'Dashboard',
      icon: LayoutGrid,
    },
    {
      id: 'fleet',
      label: settings.customAliases?.fleet || getTranslation(lang, 'fleet') || 'Fleet & Machinery',
      icon: Truck,
    },
    {
      id: 'ledger',
      label: settings.customAliases?.ledger || (lang === 'gu' ? 'માસ્ટર કેશ ફ્લો / ખાતાવહી' : 'Master Cash Flow'),
      icon: BookOpen,
    },
    {
      id: '50_50_partnership',
      label: settings.customAliases?.partnershipLedger || (lang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : '50/50 Partnership'),
      icon: Scale,
    },
    {
      id: 'contracts',
      label: settings.customAliases?.contracts || getTranslation(lang, 'contracts') || 'Rental Contracts',
      icon: Building,
    },
    {
      id: 'vault',
      label: settings.customAliases?.vault || getTranslation(lang, 'vault') || 'Document Vault',
      icon: FolderOpen,
    },
    {
      id: 'payroll',
      label: settings.customAliases?.payroll || getTranslation(lang, 'payroll') || 'Staff & Payroll',
      icon: Users,
    },
    {
      id: 'loans_equity',
      label: settings.customAliases?.loansAndEquity || (lang === 'gu' ? 'મશીનરી લોન અને EMI હબ' : lang === 'hi' ? 'मशीनरी ऋण व EMI' : 'Machinery Loans & EMI Hub'),
      icon: Landmark,
    },
  ];

  const activeIndex = navItems.findIndex(
    (item) =>
      item.id === activeTab ||
      (activeTab === 'emi_ledger' && item.id === 'loans_equity') ||
      ((activeTab === '50_50_partnership' || activeTab === 'partnership' || activeTab === 'partnership_ledger') && item.id === '50_50_partnership')
  );
  const hasActiveItem = activeIndex !== -1;

  return (
    <aside
      className={`sidebar ${isCollapsed ? 'collapsed' : ''} hidden md:flex`}
      aria-label="Main Navigation"
    >
      <div className="sidebar-inner">
        {/* Brand Header */}
        <div
          className="brand"
          onClick={() => onSelectTab('overview')}
        >
          <span className="brand-mark shadow-sm shadow-blue-500/10">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" />
            ) : (
              <img
                src="/adrino-logo.jpeg"
                alt="Logo"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/adrino-mixer-logo.svg';
                }}
              />
            )}
          </span>
          <span className="brand-name label">
            {settings.companyName || 'Dashboard'}
          </span>
        </div>

        {/* Collapse Toggle Button */}
        <button
          type="button"
          className="collapse-btn"
          id="collapseBtn"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelLeft className="lucide" />
        </button>

        {/* Divider */}
        <hr className="divider" />

        {/* Profile Card */}
        <div
          className="profile cursor-pointer hover:opacity-90 transition group"
          onClick={onOpenBranding}
          title="Open Settings & Profile"
          role="button"
          tabIndex={0}
        >
          <span className="avatar ring-1 ring-slate-200 dark:ring-slate-750 group-hover:ring-orange-500 transition">
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
              alt="Profile Avatar"
              onError={(e) => {
                if (settings.logoUrl) {
                  (e.currentTarget as HTMLImageElement).src = settings.logoUrl;
                }
              }}
            />
          </span>
          <span className="profile-text label">
            <span className="profile-name group-hover:text-orange-500 transition">
              {settings.ownerName || 'Ajendra S.'}
            </span>
            <span className="profile-role">
              {settings.tagline || 'UI/UX Designer'}
            </span>
          </span>
        </div>

        {/* Nav Items with Sliding Indicator */}
        <ul
          className="nav"
          style={{ '--active-row': hasActiveItem ? activeIndex : 0 } as React.CSSProperties}
        >
          {/* Spring Indicator Capsule with Right Edge Accent */}
          <li
            className={`indicator ${hasActiveItem ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden="true"
          ></li>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={isActive ? 'active' : ''}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="lucide" />
                  <span className="label">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Real-time System Telemetry (when expanded) */}
        {!isCollapsed && (activeMachinesCount > 0 || ledgerCount > 0) && (
          <div className="px-5 pt-3 pb-1 border-t border-slate-100 dark:border-slate-800/60 transition-colors">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Fleet Online
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                {activeMachinesCount} units • {ledgerCount} vch
              </span>
            </div>
          </div>
        )}

        {/* Theme Toggle Button */}
        <button
          type="button"
          className="theme-toggle"
          id="themeToggle"
          aria-label="Toggle dark mode"
          aria-pressed={isDark}
          onClick={onToggleTheme}
        >
          {isDark ? (
            <Sun className="lucide text-amber-400" />
          ) : (
            <Moon className="lucide" />
          )}
          <span className="theme-label label">
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </span>
          <span className={`switch ${isDark ? 'on' : ''}`}>
            <span></span>
          </span>
        </button>

        {/* Settings & Admin Button */}
        <button
          type="button"
          className="settings-btn"
          id="sidebarSettingsBtn"
          aria-label="Settings and Branding"
          onClick={onOpenBranding}
          title={lang === 'gu' ? 'સેટિંગ્સ અને સુરક્ષા' : lang === 'hi' ? 'सेटिंग्स व सुरक्षा' : 'Settings & Branding'}
        >
          <Settings className="lucide text-orange-500" />
          <span className="label">
            {lang === 'gu' ? 'સેટિંગ્સ અને પ્રોફાઇલ' : lang === 'hi' ? 'सेटिंग्स व प्रोफाइल' : 'Settings & Admin'}
          </span>
        </button>
      </div>
    </aside>
  );
};
