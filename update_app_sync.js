import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

const stateAddition = `  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);`;

code = code.replace(`  const [isDataLoaded, setIsDataLoaded] = useState(false);`, stateAddition);

const snapshotAddition = `    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      setIsSyncing(true);
      if (snapshot.exists()) {
        const remoteData = snapshot.data() as ERPState;
        // Ignore the snapshot if it was triggered by our own local write
        if (!snapshot.metadata.hasPendingWrites) {
          setData(sanitizeERPData(remoteData));
          try {
            localStorage.setItem('argo_erp_master_v1', JSON.stringify(remoteData));
          } catch (e) {}
        }
      } else {
        const cleanInitial = JSON.parse(JSON.stringify(sanitizeERPData(initialERPData)));
        setDoc(docRef, cleanInitial).catch(console.error);
      }
      setIsDataLoaded(true);
      setTimeout(() => setIsSyncing(false), 500);
    });`;

code = code.replace(/    const unsubscribe = onSnapshot\(docRef, \(snapshot\) => \{[\s\S]*?setIsDataLoaded\(true\);\n    \}\);/, snapshotAddition);


const syncAddition = `    try {
      localStorage.setItem('argo_erp_master_v1', JSON.stringify(data));
      if (isDataLoaded) {
        setIsSyncing(true);
        // Push local changes to Firestore, stripping any undefined values via JSON parsing
        const cleanData = JSON.parse(JSON.stringify(data));
        setDoc(doc(db, 'erp', 'master_v1'), cleanData)
          .catch(console.error)
          .finally(() => {
            setTimeout(() => setIsSyncing(false), 800);
          });
      }
    } catch (e) {
      console.error('Error persisting state:', e);
    }`;

code = code.replace(/    try \{\n      localStorage\.setItem\('argo_erp_master_v1', JSON\.stringify\(data\)\);\n      if \(isDataLoaded\) \{\n        \/\/ Push local changes to Firestore, stripping any undefined values via JSON parsing\n        const cleanData = JSON\.parse\(JSON\.stringify\(data\)\);\n        setDoc\(doc\(db, 'erp', 'master_v1'\), cleanData\)\.catch\(console\.error\);\n      \}\n    \} catch \(e\) \{\n      console\.error\('Error persisting state:', e\);\n    \}/, syncAddition);

const navbarAddition = `        <Navbar
          settings={data.settings}
          lang={effectiveLang}
          onLanguageChange={handleLanguageChange}
          onOpenBranding={() => setIsBrandingModalOpen(true)}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          searchQuery={globalSearchQuery}
          onSearchChange={setGlobalSearchQuery}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          isSyncing={isSyncing}
        />`;

code = code.replace(/        <Navbar\n          settings=\{data\.settings\}\n          lang=\{effectiveLang\}\n          onLanguageChange=\{handleLanguageChange\}\n          onOpenBranding=\{.*?\}\n          onExportJSON=\{handleExportJSON\}\n          onImportJSON=\{handleImportJSON\}\n          searchQuery=\{globalSearchQuery\}\n          onSearchChange=\{setGlobalSearchQuery\}\n          onOpenDrawer=\{.*?\}.*?\n        \/>/s, navbarAddition);

fs.writeFileSync('src/App.tsx', code);
console.log('App.tsx updated');
