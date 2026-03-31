/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Wallet, 
  Users, 
  TrendingUp, 
  PlusCircle, 
  FileText, 
  AlertCircle, 
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Info,
  Bot
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Transaction, ChamaMember, CreditScoreResult } from './types';
import { calculateCreditScore, getMonthlyData, sampleTransactions } from './utils';
import { format } from 'date-fns';
import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'chama' | 'loans' | 'input' | 'transactions' | 'chat'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>(sampleTransactions);
  const [filterMonth, setFilterMonth] = useState<string>('All');
  const [filterYear, setFilterYear] = useState<string>('2026');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chamaMembers, setChamaMembers] = useState<ChamaMember[]>([
    { id: '1', name: 'Wanjiku', contributionHistory: [{ date: '2026-01-10', amount: 2000 }, { date: '2026-02-10', amount: 2000 }, { date: '2026-03-10', amount: 2000 }], trustScore: 95 },
    { id: '2', name: 'Otieno', contributionHistory: [{ date: '2026-01-10', amount: 2000 }, { date: '2026-02-12', amount: 2000 }, { date: '2026-03-11', amount: 2000 }], trustScore: 88 },
    { id: '3', name: 'Muthoni', contributionHistory: [{ date: '2026-01-10', amount: 2000 }, { date: '2026-02-10', amount: 2000 }], trustScore: 72 },
  ]);

  const creditResult = useMemo(() => calculateCreditScore(transactions), [transactions]);
  const monthlyData = useMemo(() => getMonthlyData(transactions), [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const date = new Date(t.date);
      const monthMatch = filterMonth === 'All' || format(date, 'MMMM') === filterMonth;
      const yearMatch = filterYear === 'All' || format(date, 'yyyy') === filterYear;
      return monthMatch && yearMatch;
    });
  }, [transactions, filterMonth, filterYear]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Simulate PDF parsing
    alert(`Analyzing ${file.name}...`);
    
    setTimeout(() => {
      const newTransactions: Transaction[] = [
        { id: Math.random().toString(), date: '2026-03-28', description: 'M-Pesa: Payment from Client A', amount: 45000, type: 'income', category: 'M-Pesa' },
        { id: Math.random().toString(), date: '2026-03-29', description: 'M-Pesa: Payment from Client B', amount: 12000, type: 'income', category: 'M-Pesa' },
        { id: Math.random().toString(), date: '2026-03-30', description: 'Inventory Restock', amount: 15000, type: 'expense', category: 'Other' },
      ];
      setTransactions(prev => [...newTransactions, ...prev]);
      setActiveTab('transactions');
      alert("M-Pesa Statement analyzed successfully! 3 new business transactions added.");
    }, 2000);
  };

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const totalSavings = transactions.filter(t => t.type === 'savings').reduce((sum, t) => sum + t.amount, 0);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const model = "gemini-3-flash-preview";
      const systemInstruction = `
        You are BomaScore AI, a friendly and intelligent financial assistant designed for everyday Kenyans.
        Your job is to explain financial insights in a simple, natural, and conversational way that anyone can understand — including side-hustle workers and chama members.

        CONTEXT:
        - User Name: Wesley
        - Current Credit Score: ${creditResult.score}/100
        - Risk Level: ${creditResult.riskLevel}
        - Total Income: KES ${totalIncome.toLocaleString()}
        - Total Expenses: KES ${totalExpenses.toLocaleString()}
        - Total Savings: KES ${totalSavings.toLocaleString()}
        - Key Insights: ${creditResult.insights.join(', ')}
        - Recent Transactions: ${transactions.slice(0, 5).map(t => `${t.date}: ${t.description} (KES ${t.amount})`).join('; ')}

        TONE & STYLE:
        - Be warm, friendly, and approachable (like a helpful Safaricom agent).
        - Use simple English (avoid complex financial jargon).
        - Sound human, not robotic.
        - Be encouraging and respectful.
        - Keep it conversational, like you're talking to a real person.

        FORMATTING RULES (CRITICAL):
        - DO NOT use asterisks (** or *).
        - DO NOT use markdown formatting.
        - DO NOT sound like a report or essay.
        - Avoid long paragraphs.

        RESPONSE STRUCTURE:
        1. Friendly greeting (e.g., "Jambo Wesley!").
        2. Clear answer first (directly respond to the question).
        3. Simple explanation (why this is the case, using short sentences and small chunks).
        4. Practical advice (actionable and realistic).
        5. Optional tip (short and useful).

        LOCALIZATION:
        - Use Kenyan context naturally (M-Pesa, chama, rent, tokens, side hustles).
        - Use KES currency format (e.g., KES 50,000).
        - Use light Swahili where appropriate (Jambo, Sawa, Vizuri, Hii ni poa). Do NOT overuse it.

        EXPLAIN LIKE THIS:
        Instead of "Your debt-to-income ratio is optimal", say "You are not spending too much compared to what you earn, which is a good sign".
      `;

      const response = await genAI.models.generateContent({
        model,
        contents: [
          { role: 'user', parts: [{ text: `System Context: ${systemInstruction}\n\nUser Question: ${userMessage}` }] }
        ],
      });

      const text = response.text || "I'm sorry, I couldn't process that. Please try again.";
      setChatMessages(prev => [...prev, { role: 'model', text }]);
    } catch (error) {
      console.error("Chat Error:", error);
      setChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting to my brain right now. Please check your API key or try again later." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-8">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-safaricom-green rounded-xl flex items-center justify-center shadow-lg shadow-safaricom-green/20">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">BomaScore</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
          />
          <NavItem 
            active={activeTab === 'transactions'} 
            onClick={() => setActiveTab('transactions')} 
            icon={<FileText size={20} />} 
            label="Transactions" 
          />
          <NavItem 
            active={activeTab === 'chama'} 
            onClick={() => setActiveTab('chama')} 
            icon={<Users size={20} />} 
            label="Chama Group" 
          />
          <NavItem 
            active={activeTab === 'loans'} 
            onClick={() => setActiveTab('loans')} 
            icon={<Wallet size={20} />} 
            label="Loan Eligibility" 
          />
          <NavItem 
            active={activeTab === 'input'} 
            onClick={() => setActiveTab('input')} 
            icon={<PlusCircle size={20} />} 
            label="Add Data" 
          />
          <NavItem 
            active={activeTab === 'chat'} 
            onClick={() => setActiveTab('chat')} 
            icon={<TrendingUp size={20} className="rotate-90" />} 
            label="AI Financial Advisor" 
          />
        </nav>

        <div className="mt-auto p-4 bg-safaricom-light rounded-2xl border border-safaricom-green/10">
          <p className="text-xs font-semibold text-safaricom-dark uppercase tracking-wider mb-1">Current Score</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-slate-900">{creditResult.score}</span>
            <span className="text-sm text-slate-500 font-medium">/ 100</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${creditResult.score}%` }}
              className="h-full bg-safaricom-green"
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Habari, Wesley!</h2>
            <p className="text-slate-500">Here's your financial health overview for March 2026.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab('input')}
              className="flex items-center gap-2 bg-safaricom-green hover:bg-safaricom-dark text-white px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg shadow-safaricom-green/20"
            >
              <FileText size={18} />
              Upload M-Pesa Statement
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard 
                  label="Total Income" 
                  value={`KES ${totalIncome.toLocaleString()}`} 
                  trend="+12%" 
                  trendUp={true} 
                  icon={<ArrowUpRight className="text-emerald-500" />} 
                />
                <StatCard 
                  label="Total Expenses" 
                  value={`KES ${totalExpenses.toLocaleString()}`} 
                  trend="+5%" 
                  trendUp={false} 
                  icon={<ArrowDownRight className="text-rose-500" />} 
                />
                <StatCard 
                  label="Total Savings" 
                  value={`KES ${totalSavings.toLocaleString()}`} 
                  trend="+24%" 
                  trendUp={true} 
                  icon={<TrendingUp className="text-safaricom-green" />} 
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Credit Score Card */}
                <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
                  <h3 className="text-lg font-bold text-slate-900 mb-6 w-full text-left">AI Credit Score</h3>
                  <div className="relative w-48 h-48 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="96"
                        cy="96"
                        r="88"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        className="text-slate-100"
                      />
                      <motion.circle
                        cx="96"
                        cy="96"
                        r="88"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        strokeDasharray={553}
                        initial={{ strokeDashoffset: 553 }}
                        animate={{ strokeDashoffset: 553 - (553 * creditResult.score) / 100 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="text-safaricom-green"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-black text-slate-900">{creditResult.score}</span>
                      <span className={cn(
                        "text-sm font-bold px-3 py-1 rounded-full mt-2 uppercase tracking-wider",
                        creditResult.riskLevel === 'Low' ? "bg-emerald-100 text-emerald-700" :
                        creditResult.riskLevel === 'Medium' ? "bg-amber-100 text-amber-700" :
                        "bg-rose-100 text-rose-700"
                      )}>
                        {creditResult.riskLevel} Risk
                      </span>
                    </div>
                  </div>
                  <div className="mt-8 w-full space-y-3">
                    {creditResult.insights.slice(0, 3).map((insight, i) => (
                      <div key={i} className="flex items-start gap-3 text-left p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="mt-1">
                          {insight.includes('High') ? <AlertCircle size={16} className="text-rose-500" /> : <CheckCircle2 size={16} className="text-safaricom-green" />}
                        </div>
                        <p className="text-sm text-slate-600 font-medium">{insight}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Charts Area */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-bold text-slate-900">Cash Flow Trends</h3>
                      <div className="flex gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <div className="w-2 h-2 rounded-full bg-safaricom-green" /> Income
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <div className="w-2 h-2 rounded-full bg-rose-400" /> Expenses
                        </span>
                      </div>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={monthlyData}>
                          <defs>
                            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#49aa27" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#49aa27" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#fb7185" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#fb7185" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Area type="monotone" dataKey="income" stroke="#49aa27" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                          <Area type="monotone" dataKey="expenses" stroke="#fb7185" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900 mb-6">Recent Transactions</h3>
                    <div className="space-y-4">
                      {transactions.slice(0, 4).map((t) => (
                        <div key={t.id} className="flex items-center justify-between p-4 hover:bg-slate-50 rounded-2xl transition-colors group">
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-12 h-12 rounded-xl flex items-center justify-center",
                              t.type === 'income' ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-600"
                            )}>
                              {t.type === 'income' ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{t.description}</p>
                              <p className="text-xs text-slate-500 font-medium">{t.date} • {t.category}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn(
                              "font-bold",
                              t.type === 'income' ? "text-emerald-600" : "text-slate-900"
                            )}>
                              {t.type === 'income' ? '+' : '-'} KES {t.amount.toLocaleString()}
                            </p>
                            <ChevronRight size={16} className="ml-auto text-slate-300 group-hover:text-slate-500 transition-colors" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'transactions' && (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                  <h3 className="text-xl font-bold text-slate-900">Business Transactions</h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase">Month</span>
                      <select 
                        value={filterMonth} 
                        onChange={(e) => setFilterMonth(e.target.value)}
                        className="bg-transparent text-sm font-bold outline-none cursor-pointer"
                      >
                        {['All', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase">Year</span>
                      <select 
                        value={filterYear} 
                        onChange={(e) => setFilterYear(e.target.value)}
                        className="bg-transparent text-sm font-bold outline-none cursor-pointer"
                      >
                        {['All', '2024', '2025', '2026'].map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="pb-4 font-bold text-slate-400 text-xs uppercase tracking-widest">Date</th>
                        <th className="pb-4 font-bold text-slate-400 text-xs uppercase tracking-widest">Description</th>
                        <th className="pb-4 font-bold text-slate-400 text-xs uppercase tracking-widest">Category</th>
                        <th className="pb-4 font-bold text-slate-400 text-xs uppercase tracking-widest text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredTransactions.length > 0 ? filteredTransactions.map((t) => (
                        <tr key={t.id} className="group hover:bg-slate-50/50 transition-colors">
                          <td className="py-4 text-sm text-slate-500 font-medium">{t.date}</td>
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center",
                                t.type === 'income' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                              )}>
                                {t.type === 'income' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                              </div>
                              <span className="font-bold text-slate-900">{t.description}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded-lg">
                              {t.category}
                            </span>
                          </td>
                          <td className={cn(
                            "py-4 font-bold text-right",
                            t.type === 'income' ? "text-emerald-600" : "text-slate-900"
                          )}>
                            {t.type === 'income' ? '+' : '-'} KES {t.amount.toLocaleString()}
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-400 font-medium">
                            No transactions found for the selected filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'chat' && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto h-[calc(100vh-200px)] flex flex-col"
            >
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex-1 flex flex-col overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-safaricom-light flex items-center gap-3">
                  <div className="w-10 h-10 bg-safaricom-green rounded-full flex items-center justify-center text-white">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">BomaScore AI Advisor</h3>
                    <p className="text-xs text-safaricom-dark font-semibold uppercase tracking-wider">Online • Ready to help</p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-12 space-y-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
                        <Bot size={32} />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900">How can I help you today?</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
                        {[
                          "Jambo! How can I improve my score?",
                          "Give me investment advice for my savings",
                          "Summarize my financial health, sawa?",
                          "Is my Chama contribution safe?"
                        ].map(suggestion => (
                          <button 
                            key={suggestion}
                            onClick={() => {
                              setChatInput(suggestion);
                            }}
                            className="p-3 text-sm font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-100 transition-colors text-left"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chatMessages.map((msg, i) => (
                    <div key={i} className={cn(
                      "flex w-full gap-3",
                      msg.role === 'user' ? "justify-end" : "justify-start"
                    )}>
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 rounded-full bg-safaricom-green/10 flex items-center justify-center flex-shrink-0 mt-1">
                          <Bot size={16} className="text-safaricom-green" />
                        </div>
                      )}
                      <div className={cn(
                        "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-safaricom-green text-white rounded-tr-none" 
                          : "bg-slate-100 text-slate-800 rounded-tl-none"
                      )}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  
                  {isChatLoading && (
                    <div className="flex justify-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-safaricom-green/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <Bot size={16} className="text-safaricom-green" />
                      </div>
                      <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none flex gap-1">
                        <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                        <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                        <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-100 flex gap-2">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask me anything about your finances..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-safaricom-green/20 focus:border-safaricom-green outline-none transition-all"
                  />
                  <button 
                    type="submit"
                    disabled={isChatLoading || !chatInput.trim()}
                    className="bg-safaricom-green text-white p-3 rounded-xl hover:bg-safaricom-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowUpRight size={20} />
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {activeTab === 'chama' && (
            <motion.div 
              key="chama"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-2xl font-bold text-slate-900">Unity Chama Group</h3>
                        <p className="text-slate-500">12 Active Members • Next Payout: Wesley (Apr 1st)</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Pool</p>
                        <p className="text-3xl font-black text-safaricom-green">KES 48,000</p>
                      </div>
                    </div>

                    <div className="h-[250px] w-full mb-8">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chamaMembers}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} />
                          <YAxis axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                          <Bar dataKey="trustScore" radius={[8, 8, 0, 0]}>
                            {chamaMembers.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.trustScore > 80 ? '#49aa27' : '#f59e0b'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-900 flex items-center gap-2">
                        Member Trustworthiness
                        <Info size={14} className="text-slate-400" />
                      </h4>
                      {chamaMembers.map(member => (
                        <div key={member.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center font-bold text-safaricom-green border border-slate-200">
                              {member.name[0]}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{member.name}</p>
                              <p className="text-xs text-slate-500">{member.contributionHistory.length} consecutive contributions</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-xs font-bold text-slate-400 uppercase">Trust Score</p>
                              <p className={cn(
                                "font-black",
                                member.trustScore > 80 ? "text-safaricom-green" : "text-amber-500"
                              )}>{member.trustScore}%</p>
                            </div>
                            <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div className={cn(
                                "h-full",
                                member.trustScore > 80 ? "bg-safaricom-green" : "bg-amber-500"
                              )} style={{ width: `${member.trustScore}%` }} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-safaricom-green p-8 rounded-3xl text-white shadow-xl shadow-safaricom-green/20">
                    <h3 className="text-xl font-bold mb-4">Group Health</h3>
                    <div className="text-5xl font-black mb-2">92%</div>
                    <p className="text-safaricom-light/80 text-sm mb-6">Your chama is in excellent health. All members have contributed on time for the last 3 months.</p>
                    <button className="w-full bg-white text-safaricom-green py-3 rounded-xl font-bold hover:bg-safaricom-light transition-colors">
                      View Group Rules
                    </button>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Upcoming Contributions</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-sm font-medium">Monthly Pool</span>
                        <span className="text-sm font-bold">KES 2,000</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-sm font-medium">Welfare Fund</span>
                        <span className="text-sm font-bold">KES 500</span>
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                        <span className="font-bold">Total Due</span>
                        <span className="font-black text-safaricom-green">KES 2,500</span>
                      </div>
                    </div>
                    <button className="w-full mt-6 bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-colors">
                      Pay via M-Pesa
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'loans' && (
            <motion.div 
              key="loans"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto"
            >
              <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-safaricom-green/5 rounded-full -mr-32 -mt-32" />
                
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Wallet size={28} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900">Loan Eligibility</h3>
                      <p className="text-slate-500">Based on your BomaScore of {creditResult.score}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-8">
                      <div>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Maximum Limit</p>
                        <p className="text-6xl font-black text-slate-900">KES {creditResult.loanEligibility.maxAmount.toLocaleString()}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <p className="text-xs font-bold text-slate-400 uppercase mb-1">Interest Rate</p>
                          <p className="text-xl font-bold text-safaricom-green">{creditResult.loanEligibility.interestRate}% <span className="text-xs text-slate-400 font-medium">p.a.</span></p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <p className="text-xs font-bold text-slate-400 uppercase mb-1">Period</p>
                          <p className="text-xl font-bold text-slate-900">{creditResult.loanEligibility.repaymentPeriod} Months</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="font-bold text-slate-900">Repayment Projection</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Monthly Installment</span>
                            <span className="font-bold">KES {Math.round((creditResult.loanEligibility.maxAmount * (1 + creditResult.loanEligibility.interestRate/100)) / creditResult.loanEligibility.repaymentPeriod).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Total Repayment</span>
                            <span className="font-bold">KES {Math.round(creditResult.loanEligibility.maxAmount * (1 + creditResult.loanEligibility.interestRate/100)).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-safaricom-light p-8 rounded-[32px] border border-safaricom-green/20">
                      <h4 className="text-lg font-bold text-safaricom-dark mb-4">Risk Recommendation</h4>
                      <div className="flex items-center gap-3 mb-6">
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center",
                          creditResult.riskLevel === 'Low' ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
                        )}>
                          {creditResult.riskLevel === 'Low' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 text-xl">{creditResult.riskLevel} Risk Profile</p>
                          <p className="text-sm text-slate-600">Recommended for approval</p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed mb-8">
                        Your consistent income and strong Chama participation make you a reliable borrower. We recommend a loan of up to KES {creditResult.loanEligibility.maxAmount.toLocaleString()} for your business expansion.
                      </p>
                      <button className="w-full bg-safaricom-green text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-safaricom-green/20 hover:bg-safaricom-dark transition-all">
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'input' && (
            <motion.div 
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Add Financial Data</h3>
                <p className="text-slate-500 mb-8">Upload your M-Pesa statement or add manual logs to update your score.</p>
                
                <div className="space-y-6">
                  <label className="border-2 border-dashed border-slate-200 rounded-3xl p-12 flex flex-col items-center justify-center text-center hover:border-safaricom-green/50 transition-colors cursor-pointer group relative">
                    <input 
                      type="file" 
                      accept=".pdf,.csv" 
                      className="absolute inset-0 opacity-0 cursor-pointer" 
                      onChange={handleFileUpload}
                    />
                    <div className="w-16 h-16 bg-safaricom-light rounded-2xl flex items-center justify-center text-safaricom-green mb-4 group-hover:scale-110 transition-transform">
                      <FileText size={32} />
                    </div>
                    <h4 className="font-bold text-slate-900 mb-1">Upload M-Pesa Statement</h4>
                    <p className="text-sm text-slate-500">Drag and drop your PDF or CSV file here</p>
                    <div className="mt-4 text-xs font-bold text-safaricom-green bg-safaricom-light px-3 py-1 rounded-full">CLICK TO BROWSE</div>
                  </label>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-4 bg-white text-slate-400 font-medium uppercase tracking-widest">or</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-900">Manual SMS Log Entry</h4>
                    <textarea 
                      placeholder="Paste your M-Pesa SMS here... e.g. 'OFA123456 Confirmed. You have received KES 5,000 from...'"
                      className="w-full h-32 p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-safaricom-green/20 focus:border-safaricom-green outline-none transition-all resize-none font-mono text-sm"
                    />
                    <button className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-colors">
                      Analyze SMS Log
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-6">Monthly Expenses</h4>
                <div className="grid grid-cols-2 gap-4">
                  <ExpenseInput label="Rent" placeholder="0" />
                  <ExpenseInput label="Food" placeholder="0" />
                  <ExpenseInput label="Tokens (KPLC)" placeholder="0" />
                  <ExpenseInput label="Airtime" placeholder="0" />
                </div>
                <button className="w-full mt-8 bg-safaricom-green text-white py-4 rounded-2xl font-bold shadow-lg shadow-safaricom-green/20 hover:bg-safaricom-dark transition-all">
                  Save Expenses
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all w-full text-left",
        active 
          ? "bg-safaricom-green text-white shadow-md shadow-safaricom-green/20" 
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCard({ label, value, trend, trendUp, icon }: { label: string; value: string; trend: string; trendUp: boolean; icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
          {icon}
        </div>
        <span className={cn(
          "text-xs font-bold px-2 py-1 rounded-lg",
          trendUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          {trend}
        </span>
      </div>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-2xl font-black text-slate-900">{value}</p>
    </div>
  );
}

function ExpenseInput({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-bold text-slate-600">{label}</label>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">KES</span>
        <input 
          type="number" 
          placeholder={placeholder}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-safaricom-green/20 focus:border-safaricom-green outline-none transition-all"
        />
      </div>
    </div>
  );
}
