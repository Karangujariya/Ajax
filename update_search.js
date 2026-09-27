import fs from 'fs';

let navbarCode = fs.readFileSync('src/components/Navbar.tsx', 'utf8');

if (!navbarCode.includes('import { GlobalSearchOverlay }')) {
  navbarCode = navbarCode.replace(
    /import { PWAInstallButton } from '\.\/PWAInstallButton';/,
    "import { PWAInstallButton } from './PWAInstallButton';\nimport { GlobalSearchOverlay } from './GlobalSearchOverlay';"
  );
}

const navbarPropsAdd = `  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenDrawer?: () => void;
  isSyncing?: boolean;
  data: ERPState;
  onNavigateTab: (tabId: string) => void;`;

navbarCode = navbarCode.replace(/  searchQuery: string;\n  onSearchChange: \(q: string\) => void;\n  onOpenDrawer\?: \(\) => void;\n  isSyncing\?: boolean;/, navbarPropsAdd);

const navbarDestructureAdd = `  searchQuery,
  onSearchChange,
  onOpenDrawer,
  isSyncing,
  data,
  onNavigateTab,
}) => {`;

navbarCode = navbarCode.replace(/  searchQuery,\n  onSearchChange,\n  onOpenDrawer,\n  isSyncing,\n\}\) => \{/, navbarDestructureAdd);


// In Navbar Desktop Search
const desktopSearchRegex = /        \{\/\* Center: Search & Telemetry \(Desktop\) \*\/\}\n        <div className="hidden md:flex items-center gap-5 flex-1 max-w-xl">\n          <div className="relative w-full">([\s\S]*?)<\/div>\n        <\/div>/;
const desktopSearchReplace = `        {/* Center: Search & Telemetry (Desktop) */}
        <div className="hidden md:flex items-center gap-5 flex-1 max-w-xl">
          <div className="relative w-full">
$1
            <GlobalSearchOverlay 
              query={searchQuery} 
              data={data} 
              lang={lang} 
              onNavigate={onNavigateTab} 
              onClose={() => onSearchChange('')} 
            />
          </div>
        </div>`;

navbarCode = navbarCode.replace(desktopSearchRegex, desktopSearchReplace);

// In Navbar Mobile Search
const mobileSearchRegex = /      \{\/\* Expandable Mobile Search Bar \*\/\}\n      \{showMobileSearch && \(\n        <div className="md:hidden px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-inner animate-in slide-in-from-top-2 duration-150 my-auto sm:m-auto">\n          <div className="relative w-full">([\s\S]*?)<\/div>\n        <\/div>\n      \)\}/;

const mobileSearchReplace = `      {/* Expandable Mobile Search Bar */}
      {showMobileSearch && (
        <div className="md:hidden px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-inner animate-in slide-in-from-top-2 duration-150 my-auto sm:m-auto">
          <div className="relative w-full">
$1
            <GlobalSearchOverlay 
              query={searchQuery} 
              data={data} 
              lang={lang} 
              onNavigate={(tab) => {
                onNavigateTab(tab);
                setShowMobileSearch(false);
              }} 
              onClose={() => onSearchChange('')} 
            />
          </div>
        </div>
      )}`;

navbarCode = navbarCode.replace(mobileSearchRegex, mobileSearchReplace);

fs.writeFileSync('src/components/Navbar.tsx', navbarCode);
console.log('Navbar updated');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const appNavbarRegex = /        <Navbar\n          settings=\{data\.settings\}\n          lang=\{lang\}\n          onLanguageChange=\{setLang\}\n          onOpenBranding=\{\(\) => setIsBrandingModalOpen\(true\)\}\n          onExportJSON=\{handleExportJSON\}\n          onImportJSON=\{handleImportJSON\}\n          searchQuery=\{globalSearch\}\n          onSearchChange=\{setGlobalSearch\}\n          onOpenDrawer=\{\(\) => setIsMobileDrawerOpen\(true\)\}\n        \/>/;

const appNavbarReplace = `        <Navbar
          settings={data.settings}
          lang={lang}
          onLanguageChange={setLang}
          onOpenBranding={() => setIsBrandingModalOpen(true)}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          onOpenDrawer={() => setIsMobileDrawerOpen(true)}
          isSyncing={isSyncing}
          data={data}
          onNavigateTab={setActiveTab}
        />`;

appCode = appCode.replace(appNavbarRegex, appNavbarReplace);
fs.writeFileSync('src/App.tsx', appCode);
console.log('App updated');
