import fs from 'fs';

let code = fs.readFileSync('src/components/Navbar.tsx', 'utf8');

// 1. Add Cloud to lucide-react imports if not present
if (!code.includes('CloudSync')) {
  code = code.replace(/} from 'lucide-react';/, '  CloudSync,\n} from \'lucide-react\';');
}

// 2. Add isSyncing to Props
const propsAddition = `  onSearchChange: (q: string) => void;
  onOpenDrawer?: () => void;
  isSyncing?: boolean;`;
code = code.replace(/  onSearchChange: \(q: string\) => void;\n  onOpenDrawer\?: \(\) => void;/, propsAddition);

// 3. Add isSyncing to destructuring
const destructuringAddition = `  onSearchChange,
  onOpenDrawer,
  isSyncing,
}) => {`;
code = code.replace(/  onSearchChange,\n  onOpenDrawer,\n\}\) => \{/, destructuringAddition);

// 4. Add UI indicator
const uiAddition = `        {/* Right Action Utilities & User Identity */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-auto">
          {/* Cloud Sync Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <CloudSync className={\`w-4 h-4 \${isSyncing ? 'text-orange-500 animate-pulse' : 'text-emerald-500'}\`} />
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isSyncing ? (lang === 'gu' ? 'સિંક કરી રહ્યું છે...' : 'Syncing...') : (lang === 'gu' ? 'ક્લાઉડ સાથે જોડાયેલ' : 'Cloud Synced')}
            </span>
          </div>

          <PWAInstallButton lang={lang} />`;

code = code.replace(/        \{\/\* Right Action Utilities & User Identity \*\/\}\n        <div className="flex items-center gap-1\.5 sm:gap-3 shrink-0 ml-auto">\n          <PWAInstallButton lang=\{lang\} \/>/, uiAddition);

fs.writeFileSync('src/components/Navbar.tsx', code);
console.log('Navbar updated');
