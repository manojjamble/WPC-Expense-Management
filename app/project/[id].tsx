import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Colors } from '@/constants/Colors';
import { useAppContext } from '@/contexts/AppContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Expense, ExpenseCategory } from '@/types/index';

const EXPENSE_CATEGORIES: { key: ExpenseCategory; label: string; icon: string; color: string }[] = [
  { key: 'materials', label: 'Materials', icon: 'construct', color: '#2196F3' },
  { key: 'labor', label: 'Labor', icon: 'people', color: '#FF9800' },
  { key: 'equipment', label: 'Equipment', icon: 'build', color: '#9C27B0' },
  { key: 'permits', label: 'Permits', icon: 'document-text', color: '#4CAF50' },
  { key: 'commission', label: 'Commission', icon: 'flash', color: '#FF5722' },
  { key: 'gst', label: 'GST', icon: 'shield-checkmark', color: '#607D8B' },
  { key: 'transportation', label: 'Transportation', icon: 'car', color: '#795548' },
  { key: 'travel', label: 'Travel', icon: 'airplane', color: '#3F51B5' },
  { key: 'miscellaneous', label: 'Miscellaneous', icon: 'ellipsis-horizontal', color: '#9E9E9E' },
];

export default function ProjectDetailsScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { projects, expenses, addExpense, updateExpense, deleteExpense, getProjectAnalytics, isLoading } = useAppContext();
  const project = projects.find(p => p.id === id);
  const projectExpenses = expenses.filter(e => e.projectId === id);
  const analytics = getProjectAnalytics(id as string);

  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'add' | 'edit'>('add');
  const [newExpense, setNewExpense] = useState({
    title: '',
    vendor: '',
    category: 'materials' as ExpenseCategory,
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [editExpense, setEditExpense] = useState({
    title: '',
    vendor: '',
    category: 'materials' as ExpenseCategory,
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  if (!project) {
    return (
      <View style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}> 
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: Colors[colorScheme ?? 'light'].text }]}>Project not found.</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color={Colors[colorScheme ?? 'light'].tint} />
            <Text style={{ color: Colors[colorScheme ?? 'light'].tint, marginLeft: 6 }}>Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleAddExpense = () => {
    if (!newExpense.title.trim() || !newExpense.vendor.trim() || !newExpense.amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    const amount = parseFloat(newExpense.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    addExpense({
      projectId: project.id,
      title: newExpense.title.trim(),
      vendor: newExpense.vendor.trim(),
      category: newExpense.category,
      amount,
      date: newExpense.date,
      notes: newExpense.notes.trim(),
    });
    setNewExpense({
      title: '',
      vendor: '',
      category: 'materials',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setShowAddForm(false);
  };

  const handleDeleteExpense = (expense: Expense) => {
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${expense.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(expense.id) },
      ]
    );
  };

  const getCategoryInfo = (category: ExpenseCategory) => {
    return EXPENSE_CATEGORIES.find(cat => cat.key === category) || EXPENSE_CATEGORIES[0];
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(Platform.OS === 'ios');
    
    const dateString = currentDate.toISOString().split('T')[0];
    if (datePickerMode === 'add') {
      setNewExpense({ ...newExpense, date: dateString });
    } else {
      setEditExpense({ ...editExpense, date: dateString });
    }
  };

  const openDatePicker = (mode: 'add' | 'edit') => {
    setDatePickerMode(mode);
    setShowDatePicker(true);
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setEditExpense({
      title: expense.title,
      vendor: expense.vendor,
      category: expense.category,
      amount: expense.amount.toString(),
      date: expense.date,
      notes: expense.notes || '',
    });
    setShowEditForm(true);
  };

  const handleUpdateExpense = () => {
    if (!editingExpense || !editExpense.title.trim() || !editExpense.vendor.trim() || !editExpense.amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const amount = parseFloat(editExpense.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    updateExpense(editingExpense.id, {
      title: editExpense.title.trim(),
      vendor: editExpense.vendor.trim(),
      category: editExpense.category,
      amount,
      date: editExpense.date,
      notes: editExpense.notes.trim(),
    });

    setEditingExpense(null);
    setEditExpense({
      title: '',
      vendor: '',
      category: 'materials',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setShowEditForm(false);
  };

  const progressPercentage = project.cost > 0 ? (analytics.totalExpenses / project.cost) * 100 : 0;

  return (
    <View style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}> 
      {/* Header */}
      <View style={[styles.header, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{project.name}</Text>
          <Text style={styles.headerSubtitle}>{project.clientName}</Text>
        </View>
      </View>
      
      <ScrollView style={styles.scrollView}>
        {/* Project Analytics */}
        <View style={styles.analyticsCard}>
          <View style={styles.analyticsRow}>
            <View style={styles.analyticsItem}>
              <Text style={styles.analyticsLabel}>Budget</Text>
              <Text style={styles.analyticsValue}>₹{project.cost.toLocaleString()}</Text>
            </View>
            <View style={styles.analyticsItem}>
              <Text style={styles.analyticsLabel}>Spent</Text>
              <Text style={[styles.analyticsValue, { color: '#ff9800' }]}>₹{analytics.totalExpenses.toLocaleString()}</Text>
            </View>
            <View style={styles.analyticsItem}>
              <Text style={styles.analyticsLabel}>Remaining</Text>
              <Text style={[styles.analyticsValue, { color: analytics.remainingBalance >= 0 ? '#4CAF50' : '#f44336' }]}>₹{analytics.remainingBalance.toLocaleString()}</Text>
            </View>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(progressPercentage, 100)}%`, backgroundColor: progressPercentage > 100 ? '#f44336' : Colors[colorScheme ?? 'light'].tint }]} />
          </View>
          <Text style={styles.progressText}>{progressPercentage.toFixed(1)}% used</Text>
        </View>

        {/* Category Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Category Breakdown</Text>
          {EXPENSE_CATEGORIES.map(category => {
            const amount = analytics.categoryBreakdown[category.key];
            const percentage = analytics.totalExpenses > 0 ? (amount / analytics.totalExpenses) * 100 : 0;
            return (
              <View key={category.key} style={styles.categoryRow}>
                <View style={styles.categoryInfo}>
                  <Ionicons name={category.icon as any} size={16} color={category.color} />
                  <Text style={[styles.categoryLabel, { color: Colors[colorScheme ?? 'light'].text }]}>{category.label}</Text>
                </View>
                <View style={styles.categoryAmount}>
                  <Text style={[styles.categoryAmountText, { color: Colors[colorScheme ?? 'light'].text }]}>₹{amount.toLocaleString()}</Text>
                  <Text style={[styles.categoryPercentage, { color: Colors[colorScheme ?? 'light'].icon }]}>{percentage.toFixed(1)}%</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Expenses List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Expenses ({projectExpenses.length})</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowAddForm(true)}>
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.addButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </View>
          {projectExpenses.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color={Colors[colorScheme ?? 'light'].icon} />
              <Text style={[styles.emptyText, { color: Colors[colorScheme ?? 'light'].icon }]}>No expenses yet</Text>
            </View>
          ) : (
            <View style={styles.expensesList}>
              {projectExpenses
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map(expense => {
                const categoryInfo = getCategoryInfo(expense.category);
                return (
                  <View key={expense.id} style={[styles.expenseCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}> 
                    <View style={styles.expenseHeader}>
                      <Text style={[styles.expenseTitle, { color: Colors[colorScheme ?? 'light'].text }]}>{expense.title}</Text>
                      <View style={styles.actionButtons}>
                        <TouchableOpacity onPress={() => handleEditExpense(expense)} style={styles.editButton}>
                          <Ionicons name="pencil-outline" size={18} color="#4CAF50" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteExpense(expense)} style={styles.deleteButton}>
                          <Ionicons name="trash-outline" size={18} color="#ff4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles.expenseDetails}>
                      <Text style={[styles.expenseVendor, { color: Colors[colorScheme ?? 'light'].icon }]}>Vendor: {expense.vendor}</Text>
                      <View style={styles.expenseMetaRow}>
                        <View style={styles.expenseCategoryBadge}>
                          <Ionicons name={categoryInfo.icon as any} size={14} color={categoryInfo.color} />
                          <Text style={[styles.expenseCategoryText, { color: categoryInfo.color }]}>{categoryInfo.label}</Text>
                        </View>
                        <Text style={[styles.expenseAmount, { color: Colors[colorScheme ?? 'light'].tint }]}>₹{expense.amount.toLocaleString()}</Text>
                        <Text style={[styles.expenseDate, { color: Colors[colorScheme ?? 'light'].icon }]}>{new Date(expense.date).toLocaleDateString()}</Text>
                      </View>
                      {expense.notes ? (
                        <Text style={[styles.expenseNotes, { color: Colors[colorScheme ?? 'light'].icon }]}>{expense.notes}</Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Expense Modal */}
      {showAddForm && (
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalScrollView}>
            <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}> 
              <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>Add New Expense</Text>
              <TextInput
                style={[styles.input, { borderColor: Colors[colorScheme ?? 'light'].icon, color: Colors[colorScheme ?? 'light'].text, backgroundColor: Colors[colorScheme ?? 'light'].background }]}
                placeholder="Expense title *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.title}
                onChangeText={text => setNewExpense({ ...newExpense, title: text })}
              />
              <TextInput
                style={[styles.input, { borderColor: Colors[colorScheme ?? 'light'].icon, color: Colors[colorScheme ?? 'light'].text, backgroundColor: Colors[colorScheme ?? 'light'].background }]}
                placeholder="Vendor *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.vendor}
                onChangeText={text => setNewExpense({ ...newExpense, vendor: text })}
              />
              <TextInput
                style={[styles.input, { borderColor: Colors[colorScheme ?? 'light'].icon, color: Colors[colorScheme ?? 'light'].text, backgroundColor: Colors[colorScheme ?? 'light'].background }]}
                placeholder="Amount *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.amount}
                onChangeText={text => setNewExpense({ ...newExpense, amount: text })}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={[styles.input, styles.dateButton, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                onPress={() => openDatePicker('add')}
              >
                <Text style={[styles.dateButtonText, { color: Colors[colorScheme ?? 'light'].text }]}>
                  {newExpense.date || 'Select Date'}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={Colors[colorScheme ?? 'light'].icon} />
              </TouchableOpacity>
              <TextInput
                style={[styles.input, styles.textArea, { borderColor: Colors[colorScheme ?? 'light'].icon, color: Colors[colorScheme ?? 'light'].text, backgroundColor: Colors[colorScheme ?? 'light'].background }]}
                placeholder="Notes (optional)"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.notes}
                onChangeText={text => setNewExpense({ ...newExpense, notes: text })}
                multiline
                numberOfLines={3}
              />
              {/* Category Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: Colors[colorScheme ?? 'light'].text }]}>Category</Text>
                <View style={styles.categoryGrid}>
                  {EXPENSE_CATEGORIES.map(category => (
                    <TouchableOpacity
                      key={category.key}
                      style={[
                        styles.categoryOption,
                        { backgroundColor: newExpense.category === category.key ? category.color + '20' : 'transparent', borderColor: category.color }
                      ]}
                      onPress={() => setNewExpense({ ...newExpense, category: category.key })}
                    >
                      <Ionicons name={category.icon as any} size={16} color={category.color} />
                      <Text style={[styles.categoryOptionText, { color: category.color }]}>{category.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setShowAddForm(false)}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.addModalButton]} onPress={handleAddExpense}>
                  <Text style={styles.addModalButtonText}>Add Expense</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      )}

      {/* Edit Expense Modal */}
      {showEditForm && editingExpense && (
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalScrollView}>
            <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
              <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
                Edit Expense
              </Text>
              
              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Expense title *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={editExpense.title}
                onChangeText={(text) => setEditExpense({ ...editExpense, title: text })}
              />
              
              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Vendor *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={editExpense.vendor}
                onChangeText={(text) => setEditExpense({ ...editExpense, vendor: text })}
              />
              
              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Amount *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={editExpense.amount}
                onChangeText={(text) => setEditExpense({ ...editExpense, amount: text })}
                keyboardType="numeric"
              />

              <TouchableOpacity
                style={[styles.input, styles.dateButton, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                onPress={() => openDatePicker('edit')}
              >
                <Text style={[styles.dateButtonText, { color: Colors[colorScheme ?? 'light'].text }]}>
                  {editExpense.date || 'Select Date'}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={Colors[colorScheme ?? 'light'].icon} />
              </TouchableOpacity>

              <TextInput
                style={[styles.input, styles.textArea, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Notes (optional)"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={editExpense.notes}
                onChangeText={(text) => setEditExpense({ ...editExpense, notes: text })}
                multiline
                numberOfLines={3}
              />

              {/* Category Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Category
                </Text>
                <View style={styles.categoryGrid}>
                  {EXPENSE_CATEGORIES.map(category => (
                    <TouchableOpacity
                      key={category.key}
                      style={[
                        styles.categoryOption,
                        { 
                          backgroundColor: editExpense.category === category.key 
                            ? category.color + '20' 
                            : 'transparent',
                          borderColor: category.color
                        }
                      ]}
                      onPress={() => setEditExpense({ ...editExpense, category: category.key })}
                    >
                      <Ionicons name={category.icon as any} size={16} color={category.color} />
                      <Text style={[
                        styles.categoryOptionText,
                        { color: category.color }
                      ]}>
                        {category.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]} 
                  onPress={() => setShowEditForm(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.addModalButton]} 
                  onPress={handleUpdateExpense}
                >
                  <Text style={styles.addModalButtonText}>Update Expense</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      )}

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={new Date(datePickerMode === 'add' ? newExpense.date : editExpense.date)}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, fontWeight: '500' },
  backButton: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  scrollView: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingTop: 10,
  },
  headerBackButton: {
    marginRight: 15,
    padding: 5,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  headerSubtitle: {
    color: 'white',
    fontSize: 16,
    opacity: 0.9,
  },
  analyticsCard: { borderRadius: 12, padding: 16, margin: 20, marginBottom: 0, backgroundColor: '#f5f5f5', elevation: 2 },
  analyticsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  analyticsItem: { alignItems: 'center', flex: 1 },
  analyticsLabel: { fontSize: 12, marginBottom: 4 },
  analyticsValue: { fontSize: 14, fontWeight: 'bold' },
  progressBar: { height: 6, backgroundColor: '#e0e0e0', borderRadius: 3, marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { fontSize: 12, textAlign: 'center' },
  section: { marginTop: 20, paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  addButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0a7ea4', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  addButtonText: { color: 'white', fontWeight: 'bold', marginLeft: 6 },
  emptyContainer: { alignItems: 'center', marginTop: 20 },
  emptyText: { fontSize: 14, fontStyle: 'italic', marginTop: 8 },
  expensesList: { gap: 12 },
  expenseCard: { borderRadius: 10, padding: 12, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2.22 },
  expenseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  expenseTitle: { fontSize: 15, fontWeight: 'bold', flex: 1 },
  actionButtons: { flexDirection: 'row', gap: 8 },
  editButton: { padding: 6 },
  deleteButton: { padding: 6 },
  expenseDetails: { gap: 4 },
  expenseVendor: { fontSize: 12 },
  expenseMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  expenseCategoryBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0e0e0', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginRight: 8 },
  expenseCategoryText: { fontSize: 12, fontWeight: '500', marginLeft: 4 },
  expenseAmount: { fontSize: 14, fontWeight: 'bold', marginRight: 8 },
  expenseDate: { fontSize: 12 },
  expenseNotes: { fontSize: 12, fontStyle: 'italic', marginTop: 2 },
  categoryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  categoryInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  categoryLabel: { fontSize: 13, fontWeight: '500', marginLeft: 8 },
  categoryAmount: { alignItems: 'flex-end' },
  categoryAmountText: { fontSize: 13, fontWeight: 'bold' },
  categoryPercentage: { fontSize: 12 },
  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalScrollView: { flex: 1, width: '100%' },
  modal: { width: '85%', padding: 20, borderRadius: 12, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84, alignSelf: 'center', marginVertical: 50 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 15, fontSize: 16 },
  dateButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateButtonText: { fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  inputGroup: { marginBottom: 15 },
  inputLabel: { fontSize: 14, fontWeight: '500', marginBottom: 8 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryOption: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, minWidth: '45%' },
  categoryOptionText: { fontSize: 12, fontWeight: '500', marginLeft: 6 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  modalButton: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', marginHorizontal: 5 },
  cancelButton: { backgroundColor: '#f5f5f5' },
  cancelButtonText: { color: '#666', fontWeight: '500' },
  addModalButton: { backgroundColor: '#0a7ea4' },
  addModalButtonText: { color: 'white', fontWeight: '500' },
}); 