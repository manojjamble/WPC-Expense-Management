import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Alert, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

export default function ExpensesScreen() {
  const colorScheme = useColorScheme();
  const { projects, expenses, addExpense, updateExpense, deleteExpense, isLoading } = useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>('');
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

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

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

  const handleAddExpense = () => {
    if (!selectedProject || !newExpense.title.trim() || !newExpense.vendor.trim() || !newExpense.amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const amount = parseFloat(newExpense.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    addExpense({
      projectId: selectedProject,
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
    setSelectedProject('');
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

  const getProjectName = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    return project?.name || 'Unknown Project';
  };

  const getCategoryInfo = (category: ExpenseCategory) => {
    return EXPENSE_CATEGORIES.find(cat => cat.key === category) || EXPENSE_CATEGORIES[0];
  };

  const renderExpenseCard = (expense: Expense) => {
    const categoryInfo = getCategoryInfo(expense.category);
    const projectName = getProjectName(expense.projectId);

    return (
      <View key={expense.id} style={[styles.expenseCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <View style={styles.expenseHeader}>
          <View style={styles.expenseInfo}>
            <Text style={[styles.expenseTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              {expense.title}
            </Text>
            <Text style={[styles.projectName, { color: Colors[colorScheme ?? 'light'].icon }]}>
              {projectName}
            </Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={() => handleEditExpense(expense)}
              style={styles.editButton}
            >
              <Ionicons name="pencil-outline" size={20} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteExpense(expense)}
              style={styles.deleteButton}
            >
              <Ionicons name="trash-outline" size={20} color="#ff4444" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.expenseDetails}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Ionicons name="business-outline" size={16} color={Colors[colorScheme ?? 'light'].icon} />
              <Text style={[styles.detailText, { color: Colors[colorScheme ?? 'light'].text }]}>
                {expense.vendor}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="calendar-outline" size={16} color={Colors[colorScheme ?? 'light'].icon} />
              <Text style={[styles.detailText, { color: Colors[colorScheme ?? 'light'].text }]}>
                {new Date(expense.date).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={styles.categoryRow}>
            <View style={[styles.categoryBadge, { backgroundColor: categoryInfo.color + '20' }]}>
              <Ionicons name={categoryInfo.icon as any} size={16} color={categoryInfo.color} />
              <Text style={[styles.categoryText, { color: categoryInfo.color }]}>
                {categoryInfo.label}
              </Text>
            </View>
            <Text style={[styles.amountText, { color: Colors[colorScheme ?? 'light'].tint }]}>
              ₹{expense.amount.toLocaleString()}
            </Text>
          </View>

          {expense.notes && (
            <Text style={[styles.notesText, { color: Colors[colorScheme ?? 'light'].icon }]}>
              {expense.notes}
            </Text>
          )}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: Colors[colorScheme ?? 'light'].text }]}>
            Loading expenses...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Expenses</Text>
          <Text style={styles.headerSubtitle}>
            {expenses.length} expense{expenses.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => setShowAddForm(true)}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Expenses List */}
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {expenses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color={Colors[colorScheme ?? 'light'].icon} />
            <Text style={[styles.emptyTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              No Expenses Yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: Colors[colorScheme ?? 'light'].icon }]}>
              Tap the + button to add your first expense
            </Text>
          </View>
        ) : (
          <View style={styles.expensesList}>
            {expenses
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map(renderExpenseCard)}
          </View>
        )}
      </ScrollView>

      {/* Add Expense Modal */}
      {showAddForm && (
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalScrollView}>
            <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
              <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
                Add New Expense
              </Text>
              
              {/* Project Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Project *
                </Text>
                <View style={[styles.pickerContainer, { borderColor: Colors[colorScheme ?? 'light'].icon }]}>
                  {projects.map(project => (
                    <TouchableOpacity
                      key={project.id}
                      style={[
                        styles.projectOption,
                        selectedProject === project.id && { backgroundColor: Colors[colorScheme ?? 'light'].tint + '20' }
                      ]}
                      onPress={() => setSelectedProject(project.id)}
                    >
                      <Text style={[
                        styles.projectOptionText,
                        { color: selectedProject === project.id ? Colors[colorScheme ?? 'light'].tint : Colors[colorScheme ?? 'light'].text }
                      ]}>
                        {project.name} - {project.clientName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Expense title *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.title}
                onChangeText={(text) => setNewExpense({ ...newExpense, title: text })}
              />
              
              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Vendor *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.vendor}
                onChangeText={(text) => setNewExpense({ ...newExpense, vendor: text })}
              />
              
              <TextInput
                style={[styles.input, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Amount *"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.amount}
                onChangeText={(text) => setNewExpense({ ...newExpense, amount: text })}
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
                style={[styles.input, styles.textArea, { 
                  borderColor: Colors[colorScheme ?? 'light'].icon,
                  color: Colors[colorScheme ?? 'light'].text,
                  backgroundColor: Colors[colorScheme ?? 'light'].background
                }]}
                placeholder="Notes (optional)"
                placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
                value={newExpense.notes}
                onChangeText={(text) => setNewExpense({ ...newExpense, notes: text })}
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
                          backgroundColor: newExpense.category === category.key 
                            ? category.color + '20' 
                            : 'transparent',
                          borderColor: category.color
                        }
                      ]}
                      onPress={() => setNewExpense({ ...newExpense, category: category.key })}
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
                  onPress={() => setShowAddForm(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.addModalButton]} 
                  onPress={handleAddExpense}
                >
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: 'white',
    fontSize: 14,
    opacity: 0.9,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  expensesList: {
    padding: 20,
  },
  expenseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  projectName: {
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  expenseDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    fontSize: 12,
    marginLeft: 4,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  amountText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  notesText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalScrollView: {
    flex: 1,
    width: '100%',
  },
  modal: {
    width: '85%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    alignSelf: 'center',
    marginVertical: 50,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
  projectOption: {
    padding: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  projectOptionText: {
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    minWidth: '45%',
  },
  categoryOptionText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '500',
  },
  addModalButton: {
    backgroundColor: '#0a7ea4',
  },
  addModalButtonText: {
    color: 'white',
    fontWeight: '500',
  },
}); 