export type Language = 'en' | 'gu' | 'hi';

export interface LocalizedText {
  en?: string;
  gu?: string;
  hi?: string;
}

export interface PaymentFirestoreDoc {
  id?: string;
  receiptNumber?: string;
  voucherNumber?: string;
  date: string;
  agreementRef?: string;
  amount: number;
  paymentMode: string;
  accountCategory?: string;
  narration: LocalizedText | string;
  amountInWords?: LocalizedText | string;
}

export interface AgreementFirestoreDoc {
  id?: string;
  agreementNumber: string;
  createdAt?: any;
  status: 'active' | 'completed' | 'terminated' | string;
  selectedLanguage?: Language;
  clientDetails: {
    clientId?: string;
    name: string;
    company?: string;
    phone?: string;
    gstin?: string;
  };
  assetSpecification: {
    assetCode: string;
    modelName: string;
    category: string;
  };
  commercials: {
    monthlyRent: number;
    currency?: string;
    paymentTerms?: string;
  };
}


export type MachineStatus = 'active' | 'maintenance' | 'idle' | 'breakdown';

export type MachineType = 
  | 'Self-Loading Concrete Mixer (ARGO 4000)'
  | 'Backhoe Loader (JCB 3DX)'
  | 'Hydraulic Excavator (20T)'
  | 'Transit Mixer (6m³)'
  | 'Hydra Crane (14T)'
  | 'Diesel Bowser Tanker'
  | 'Other Equipment'
  | string;

export interface MachineAsset {
  id: string;
  code: string; // e.g. ARGO-4001, JCB-102
  name: string;
  type: MachineType;
  registrationNumber: string;
  chassisNumber: string;
  engineNumber: string;
  purchaseDate: string;
  purchaseValue: number;
  currentHMR: number; // Hour Meter Reading
  currentOdoKm: number;
  status: MachineStatus;
  currentSite: string;
  assignedOperatorId?: string;
  
  // Compliance & Expiries
  fitnessExpiry: string;
  insuranceExpiry: string;
  pucExpiry: string;
  roadTaxExpiry: string;
  gpsRenewalExpiry: string;
  nextServiceHMR: number; // Trigger 250hr or 500hr service
  
  fuelTankCapacity: number; // Liters
  standardHourlyFuelConsumption: number; // e.g. 7.2 L/hr for Argo 4000
  
  // Technical specs for operator QR & cabin sticker
  technicalSpecs?: {
    engineModel?: string;
    enginePowerHp?: number;
    drumCapacityM3?: number;
    drumWetYieldM3?: number;
    waterTankCapacityLiters?: number;
    hydraulicPumpType?: string;
    hydraulicPressureBar?: number;
    engineOilType?: string;
    hydraulicOilType?: string;
    gearOilType?: string;
    greasingPointsCount?: number;
    emergencyStopLocation?: string;
    safetyInstructions?: string[];
    operatorDailyChecklist?: string[];
  };
}

export interface HMRFuelLog {
  id: string;
  date: string;
  machineId: string;
  operatorId?: string;
  operatorName?: string;
  siteName?: string;
  siteLocation?: string;
  startHMR: number;
  endHMR: number;
  workedHours?: number;
  hoursWorked?: number;
  fuelFilledLiters?: number;
  fuelAddedLiters?: number;
  fuelRatePerLiter?: number;
  fuelTotalCost?: number;
  calculatedLitersPerHour?: number;
  notes?: string;
}

export interface SparePart {
  id: string;
  partNumber: string;
  name: string;
  category: 'Filters' | 'Lubricants & Oils' | 'Hydraulic' | 'Blades & Wear Parts' | 'Electrical' | 'Tyres' | 'Fasteners' | 'Spares' | string;
  stockQuantity: number;
  unit: 'Pcs' | 'Liters' | 'Sets' | 'Buckets' | 'Meters' | string;
  unitCost: number;
  minStockAlert: number;
  compatibleMachines: string[];
}

