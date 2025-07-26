// File: app/(tabs)/expenses.tsx
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors, ThemeColors } from '@/constants/Colors';
import { useAsyncStorage } from '@/hooks/useAsyncStorage';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface Expense {
  id: string;
  date: string;
  title: string;
  vendor: string;
  amount: number;
}

interface Vendor {
  id: string;
  name: string;
  createdDate: string;
}

interface ExpenseSummary {
  daily: number;
  weekly: number;
  monthly: number;
}

function isSameDay(d1: Date, d2: Date) {
  return d1.toDateString() === d2.toDateString();
}

function isSameWeek(d1: Date, d2: Date) {
  const startOfWeek1 = new Date(d1);
  startOfWeek1.setDate(d1.getDate() - d1.getDay());
  const startOfWeek2 = new Date(d2);
  startOfWeek2.setDate(d2.getDate() - d2.getDay());
  return isSameDay(startOfWeek1, startOfWeek2);
}

function isSameMonth(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();
}

export default function ExpensesScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { getItem, setItem } = useAsyncStorage();
  
  // Form states
  const [title, setTitle] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [newVendorName, setNewVendorName] = useState('');
  const [amount, setAmount] = useState('');
  const [isAddingVendor, setIsAddingVendor] = useState(false);
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  
  // Data states
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary>({ daily: 0, weekly: 0, monthly: 0 });
  const [recent, setRecent] = useState<Expense[]>([]);
  
  // UI states
  const [message, setMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadVendors = useCallback(async () => {
    try {
      const vendorData = (await getItem<Vendor[]>('vendors')) || [];
      setVendors(vendorData);
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  }, [getItem]);

  const loadExpenses = useCallback(async () => {
    try {
      const expenseData = (await getItem<Expense[]>('expenses')) || [];
      setExpenses(expenseData);
      
      const now = new Date();
      let daily = 0, weekly = 0, monthly = 0;
      
      expenseData.forEach(exp => {
        const expDate = new Date(exp.date);
        if (isSameDay(expDate, now)) daily += exp.amount;
        if (isSameWeek(expDate, now)) weekly += exp.amount;
        if (isSameMonth(expDate, now)) monthly += exp.amount;
      });
      
      setSummary({ daily, weekly, monthly });
      setRecent(expenseData
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
      );
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  }, [getItem]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadVendors(), loadExpenses()]);
    setRefreshing(false);
  }, [loadVendors, loadExpenses]);

  useFocusEffect(
    useCallback(() => {
      loadVendors();
      loadExpenses();
    }, [loadVendors, loadExpenses])
  );

  const handleAddVendor = async () => {
    if (!newVendorName.trim()) {
      Alert.alert('त्रुटी', 'कृपया विक्रेत्याचे नाव टाका.');
      return;
    }

    // Check if vendor already exists
    const existingVendor = vendors.find(v => 
      v.name.toLowerCase().trim() === newVendorName.toLowerCase().trim()
    );
    
    if (existingVendor) {
      Alert.alert('त्रुटी', 'हा विक्रेता आधीपासूनच अस्तित्वात आहे.');
      return;
    }

    try {
      const newVendor: Vendor = {
        id: `VENDOR_${Date.now()}`,
        name: newVendorName.trim(),
        createdDate: new Date().toISOString(),
      };

      const updatedVendors = [...vendors, newVendor];
      await setItem('vendors', updatedVendors);
      setVendors(updatedVendors);
      setSelectedVendor(newVendor.name);
      setNewVendorName('');
      setIsAddingVendor(false);
      setMessage('✅ नवा विक्रेता यशस्वीरित्या जोडला गेला!');
      
      // Auto-hide message
      setTimeout(() => setMessage(null), 2000);
    } catch (error) {
      console.error('Error adding vendor:', error);
      Alert.alert('त्रुटी', 'विक्रेता जोडण्यात समस्या आली.');
    }
  };

  const handleAddExpense = async () => {
    if (!title.trim()) {
      Alert.alert('त्रुटी', 'कृपया खर्चाचे शीर्षक टाका.');
      return;
    }
    
    if (!selectedVendor.trim()) {
      Alert.alert('त्रुटी', 'कृपया विक्रेता निवडा.');
      return;
    }
    
    if (isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('त्रुटी', 'कृपया योग्य रक्कम टाका.');
      return;
    }

    try {
      const newExpense: Expense = {
        id: `EXP_${Date.now()}`,
        date: new Date().toISOString(),
        title: title.trim(),
        vendor: selectedVendor.trim(),
        amount: Number(amount),
      };

      const updatedExpenses = [...expenses, newExpense];
      await setItem('expenses', updatedExpenses);
      
      // Auto-create vendor if it doesn't exist
      const vendorExists = vendors.some(v => v.name === selectedVendor);
      if (!vendorExists) {
        const newVendor: Vendor = {
          id: `VENDOR_${Date.now()}`,
          name: selectedVendor.trim(),
          createdDate: new Date().toISOString(),
        };
        const updatedVendors = [...vendors, newVendor];
        await setItem('vendors', updatedVendors);
        setVendors(updatedVendors);
      }

      // Reset form
      setTitle('');
      setSelectedVendor('');
      setAmount('');
      setMessage(`✅ खर्च #${newExpense.id.slice(-6)} यशस्वीरित्या जोडला गेला!`);
      
      // Reload data
      await loadExpenses();
      
      // Auto-hide message
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Error adding expense:', error);
      Alert.alert('त्रुटी', 'खर्च जोडण्यात समस्या आली.');
    }
  };

  const resetForm = () => {
    setTitle('');
    setSelectedVendor('');
    setNewVendorName('');
    setAmount('');
    setIsAddingVendor(false);
    setShowVendorDropdown(false);
    setMessage(null);
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: '#f2f2f2' }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedText type="title" style={[styles.screenTitle, { color: colors.primary }]}>
        खर्च व्यवस्थापन
      </ThemedText>

      {/* Add Expense Form */}
      <ThemedView style={styles.formCard}>
        <ThemedText type="subtitle" style={styles.cardTitle}>नवा खर्च जोडा</ThemedText>
        
        {/* Title Input */}
        <View style={styles.inputGroup}>
          <ThemedText style={styles.inputLabel}>शीर्षक *</ThemedText>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="खर्चाचे शीर्षक (उदा. भाजी खरेदी)"
            placeholderTextColor={colors.text + '80'}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Vendor Selection */}
        <View style={styles.inputGroup}>
          <ThemedText style={styles.inputLabel}>विक्रेता *</ThemedText>
          
          {!isAddingVendor ? (
            <>
              <TouchableOpacity
                style={[styles.input, styles.dropdownButton, { borderColor: colors.border }]}
                onPress={() => setShowVendorDropdown(!showVendorDropdown)}
              >
                <ThemedText style={[styles.dropdownText, { color: selectedVendor ? colors.text : colors.text + '80' }]}>
                  {selectedVendor || 'विक्रेता निवडा'}
                </ThemedText>
                <ThemedText style={styles.dropdownIcon}>
                  {showVendorDropdown ? '▲' : '▼'}
                </ThemedText>
              </TouchableOpacity>

              {showVendorDropdown && (
                <View style={[styles.dropdown, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                  {vendors.length === 0 ? (
                    <TouchableOpacity style={styles.dropdownItem}>
                      <ThemedText style={[styles.dropdownItemText, { color: colors.text + '80' }]}>
                        कोणतेही विक्रेते नाहीत
                      </ThemedText>
                    </TouchableOpacity>
                  ) : (
                    vendors.map((vendor) => (
                      <TouchableOpacity
                        key={vendor.id}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSelectedVendor(vendor.name);
                          setShowVendorDropdown(false);
                        }}
                      >
                        <ThemedText style={[styles.dropdownItemText, { color: colors.text }]}>
                          {vendor.name}
                        </ThemedText>
                      </TouchableOpacity>
                    ))
                  )}
                </View>
              )}

              <TouchableOpacity
                style={[styles.addVendorButton, { backgroundColor: colors.secondary + '20', borderColor: colors.secondary }]}
                onPress={() => setIsAddingVendor(true)}
              >
                <ThemedText style={[styles.addVendorText, { color: colors.secondary }]}>
                  ➕ नवा विक्रेता जोडा
                </ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.newVendorContainer}>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
                placeholder="नव्या विक्रेत्याचे नाव"
                placeholderTextColor={colors.text + '80'}
                value={newVendorName}
                onChangeText={setNewVendorName}
              />
              <View style={styles.vendorButtonRow}>
                <TouchableOpacity
                  style={[styles.vendorActionButton, { backgroundColor: colors.success }]}
                  onPress={handleAddVendor}
                >
                  <ThemedText style={styles.vendorActionButtonText}>✅ जोडा</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.vendorActionButton, { backgroundColor: colors.border }]}
                  onPress={() => {
                    setIsAddingVendor(false);
                    setNewVendorName('');
                  }}
                >
                  <ThemedText style={[styles.vendorActionButtonText, { color: colors.text }]}>❌ रद्द करा</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Amount Input */}
        <View style={styles.inputGroup}>
          <ThemedText style={styles.inputLabel}>रक्कम *</ThemedText>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="₹0"
            placeholderTextColor={colors.text + '80'}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.primary }]}
            onPress={handleAddExpense}
            disabled={isAddingVendor}
          >
            <ThemedText style={styles.submitButtonText}>💾 खर्च जोडा</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: colors.border }]}
            onPress={resetForm}
          >
            <ThemedText style={[styles.resetButtonText, { color: colors.text }]}>🔄 रिसेट</ThemedText>
          </TouchableOpacity>
        </View>

        {message && (
          <View style={[styles.messageContainer, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
            <ThemedText style={[styles.message, { color: colors.success }]}>
              {message}
            </ThemedText>
          </View>
        )}
      </ThemedView>

      {/* Expense Summary */}
      <ThemedView style={styles.summaryCard}>
        <ThemedText type="subtitle" style={styles.cardTitle}>खर्चाचा सारांश</ThemedText>
        
        <View style={styles.summaryGrid}>
          <View style={[styles.summaryItem, { backgroundColor: '#FFEBEE' }]}>
            <ThemedText style={styles.summaryIcon}>📅</ThemedText>
            <ThemedText style={styles.summaryLabel}>आजचे</ThemedText>
            <ThemedText style={[styles.summaryAmount, { color: ThemeColors.muttonThali }]}>₹{summary.daily}</ThemedText>
          </View>
          
          <View style={[styles.summaryItem, { backgroundColor: '#F3E5F5' }]}>
            <ThemedText style={styles.summaryIcon}>📊</ThemedText>
            <ThemedText style={styles.summaryLabel}>या आठवड्याचे</ThemedText>
            <ThemedText style={[styles.summaryAmount, { color: ThemeColors.muttonThali }]}>₹{summary.weekly}</ThemedText>
          </View>
          
          <View style={[styles.summaryItem, { backgroundColor: '#E8F5E8' }]}>
            <ThemedText style={styles.summaryIcon}>📈</ThemedText>
            <ThemedText style={styles.summaryLabel}>या महिन्याचे</ThemedText>
            <ThemedText style={[styles.summaryAmount, { color: ThemeColors.muttonThali }]}>₹{summary.monthly}</ThemedText>
          </View>
        </View>
      </ThemedView>

      {/* Recent Expenses */}
      <ThemedView style={styles.recentCard}>
        <ThemedText type="subtitle" style={styles.cardTitle}>अलीकडील खर्च</ThemedText>
        
        {recent.length === 0 ? (
          <ThemedText style={[styles.noDataText, { color: colors.text }]}>
            अजून कोणतेही खर्च नाहीत
          </ThemedText>
        ) : (
          <View style={styles.expensesList}>
            {recent.map(expense => {
              const expDate = new Date(expense.date);
              const formattedDate = expDate.toLocaleDateString('mr-IN', { 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
              });
              const formattedTime = expDate.toLocaleTimeString('mr-IN', { 
                hour: '2-digit', 
                minute: '2-digit' 
              });
              
              return (
                <View key={expense.id} style={[styles.expenseItem, { backgroundColor: colors.surface }]}>
                  <View style={styles.expenseHeader}>
                    <ThemedText style={[styles.expenseTitle, { color: colors.text }]}>
                      {expense.title}
                    </ThemedText>
                    <ThemedText style={[styles.expenseAmount, { color: ThemeColors.muttonThali }]}>
                      ₹{expense.amount}
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.expenseVendor, { color: colors.text }]}>
                    विक्रेता: {expense.vendor}
                  </ThemedText>
                  <ThemedText style={[styles.expenseDate, { color: colors.text + '80' }]}>
                    {formattedDate} • {formattedTime}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#000',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  recentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#000',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#000',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#000',
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: 16,
    flex: 1,
  },
  dropdownIcon: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    maxHeight: 200,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#000',
  },
  addVendorButton: {
    marginTop: 12,
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  addVendorText: {
    fontSize: 14,
    fontWeight: '600',
  },
  newVendorContainer: {
    marginTop: 8,
  },
  vendorButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  vendorActionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  vendorActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 20,
  },
  submitButton: {
    flex: 2,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  resetButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  messageContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  message: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    minHeight: 120,
    justifyContent: 'center',
  },
  summaryIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
    color: '#000',
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  noDataText: {
    textAlign: 'center',
    fontStyle: 'italic',
    fontSize: 16,
    padding: 20,
  },
  expensesList: {
    gap: 12,
  },
  expenseItem: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  expenseTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
    color: '#000',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  expenseVendor: {
    fontSize: 14,
    marginBottom: 4,
    color: '#000',
  },
  expenseDate: {
    fontSize: 12,
    fontStyle: 'italic',
  },
}); 