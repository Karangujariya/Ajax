import { ERPState } from '../types/erp';

export const initialERPData: ERPState = {
  settings: {
    companyName: 'ADRINO CONSTRUCTIONS',
    tagline: 'Concrete Batching, Self-Loading Mixers & Earthmoving Equipment',
    ownerName: 'Karan Kumar',
    gstin: '24AAACR1234F1Z8',
    panNumber: 'AAACR1234F',
    phone: '+91 98765 43210',
    email: 'operations@argoinfrafleet.com',
    address: 'Plot 48, GIDC Industrial Estate, Highway Bypass, Ahmedabad, Gujarat 382445',
    bankName: 'HDFC Bank Ltd.',
    bankAccountNo: '50200088991122',
    bankIfsc: 'HDFC0001234',
    bankBranch: 'GIDC Industrial Estate Branch',
    upiId: 'argo.heavyfleet@okhdfcbank',
    masterPin: 'Karankumar@2004',
    isPinLocked: false,
    currencySymbol: '₹',
    theme: 'light',
    language: 'gu',
    firebaseBackupEnabled: true,
    syncThemeToCloud: true,
    lastBackupDate: '',
    customAliases: {
      operations: 'Main Operations',
      maintenance: 'Maintenance & HR',
      finance: 'Finance & Equity',
      fleet: 'Machines & Tanks'
    }
  },
  machines: [],
  hmrLogs: [],
  staff: [],
  payroll: [],
  advances: [],
  contracts: [],
  invoices: [],
  loans: [],
  emiHistory: [],
  partners: [],
  partnerMaintenanceExpenses: [],
  partnershipLedger: [],
  ledger: []
};
