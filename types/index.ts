export interface Project {
  id: string;
  name: string;
  clientName: string;
  cost: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  projectId: string;
  title: string;
  vendor: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory = 
  | 'materials'
  | 'labor' 
  | 'equipment'
  | 'permits'
  | 'commission'
  | 'gst'
  | 'transportation'
  | 'travel'
  | 'miscellaneous';

export interface ProjectAnalytics {
  projectId: string;
  totalExpenses: number;
  remainingBalance: number;
  categoryBreakdown: Record<ExpenseCategory, number>;
  expenseCount: number;
}

export interface ClientAnalytics {
  clientName: string;
  projectCount: number;
  totalProjectCost: number;
  totalExpenses: number;
  totalRemaining: number;
}

export interface OverallAnalytics {
  totalProjects: number;
  totalEarnings: number;
  totalExpenses: number;
  totalProfit: number;
  categoryBreakdown: Record<ExpenseCategory, number>;
  topClients: ClientAnalytics[];
}

export interface AppData {
  projects: Project[];
  expenses: Expense[];
  lastSync: string;
} 