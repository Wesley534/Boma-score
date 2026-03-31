export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer' | 'savings';
  category: 'M-Pesa' | 'Airtime' | 'Rent' | 'Food' | 'Tokens' | 'Chama' | 'Other';
}

export interface ChamaMember {
  id: string;
  name: string;
  contributionHistory: { date: string; amount: number }[];
  trustScore: number;
}

export interface CreditScoreResult {
  score: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  insights: string[];
  loanEligibility: {
    maxAmount: number;
    interestRate: number;
    repaymentPeriod: number;
  };
}

export interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
  savings: number;
}
