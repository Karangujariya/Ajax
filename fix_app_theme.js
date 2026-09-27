import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

const themeEffectRegex = /\/\/ Apply Theme\n  useEffect\(\(\) => \{\n    const theme = data\.settings\.theme \|\| 'light';\n    const root = window\.document\.documentElement;/;

const replacementTheme = `// Apply Theme
  useEffect(() => {
    const theme = data.settings.syncThemeToCloud 
      ? (data.settings.theme || 'light') 
      : (localStorage.getItem('argo_local_theme') || data.settings.theme || 'light');
    const root = window.document.documentElement;`;

code = code.replace(themeEffectRegex, replacementTheme);

const handleUpdateSettingsRegex = /const handleUpdateSettings = \(newSettings: CompanySettings\) => \{\n    setData\(\(prev\) => \(\{\n      \.\.\.prev,\n      settings: newSettings,\n    \}\)\);\n  \};/;

const replacementSettings = `const handleUpdateSettings = (newSettings: CompanySettings) => {
    if (!newSettings.syncThemeToCloud) {
      localStorage.setItem('argo_local_theme', newSettings.theme || 'light');
    }
    setData((prev) => ({
      ...prev,
      settings: newSettings,
    }));
  };`;

code = code.replace(handleUpdateSettingsRegex, replacementSettings);

fs.writeFileSync('src/App.tsx', code);
console.log('App.tsx theme handling updated');
