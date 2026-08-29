export type Language = 'en' | 'gu' | 'hi';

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
  partsUsed: {
    partId?: string;
    partName: string;
    quantity: number;
    unitPrice?: number;
    total: number;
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
  otherDeductions?: number;
  totalDeductions?: number;
  netSalaryPaid: number;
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
  emiHistory?: EmiPaymentRecord[];
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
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

export type LedgerScope = 
  | 'ALL'
  | 'MACHINES'
  | 'CLIENTS'
  | 'FUEL'
  | 'VENDORS'
  | 'STAFF'
  | 'LOANS'
  | 'PARTNERS'
  | 'CASH_BANK'
  | 'GST_TAX';

export interface LedgerTransaction {
  id: string;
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
  isVerified: boolean;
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
  loans?: string;
  equity?: string;
  emiLedger?: string;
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
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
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
}

export interface ERPState {
  settings: CompanySettings;
  machines: MachineAsset[];
  hmrLogs: HMRFuelLog[];
  spareParts: SparePart[];
  maintenanceJobs?: MaintenanceJobCard[];
  jobCards?: MaintenanceJobCard[];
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
  ledger: LedgerTransaction[];
}
