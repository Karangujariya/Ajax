import fs from 'fs';

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

if (!appCode.includes('const [isAuthenticated')) {
  appCode = appCode.replace(
    /const \[showSplash, setShowSplash\] = useState\(false\);/,
    "const [showSplash, setShowSplash] = useState(false);\n  const [isAuthenticated, setIsAuthenticated] = useState(false);"
  );
}

fs.writeFileSync('src/App.tsx', appCode);
console.log("App.tsx fixed");
