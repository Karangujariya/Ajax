import fs from 'fs';

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

if (!appCode.includes('import { LoginPage }')) {
  appCode = appCode.replace(
    /import \{ MasterLedger \} from '\.\/components\/MasterLedger';/,
    "import { MasterLedger } from './components/MasterLedger';\nimport { LoginPage } from './components/LoginPage';"
  );
}

// Add isAuthenticated state
if (!appCode.includes('const [isAuthenticated, setIsAuthenticated]')) {
  appCode = appCode.replace(
    /const \[showSplash, setShowSplash\] = useState\(true\);/,
    "const [showSplash, setShowSplash] = useState(true);\n  const [isAuthenticated, setIsAuthenticated] = useState(false);"
  );
}

// Conditional render in return
const returnRegex = /  return \(\n    <>\n      \{showSplash && <SplashAnimation onComplete=\{\(\) => setShowSplash\(false\)\} \/>\}\n      <div className="flex h-screen/;

const returnReplacement = `  if (!isAuthenticated && !showSplash) {
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <>
      {showSplash && <SplashAnimation onComplete={() => setShowSplash(false)} />}
      <div className="flex h-screen`;

appCode = appCode.replace(returnRegex, returnReplacement);

fs.writeFileSync('src/App.tsx', appCode);
console.log("App.tsx updated");
