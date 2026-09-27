/**
 * Automated Loan & Monthly Interest Calculations Engine for ARGO 4000 ERP
 * Supports reducing balance amortization, flat-rate calculations, and automated monthly interest splits.
 */

export interface AmortizationRow {
  installmentNo: number;
  dueDate: string;
  openingBalance: number;
  emiAmount: number;
  principalPortion: number;
  interestPortion: number;
  closingBalance: number;
}

export interface LoanCalculationSummary {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  monthlyInterestEstimate: number;
  totalInterestPayable: number;
  totalRepayment: number;
  effectiveMonthlyRate: number;
}

/**
 * Calculates the monthly EMI amount using standard reducing balance formula or flat rate
 */
export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  method: 'reducing' | 'flat' = 'reducing'
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRatePercent <= 0) return Math.round(principal / tenureMonths);

  if (method === 'flat') {
    const totalInterest = principal * (annualRatePercent / 100) * (tenureMonths / 12);
    const totalAmount = principal + totalInterest;
    return Math.round(totalAmount / tenureMonths);
  }

  // Reducing Balance Formula: E = P * r * (1+r)^N / ((1+r)^N - 1)
  const monthlyRate = annualRatePercent / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  if (factor === 1 || isNaN(factor)) return Math.round(principal / tenureMonths);

  const emi = (principal * monthlyRate * factor) / (factor - 1);
  return Math.round(emi);
}

/**
 * Calculates single month's interest on an outstanding balance
 */
export function calculateMonthlyInterest(
  outstandingBalance: number,
  annualRatePercent: number
): number {
  if (outstandingBalance <= 0 || annualRatePercent <= 0) return 0;
  const monthlyRate = annualRatePercent / 12 / 100;
  return Math.round(outstandingBalance * monthlyRate);
}

/**
 * Automatically breaks down an EMI payment into principal and interest portions
 * based on current outstanding balance and annual interest rate.
 */
export function calculateEmiPortions(
  outstandingBalance: number,
  emiAmount: number,
  annualRatePercent: number,
  method: 'reducing' | 'flat' = 'reducing',
  totalPrincipal?: number,
  totalTenureMonths?: number
): { principalPortion: number; interestPortion: number } {
  if (emiAmount <= 0) return { principalPortion: 0, interestPortion: 0 };

  if (method === 'flat' && totalPrincipal && totalTenureMonths && totalTenureMonths > 0) {
    const totalInterest = totalPrincipal * (annualRatePercent / 100) * (totalTenureMonths / 12);
    const monthlyInterest = Math.round(totalInterest / totalTenureMonths);
    const interestPortion = Math.min(emiAmount, monthlyInterest);
    const principalPortion = Math.max(0, emiAmount - interestPortion);
    return { principalPortion, interestPortion };
  }

  const interestPortion = Math.min(
    emiAmount,
    calculateMonthlyInterest(outstandingBalance, annualRatePercent)
  );
  const principalPortion = Math.max(0, emiAmount - interestPortion);

  return { principalPortion, interestPortion };
}

/**
 * Generates a full month-by-month amortization schedule for a loan
 */
export function generateAmortizationSchedule(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  startDateStr: string = new Date().toISOString().split('T')[0],
  method: 'reducing' | 'flat' = 'reducing',
  monthlyEmiOverride?: number
): AmortizationRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];

  const emi = monthlyEmiOverride && monthlyEmiOverride > 0
    ? monthlyEmiOverride
    : calculateMonthlyEmi(principal, annualRatePercent, tenureMonths, method);

  const schedule: AmortizationRow[] = [];
  let currentBalance = principal;

  const baseDate = new Date(startDateStr);
  const validBaseDate = isNaN(baseDate.getTime()) ? new Date() : baseDate;

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = new Date(validBaseDate);
    dueDate.setMonth(dueDate.getMonth() + i - 1);
    const dueDateFormatted = dueDate.toISOString().split('T')[0];

    let interestPart = 0;
    let principalPart = 0;

    if (method === 'flat') {
      const totalInterest = principal * (annualRatePercent / 100) * (tenureMonths / 12);
      interestPart = Math.round(totalInterest / tenureMonths);
      principalPart = Math.min(currentBalance, Math.round(principal / tenureMonths));
    } else {
      interestPart = calculateMonthlyInterest(currentBalance, annualRatePercent);
      principalPart = Math.max(0, emi - interestPart);
      if (i === tenureMonths || principalPart > currentBalance) {
        principalPart = currentBalance;
      }
    }

    const effectiveEmi = principalPart + interestPart;
    const closing = Math.max(0, currentBalance - principalPart);

    schedule.push({
      installmentNo: i,
      dueDate: dueDateFormatted,
      openingBalance: currentBalance,
      emiAmount: effectiveEmi,
      principalPortion: principalPart,
      interestPortion: interestPart,
      closingBalance: closing,
    });

    currentBalance = closing;
    if (currentBalance <= 0) break;
  }

  return schedule;
}

/**
 * Produces comprehensive loan summary with interest metrics
 */
export function getLoanCalculationSummary(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  method: 'reducing' | 'flat' = 'reducing'
): LoanCalculationSummary {
  const monthlyEmi = calculateMonthlyEmi(principal, annualRatePercent, tenureMonths, method);
  const totalRepayment = monthlyEmi * tenureMonths;
  const totalInterestPayable = Math.max(0, totalRepayment - principal);
  const monthlyInterestEstimate = tenureMonths > 0 ? Math.round(totalInterestPayable / tenureMonths) : 0;
  const effectiveMonthlyRate = annualRatePercent / 12;

  return {
    principal,
    annualRate: annualRatePercent,
    tenureMonths,
    monthlyEmi,
    monthlyInterestEstimate,
    totalInterestPayable,
    totalRepayment,
    effectiveMonthlyRate,
  };
}
