import { ClientAnalytics, Expense, ExpenseCategory, OverallAnalytics, Project, ProjectAnalytics } from '@/types/index';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface AppContextType {
  // Data
  projects: Project[];
  expenses: Expense[];
  
  // Project Management
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  
  // Expense Management
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  
  // Analytics
  getProjectAnalytics: (projectId: string) => ProjectAnalytics;
  getClientAnalytics: (clientName: string) => ClientAnalytics;
  getOverallAnalytics: () => OverallAnalytics;
  
  // Data Management
  resetData: () => void;
  exportData: () => string;
  importData: (data: string) => Promise<boolean>;
  
  // Loading State
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from AsyncStorage on app start
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [storedProjects, storedExpenses] = await Promise.all([
        AsyncStorage.getItem('projects'),
        AsyncStorage.getItem('expenses'),
      ]);

      if (storedProjects) {
        setProjects(JSON.parse(storedProjects));
      }

      if (storedExpenses) {
        setExpenses(JSON.parse(storedExpenses));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Save data to AsyncStorage
  const saveData = async (newProjects: Project[], newExpenses: Expense[]) => {
    try {
      await Promise.all([
        AsyncStorage.setItem('projects', JSON.stringify(newProjects)),
        AsyncStorage.setItem('expenses', JSON.stringify(newExpenses)),
      ]);
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  // Project Management
  const addProject = (projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newProject: Project = {
      ...projectData,
      id: Date.now().toString(),
      createdAt: now,
      updatedAt: now,
    };
    const newProjects = [...projects, newProject];
    setProjects(newProjects);
    saveData(newProjects, expenses);
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    const newProjects = projects.map(project =>
      project.id === id
        ? { ...project, ...updates, updatedAt: new Date().toISOString() }
        : project
    );
    setProjects(newProjects);
    saveData(newProjects, expenses);
  };

  const deleteProject = (id: string) => {
    const newProjects = projects.filter(project => project.id !== id);
    const newExpenses = expenses.filter(expense => expense.projectId !== id);
    setProjects(newProjects);
    setExpenses(newExpenses);
    saveData(newProjects, newExpenses);
  };

  // Expense Management
  const addExpense = (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newExpense: Expense = {
      ...expenseData,
      id: Date.now().toString(),
      createdAt: now,
      updatedAt: now,
    };
    const newExpenses = [...expenses, newExpense];
    setExpenses(newExpenses);
    saveData(projects, newExpenses);
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    const newExpenses = expenses.map(expense =>
      expense.id === id
        ? { ...expense, ...updates, updatedAt: new Date().toISOString() }
        : expense
    );
    setExpenses(newExpenses);
    saveData(projects, newExpenses);
  };

  const deleteExpense = (id: string) => {
    const newExpenses = expenses.filter(expense => expense.id !== id);
    setExpenses(newExpenses);
    saveData(projects, newExpenses);
  };

  // Analytics Functions
  const getProjectAnalytics = (projectId: string): ProjectAnalytics => {
    const project = projects.find(p => p.id === projectId);
    const projectExpenses = expenses.filter(e => e.projectId === projectId);
    
    const totalExpenses = projectExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const remainingBalance = (project?.cost || 0) - totalExpenses;
    
    const categoryBreakdown: Record<ExpenseCategory, number> = {
      materials: 0,
      labor: 0,
      equipment: 0,
      permits: 0,
      commission: 0,
      gst: 0,
      transportation: 0,
      travel: 0,
      miscellaneous: 0,
    };

    projectExpenses.forEach(expense => {
      categoryBreakdown[expense.category] += expense.amount;
    });

    return {
      projectId,
      totalExpenses,
      remainingBalance,
      categoryBreakdown,
      expenseCount: projectExpenses.length,
    };
  };

  const getClientAnalytics = (clientName: string): ClientAnalytics => {
    const clientProjects = projects.filter(p => p.clientName === clientName);
    const clientProjectIds = clientProjects.map(p => p.id);
    const clientExpenses = expenses.filter(e => clientProjectIds.includes(e.projectId));
    
    const totalProjectCost = clientProjects.reduce((sum, project) => sum + project.cost, 0);
    const totalExpenses = clientExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalRemaining = totalProjectCost - totalExpenses;

    return {
      clientName,
      projectCount: clientProjects.length,
      totalProjectCost,
      totalExpenses,
      totalRemaining,
    };
  };

  const getOverallAnalytics = (): OverallAnalytics => {
    const totalProjects = projects.length;
    const totalEarnings = projects.reduce((sum, project) => sum + project.cost, 0);
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalProfit = totalEarnings - totalExpenses;

    const categoryBreakdown: Record<ExpenseCategory, number> = {
      materials: 0,
      labor: 0,
      equipment: 0,
      permits: 0,
      commission: 0,
      gst: 0,
      transportation: 0,
      travel: 0,
      miscellaneous: 0,
    };

    expenses.forEach(expense => {
      categoryBreakdown[expense.category] += expense.amount;
    });

    // Get unique clients and their analytics
    const uniqueClients = [...new Set(projects.map(p => p.clientName))];
    const topClients = uniqueClients
      .map(clientName => getClientAnalytics(clientName))
      .sort((a, b) => b.totalProjectCost - a.totalProjectCost)
      .slice(0, 5);

    return {
      totalProjects,
      totalEarnings,
      totalExpenses,
      totalProfit,
      categoryBreakdown,
      topClients,
    };
  };

  // Data Management
  const resetData = async () => {
    setProjects([]);
    setExpenses([]);
    try {
      await Promise.all([
        AsyncStorage.removeItem('projects'),
        AsyncStorage.removeItem('expenses'),
      ]);
    } catch (error) {
      console.error('Error resetting data:', error);
    }
  };

  const exportData = (): string => {
    const data = {
      projects,
      expenses,
      lastSync: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  };

  const importData = async (dataString: string): Promise<boolean> => {
    try {
      const data = JSON.parse(dataString);
      if (data.projects && data.expenses) {
        setProjects(data.projects);
        setExpenses(data.expenses);
        await saveData(data.projects, data.expenses);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error importing data:', error);
      return false;
    }
  };

  const value: AppContextType = {
    projects,
    expenses,
    addProject,
    updateProject,
    deleteProject,
    addExpense,
    updateExpense,
    deleteExpense,
    getProjectAnalytics,
    getClientAnalytics,
    getOverallAnalytics,
    resetData,
    exportData,
    importData,
    isLoading,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}; 