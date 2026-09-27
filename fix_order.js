import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

// Find scopeMetrics block
const scopeMetricsStart = code.indexOf('  const scopeMetrics = useMemo(() => {');
const scopeMetricsEnd = code.indexOf('  }, [scopedLedger, activeScope, selectedEntityId, hmrLogs, ledger]);') + 69;

// Find totalsByMode block
const totalsByModeStart = code.indexOf('  const totalsByMode = useMemo(() => {');
const totalsByModeEnd = code.indexOf('  }, [ledger]);') + 15;

// Find transactionsWithRunningBalance block
const twrbStart = code.indexOf('  const transactionsWithRunningBalance = useMemo(() => {');
const twrbEnd = code.indexOf('  }, [scopedLedger]);') + 21;

if (scopeMetricsStart !== -1 && twrbStart !== -1 && twrbStart > scopeMetricsStart) {
  const twrbCode = code.substring(twrbStart, twrbEnd);
  // Remove twrb from its current position
  code = code.substring(0, twrbStart) + code.substring(twrbEnd);
  
  // Insert twrb just before scopeMetrics
  const insertPos = code.indexOf('  const scopeMetrics = useMemo(() => {');
  code = code.substring(0, insertPos) + twrbCode + '\n\n' + code.substring(insertPos);

  // We also need to fix the dependencies of scopeMetrics to include transactionsWithRunningBalance
  code = code.replace('  }, [scopedLedger, activeScope, selectedEntityId, hmrLogs, ledger]);', '  }, [scopedLedger, activeScope, selectedEntityId, hmrLogs, ledger, transactionsWithRunningBalance]);');
  code = code.replace('  }, [ledger]);', '  }, [ledger, transactionsWithRunningBalance]);');
  
  fs.writeFileSync('src/components/MasterLedger.tsx', code);
  console.log("Reordered useMemo hooks successfully.");
} else {
  console.log("Could not reorder hooks");
}
