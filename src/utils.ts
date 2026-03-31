import { Transaction, CreditScoreResult, MonthlyData } from './types';
import { format, parseISO, startOfMonth } from 'date-fns';

export const calculateCreditScore = (transactions: Transaction[]): CreditScoreResult => {
  let score = 50; // Base score
  const insights: string[] = [];

  const income = transactions.filter(t => t.type === 'income');
  const expenses = transactions.filter(t => t.type === 'expense');
  const savings = transactions.filter(t => t.type === 'savings');
  const chama = transactions.filter(t => t.category === 'Chama');

  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalSavings = savings.reduce((sum, t) => sum + t.amount, 0);

  // 1. Income Consistency
  const incomeFrequency = income.length;
  if (incomeFrequency >= 4) {
    score += 15;
    insights.push("Consistent weekly income detected.");
  } else if (incomeFrequency > 0) {
    score += 5;
    insights.push("Irregular cash flow detected.");
  }

  // 2. Savings Behavior
  const savingsRate = totalIncome > 0 ? (totalSavings / totalIncome) : 0;
  if (savingsRate > 0.2) {
    score += 20;
    insights.push("Strong savings discipline (over 20% of income).");
  } else if (savingsRate > 0.1) {
    score += 10;
    insights.push("Healthy savings habits.");
  }

  // 3. Debt/Expense Ratio
  const expenseRatio = totalIncome > 0 ? (totalExpenses / totalIncome) : 1;
  if (expenseRatio < 0.5) {
    score += 15;
    insights.push("Low spending relative to income.");
  } else if (expenseRatio > 0.9) {
    score -= 10;
    insights.push("High spending relative to income.");
  }

  // 4. Chama Participation
  if (chama.length >= 3) {
    score += 10;
    insights.push("Active Chama participation improves trust score.");
  }

  // 5. Bill Reliability (Tokens/Airtime)
  const bills = transactions.filter(t => t.category === 'Tokens' || t.category === 'Airtime');
  if (bills.length >= 2) {
    score += 5;
    insights.push("Reliable utility payment history.");
  }

  // Clamp score
  score = Math.min(100, Math.max(0, score));

  let riskLevel: 'Low' | 'Medium' | 'High' = 'High';
  if (score > 75) riskLevel = 'Low';
  else if (score > 45) riskLevel = 'Medium';

  const maxLoan = totalIncome * 0.4 * (score / 100) * 3; // Rough formula

  return {
    score,
    riskLevel,
    insights,
    loanEligibility: {
      maxAmount: Math.round(maxLoan / 100) * 100,
      interestRate: riskLevel === 'Low' ? 8 : riskLevel === 'Medium' ? 12 : 18,
      repaymentPeriod: 6
    }
  };
};

export const getMonthlyData = (transactions: Transaction[]): MonthlyData[] => {
  const months: Record<string, MonthlyData> = {};

  transactions.forEach(t => {
    const monthKey = format(parseISO(t.date), 'MMM yyyy');
    if (!months[monthKey]) {
      months[monthKey] = { month: monthKey, income: 0, expenses: 0, savings: 0 };
    }

    if (t.type === 'income') months[monthKey].income += t.amount;
    if (t.type === 'expense') months[monthKey].expenses += t.amount;
    if (t.type === 'savings') months[monthKey].savings += t.amount;
  });

  return Object.values(months).sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());
};

export const sampleTransactions: Transaction[] = [
  { id: '1', date: '2026-03-01', description: 'M-Pesa Deposit: Side Hustle Sales', amount: 15000, type: 'income', category: 'M-Pesa' },
  { id: '2', date: '2026-03-02', description: 'Rent Payment', amount: 8000, type: 'expense', category: 'Rent' },
  { id: '3', date: '2026-03-05', description: 'KPLC Tokens', amount: 1000, type: 'expense', category: 'Tokens' },
  { id: '4', date: '2026-03-08', description: 'M-Pesa Deposit: Freelance Work', amount: 12000, type: 'income', category: 'M-Pesa' },
  { id: '5', date: '2026-03-10', description: 'Chama Contribution', amount: 2000, type: 'savings', category: 'Chama' },
  { id: '6', date: '2026-03-15', description: 'Supermarket', amount: 3500, type: 'expense', category: 'Food' },
  { id: '7', date: '2026-03-20', description: 'Airtime Purchase', amount: 500, type: 'expense', category: 'Airtime' },
  { id: '8', date: '2026-03-22', description: 'M-Pesa Deposit: Sales', amount: 10000, type: 'income', category: 'M-Pesa' },
  { id: '9', date: '2026-03-25', description: 'Savings Deposit', amount: 5000, type: 'savings', category: 'Other' },
];