export interface MaintenanceJobCard {
  id: string;
  jobCardNumber: string;
  date: string;
  machineId: string;
  serviceType: '250hr Routine Service' | '500hr Major Hydraulic Service' | 'Emergency Breakdown' | 'Tyre Replacement' | 'Drum Blade Repair' | 'Scheduled Greasing' | string;
  reportedIssue: string;
  currentHMR: number;
  status: 'open' | 'in_progress' | 'completed' | string;
  technicianName: string;
  garageName?: string;
  vendorName?: string;
  vendorMobileNumber?: string;
  partsUsed: {
    partId?: string;
    partName: string;
    quantity: number;
    unitPrice?: number;
    total: number;
    attachedLocation?: string;
    partPhotoUrl?: string;
  }[];
  laborCost: number;
  totalCost: number;
  completionDate?: string;
  downtimeHours: number;
  technicianNotes?: string;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface FuelBulkPurchase {
  id: string;
  date: string;
  vendorName: string;
  invoiceNumber: string;
  litersPurchased: number;
  ratePerLiter: number;
  totalAmount: number;
  storageTanker: string;
  paymentMode: 'Cash' | 'Bank Transfer' | 'Credit' | 'UPI' | string;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface BowserDispenseLog {
  id: string;
  date: string;
  bowserId: string;
  machineId: string;
  litersDispensed: number;
  startPumpReading: number;
  endPumpReading: number;
  machineHMR: number;
  operatorName: string;
  siteLocation: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'ARGO Operator' | 'Heavy Equipment Driver' | 'Site Helper / Mixer Chute' | 'Fleet Mechanic / Fitter' | 'Yard Supervisor' | 'Machine Operator' | 'Batching Technician' | 'Bowser Driver' | 'Site Helper' | 'Mechanic / Fitter' | string;
  designation?: string;
  phone: string;
  licenseNumber?: string;
  monthlyBaseSalary: number;
  dailyWageRate?: number;
  dailyOvertimeRate?: number;
  overtimeHourlyRate?: number;
  assignedMachineId?: string;
  assignedMachineCode?: string;
  pendingAdvanceDeduction?: number;
  totalAdvancesGiven?: number;
  totalAdvancesRecovered?: number;
  joiningDate: string;
  status: 'active' | 'on_leave' | 'inactive';
  bankName?: string;
  bankAccountNo?: string;
  bankIfsc?: string;
  panAadhar?: string;
  emergencyContact?: string;
  siteLocation?: string;
}

export interface PayrollRecord {
  id: string;
  slipNumber?: string;
  staffId: string;
  staffName: string;
  staffRole?: string;
  month: string; // e.g. "2026-08" or "August 2026"
  salaryPeriod?: string;
  baseSalary: number;
  dailyRate?: number;
  totalDaysInMonth?: number;
  presentDays: number;
  absentDays?: number;
  earnedBasicWage?: number;
  overtimeHours?: number;
  overtimeHourlyRate?: number;
  overtimePay: number;
  foodBattaAllowance?: number;
  specialAllowance?: number;
  bonusAmount?: number;
  grossSalary?: number;
  advanceDeducted: number;
  taxDeduction?: number;
  otherDeductions?: number;
  totalDeductions?: number;
  netSalaryPaid: number;
  approvalStatus?: 'DRAFT' | 'APPROVED';
  paymentStatus: 'PAID' | 'UNPAID' | 'PARTIAL' | 'PENDING';
  paymentDate?: string;
  paymentMode?: 'Bank Transfer (NEFT/RTGS)' | 'Cash' | 'UPI' | 'Cheque' | string;
  paymentRef?: string;
  bankAccountNo?: string;
  bankIfsc?: string;
  bankName?: string;
  remarks?: string;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export type StaffAttendanceRecord = PayrollRecord;

export interface SalaryAdvance {
  id: string;
  voucherNumber?: string;
  staffId: string;
  staffName?: string;
  date: string;
  amount: number;
  paymentMode?: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | string;
  reason: string;
  isDeducted: boolean;
  deductedInMonth?: string;
  recoveredAmount?: number;
  status?: 'PENDING' | 'RECOVERED' | 'PARTIAL' | string;
  referenceNo?: string;
  notes?: string;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface ClientRentalContract {
  id: string;
  contractNumber: string;
  clientName: string;
  clientCompany: string;
  clientGstin?: string;
  clientPhone: string;
  clientAddress?: string;
  siteAddress?: string;
  siteLocation?: string;
  machineId: string;
  startDate: string;
  endDate?: string;
  billingType: 'MONTHLY_FIXED' | 'HOURLY_HMR' | 'CUBIC_METER_POURED' | 'Hourly Rate' | 'Monthly Rental' | 'Cubic Meter (m³)' | 'Per Day Shift' | string;
  agreedRate: number;
  minimumGuaranteedHours?: number;
  fuelArrangement?: 'CLIENT_PROVIDED' | 'CONTRACTOR_PROVIDED' | 'Client Diesel (Dry Rental)' | 'Owner Diesel (Wet Rental)' | string;
  dieselScope?: 'Client Diesel (Dry Rental)' | 'Owner Diesel (Wet Rental)' | string;
  paymentTermsDays?: number;
  paymentTermsType?: 'advance' | 'credit' | 'immediate' | string;
  advanceReceived?: number;
  advanceDeposit?: number;
  totalBilledAmount: number;
  totalPaidAmount: number;
  outstandingBalance: number;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED' | 'active' | 'completed' | 'terminated';
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export type RentalContract = ClientRentalContract;

export interface InvoiceItem {
  id: string;
  description: string;
  sacCode: string;
  quantity: number;
  unit: string;
  unitRate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  contractId?: string;
  clientName?: string;
  clientCompany?: string;
  clientGstin?: string;
  clientAddress?: string;
  machineId?: string;
  machineCode?: string;
  machineName?: string;
  siteLocation?: string;
  items?: InvoiceItem[];
  subTotal: number;
  gstRatePercent?: number;
  gstType: 'CGST_SGST' | 'IGST';
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  advanceAdjusted: number;
  netPayable: number;
  status: 'unpaid' | 'partial' | 'paid' | 'PAID' | 'UNPAID' | 'PARTIAL';
  paidAmount?: number;
  upiPaymentQrString: string;
  bankDetailsOverride?: string;
  termsNotes?: string;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface AssetLoanEMI {
  id: string;
  machineId?: string;
  machineName?: string;
  machineCode?: string;
  financerName?: string;
  financierBank?: string;
  loanAccountNo: string;
  principalAmount?: number;
  totalPrincipal?: number;
  interestRatePercent?: number;
  annualInterestRate?: number;
  tenureMonths: number;
  monthlyEmiAmount: number;
  paidEmisCount?: number;
  totalPaidEmis?: number;
  remainingEmis?: number;
  remainingBalance?: number;
  outstandingPrincipalEstimate?: number;
  emiDueDayOfMonth?: number;
  startDate?: string;
  endDate?: string;
  nextEmiDueDate?: string;
  status: 'active' | 'closed';
  interestType?: 'reducing' | 'flat';
  emiHistory?: EmiPaymentRecord[];
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
  nocNumber?: string;
  closureDate?: string;
  foreclosureAmount?: number;
}

export type AssetLoan = AssetLoanEMI;

export interface PartnerEquity {
  id: string;
  partnerName?: string;
  name?: string;
  phone?: string;
  contactNumber?: string;
  ownershipPercent?: number;
  sharePercent?: number;
  initialCapitalInvested?: number;
  capitalInvested?: number;
  totalDrawsTaken?: number;
  totalDrawingsWithdrawn?: number;
  netDividendShare?: number;
}

export interface ItemizedPartCost {
  id: string;
  partName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ItemizedLaborCost {
  id: string;
  description: string;
  technicianName?: string;
  hours?: number;
  rate?: number;
  total: number;
}

export interface PartnerPaymentSplit {
  id: string;
  partnerId: string;
  partnerName: string;
  allocatedPercent: number; // e.g. 60%
  allocatedAmount: number; // e.g. 72000
  settledAmount: number; // e.g. 72000 or 0
  settlementStatus: 'PENDING' | 'PARTIAL' | 'SETTLED';
  settlementDate?: string; // Date when partner paid their portion
  paymentMethod?: 'UPI' | 'Cash' | 'Bank Transfer (NEFT/RTGS)' | 'Cheque' | string;
  referenceNo?: string; // UTR or receipt reference
  receiptUrl?: string; // Uploaded receipt proof
  receiptName?: string;
  receiptType?: string;
  receiptSize?: number;
  notes?: string;
}

export interface PartnerSettlementPayment {
  id: string;
  expenseId: string;
  splitId?: string;
  date: string;
  amount: number;
  paidByPartnerId: string;
  paidByPartnerName: string;
  receivedByPartnerId: string;
  receivedByPartnerName: string;
  paymentMethod: 'UPI' | 'Bank Transfer (NEFT/RTGS)' | 'Cash' | 'Cheque' | string;
  referenceNo?: string; // UTR or Ref
  receiptUrl?: string;
  receiptName?: string;
  receiptType?: string;
  receiptSize?: number;
  notes?: string;
  createdAt: string;
}

export interface PartnerMaintenanceExpense {
  id: string;
  voucherNumber: string; // e.g. PMX-2026-001 or "01"
  date: string; // Specific transaction date
  machineId: string;
  machineCode: string;
  machineName?: string;
  vendorName?: string;
  category: 'Major Overhaul' | 'Preventive Maintenance' | 'Engine Repair' | 'Hydraulic System' | 'Tyres & Wear' | 'Routine Service' | string;
  description: string;
  
  // Specific single item fields (as in Specialized Asset Partnership Ledger)
  quantity?: number; // e.g. 2
  pricePerUnit?: number; // e.g. 25000
  laborCost?: number; // e.g. 0
  transportCost?: number; // e.g. 0
  totalCost?: number; // e.g. 50000

  // Itemized costs
  parts: ItemizedPartCost[];
  labor: ItemizedLaborCost[];
  totalPartsCost: number;
  totalLaborCost: number;
  grandTotal: number;

  // Split-payment tracking across partners
  splits: PartnerPaymentSplit[];
  totalSettledAmount: number;
  remainingPendingAmount: number;
  overallSettlementStatus: 'PENDING' | 'PARTIAL' | 'SETTLED';

  // Upfront funding & mutual settlement tracking (e.g. Karan funded ₹50k, Jayeshbhai owes ₹25k)
  fundedByPartnerId?: string;
  fundedByPartnerName?: string;
  dueFromPartnerId?: string;
  dueFromPartnerName?: string;
  amountOwed?: number;

  // Complete Settlement Payment Audit History (Partner B repayments to Partner A)
  settlementHistory?: PartnerSettlementPayment[];

  // Vendor payment & Workshop receipt
  vendorPaymentMethod?: 'UPI' | 'Cash' | 'Bank Transfer (NEFT/RTGS)' | 'Cheque' | string;
  vendorPaymentRef?: string;
  voucherUrl?: string; // Main workshop bill / receipt
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;

  createdAt?: string;
  updatedAt?: string;
}

export type LedgerScope = 
  | 'ALL'
  | 'PARTNERSHIP_50_50'
  | 'MACHINES'
  | 'CLIENTS'
  | 'FUEL'
  | 'VENDORS'
  | 'STAFF'
  | 'LOANS'
  | 'PARTNERS'
  | 'CASH_BANK'
  | 'GST_TAX'
  | 'RECONCILIATION';

export interface TransactionLineItem {
  id: string;
  description: string;
  amount: number;
  type: 'DEBIT' | 'CREDIT';
}

export interface LedgerTransaction {
  id: string;
  createdAt?: string;
  serialRef: string; // format "# - Month - Year - Letter", e.g. "001-AUG-2026-A"
  date: string;
  type: 'INCOME' | 'EXPENSE' | 'PARTNER_DRAW' | 'TRANSFER';
  category: 
    | 'Client Rental Payment'
    | 'Diesel & Bulk Fuel'
    | 'Machinery Maintenance & Spares'
    | 'Operator & Driver Wages'
    | 'Asset Loan EMI'
    | 'Machinery Loan EMI'
    | 'Transportation & Logistics'
    | 'Equipment Mobilization & Freight'
    | 'Yard & Equipment Rent'
    | 'RTO Taxes & Insurance'
    | 'Site Travel & Food'
    | 'Lubricants & Consumables'
    | 'Partner Dividend'
    | 'Scrap / Asset Sale'
    | 'Other Operations'
    | string;
  partyName: string;
  partyType?: 'client' | 'vendor' | 'staff' | 'partner' | 'bank' | 'other';
  partyId?: string;
  machineId?: string;
  contractId?: string;
  invoiceId?: string;
  amount: number;
  paymentMode: 'Cash' | 'Bank Transfer (NEFT/RTGS)' | 'UPI' | 'Cheque' | string;
  referenceNo?: string;
  narration: string;
  amountInWords?: string;
  isVerified: boolean;
  bankReconciled?: boolean;
  lineItems?: TransactionLineItem[];
  gstAmount?: number;
  gstRate?: number;
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface CustomAliases {
  operations?: any;
  maintenance?: any;
  finance?: any;
  fleet?: any;
  dashboard?: string;
  ledger?: string;
  contracts?: string;
  payroll?: string;
  vault?: string;
  loans?: string;
  equity?: string;
  emiLedger?: string;
  loansAndEquity?: string;
  partnershipLedger?: string;
  maintenanceCategories?: Record<string, string>;
  financeCategories?: Record<string, string>;
  equipmentTypes?: Record<string, string>;
}

export interface EmiPaymentRecord {
  id: string;
  voucherNo?: string;
  voucherNumber?: string;
  loanId: string;
  machineId?: string;
  machineCode?: string;
  financerName?: string;
  loanAccountNo?: string;
  date?: string;
  paymentDate?: string;
  amount: number;
  principalComponent?: number;
  principalPortion?: number;
  interestComponent?: number;
  interestPortion?: number;
  paymentMode: 'Bank Transfer (NEFT/RTGS)' | 'Auto-Debit (ECS/NACH)' | 'Cheque' | 'UPI' | string;
  bankRef?: string;
  referenceNo?: string;
  remainingLoanBalance?: number;
  remainingBalance?: number;
  installmentNo?: number;
  totalInstallments?: number;
  remarks?: string;
  status?: 'DRAFT' | 'APPROVED';
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
}

export interface TaxSlab {
  id: string;
  minSalary: number;
  maxSalary: number | null;
  deductionAmount: number;
  isPercentage: boolean;
}

export interface WhatsAppAutomationSettings {
  enabled: boolean;
  dailyHisaabTime: string; // e.g. "20:00"
  dailyHisaabEnabled: boolean;
  emiAlertDaysBefore: number; // e.g. 3
  emiAlertEnabled: boolean;
  minEmiBankBuffer: number; // e.g. 50000
  docExpiryAlertEnabled: boolean;
  docExpiryDaysWarning: number; // e.g. 15
  karanPhone: string;
  jayeshPhone: string;
  webhookUrl?: string;
  apiKey?: string;
}

export interface CloudSnapshotRecord {
  id: string;
  timestamp: string;
  formattedDate: string;
  sizeBytes: number;
  entryCounts: {
    machines: number;
    ledger: number;
    contracts: number;
    payroll: number;
    partnershipLedger: number;
    loans: number;
  };
  storagePath?: string;
  status: 'verified' | 'restoring' | 'archived';
  dataPayload?: any; // serialized ERP state
}

export interface PartnerDividendRules {
  minOperatingFloat: number; // e.g. 100000
  depreciationReservePercent: number; // e.g. 10%
  reserveThresholdEnabled: boolean;
  emergencyRepairBuffer: number; // e.g. 50000
}

export interface OperatorWageSettings {
  dailyFoodBatta: number; // e.g. 250 (ખોરાકી ભથ્થું ₹/દિવસ)
  otHourlyRateMultiplier: number; // e.g. 1.5 (ઓવરટાઇમ ગુણક 1.0x, 1.25x, 1.5x)
  maxAdvancePercentOfSalary: number; // e.g. 40 (મહત્તમ એડવાન્સ મર્યાદા % e.g. 40%)
  requireMasterPinForExcessAdvance: boolean; // e.g. true (લિમિટથી વધુ એડવાન્સ માટે માસ્ટર પિન)
  autoCalculateBattaFromAttendance: boolean; // e.g. true
}

export interface TaxInvoiceSettings {
  defaultGstRate: number; // e.g. 18 (18% for Wet Lease SAC 9973 or 12% for Dry Lease)
  defaultSacCode: string; // e.g. "997312" (Leasing or rental services of machinery)
  rentalServiceType: 'WET_LEASE' | 'DRY_LEASE'; // Wet Lease (with operator & fuel) vs Dry Lease
  defaultTdsRate: number; // e.g. 2 (2% Sec 194C Company, 1% Sec 194C Individual, 10% Sec 194-I Plant & Machinery)
  tdsSection: '194C_COMPANY' | '194C_INDIVIDUAL' | '194I_MACHINERY';
  enableAutoRoundOff: boolean; // e.g. true (Auto-round invoice net to nearest ₹1)
  defaultPaymentGraceDays: number; // e.g. 15 days credit term
  rcmApplicableDefault: boolean; // Reverse Charge Mechanism toggle
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  ownerName: string;
  gstin: string;
  panNumber: string;
  phone: string;
  email: string;
  address: string;
  bankName: string;
  bankAccountNo: string;
  bankIfsc: string;
  bankBranch: string;
  upiId: string;
  masterPin: string;
  isPinLocked: boolean;
  logoUrl?: string;
  digitalSignatureUrl?: string;
  currencySymbol: string;
  watermarkEnabled?: boolean;
  watermarkOpacity?: number; // 0.05 to 0.2
  customAliases?: CustomAliases;
  theme?: 'light' | 'dark' | 'system';
  syncThemeToCloud?: boolean;
  language?: Language;
  firebaseBackupEnabled?: boolean;
  lastBackupDate?: string;
  taxSlabs?: TaxSlab[];
  whatsappAutomation?: WhatsAppAutomationSettings;
  cloudSnapshots?: CloudSnapshotRecord[];
  dividendRules?: PartnerDividendRules;
  operatorWageSettings?: OperatorWageSettings;
  taxInvoiceSettings?: TaxInvoiceSettings;
  companyMotto?: string;
  partner1?: string;
  partner2?: string;
  defaultMachine?: string;
  defaultReg?: string;
}

export interface AssetCategoryBudget {
  category: string;
  monthlyLimit: number;
}

export interface PartnershipLedgerEntry {
  id: string;
  createdAt?: string;
  voucherNumber?: string;
  serialRef?: string;
  type: 'Expense' | 'Settlement' | 'Income';
  date: string;
  description?: string;
  amount: number;
  payee?: 'Karan' | 'Jayeshbhai' | string;
  payer?: 'Karan' | 'Jayeshbhai' | string;
  receiver?: 'Karan' | 'Jayeshbhai' | string;
  paymentMethod: 'UPI' | 'Cash' | 'Bank Transfer' | string;
  referenceNo?: string;
  machineId?: string;
  machineCode?: string;
  status?: 'DRAFT' | 'APPROVED';
  receipt?: string | null;
  receiptType?: string | null;
  receiptName?: string | null;
  receiptSize?: number | null;
  category?: string;
  narration?: string;
  lineItems?: Array<{
    id: string;
    description: string;
    amount: number;
    type: 'DEBIT' | 'CREDIT';
  }>;
  remarks?: string;
  syncedToMasterLedger?: boolean;
  masterLedgerTxId?: string;
  source?: 'partnership' | 'master_cashbook';
  settledBatchId?: string;
}

export interface ERPState {
  settings: CompanySettings;
  machines: MachineAsset[];
  hmrLogs: HMRFuelLog[];
  fuelPurchases?: FuelBulkPurchase[];
  dispenseLogs?: BowserDispenseLog[];
  staff: StaffMember[];
  payroll?: PayrollRecord[];
  attendanceRecords?: any[];
  advances?: SalaryAdvance[];
  contracts: ClientRentalContract[];
  invoices: Invoice[];
  loans: AssetLoanEMI[];
  emiHistory?: EmiPaymentRecord[];
  partners: PartnerEquity[];
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  partnershipLedger?: PartnershipLedgerEntry[];
  ledger: LedgerTransaction[];
}
