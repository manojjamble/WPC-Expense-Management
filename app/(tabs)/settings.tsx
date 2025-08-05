import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/Colors';
import { useAppContext } from '@/contexts/AppContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ExpenseCategory, Project } from '@/types/index';

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const { projects, expenses, resetData, exportData, importData, isLoading, getProjectAnalytics } = useAppContext();
  const [showProjectSelector, setShowProjectSelector] = useState(false);

  const generateProjectPDF = async (project: Project) => {
    try {
      const projectExpenses = expenses.filter(e => e.projectId === project.id);
      const analytics = getProjectAnalytics(project.id);
      
      const expenseCategories: { key: ExpenseCategory; label: string }[] = [
        { key: 'materials', label: 'Materials' },
        { key: 'labor', label: 'Labor' },
        { key: 'equipment', label: 'Equipment' },
        { key: 'permits', label: 'Permits' },
        { key: 'commission', label: 'Commission' },
        { key: 'gst', label: 'GST' },
        { key: 'transportation', label: 'Transportation' },
        { key: 'travel', label: 'Travel' },
        { key: 'miscellaneous', label: 'Miscellaneous' },
      ];

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Project Report - ${project.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
            .header { background-color: #0a7ea4; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0 0 0; opacity: 0.9; }
            .section { margin-bottom: 30px; }
            .section h2 { color: #0a7ea4; border-bottom: 2px solid #0a7ea4; padding-bottom: 10px; }
            .analytics-grid { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .analytics-card { flex: 1; margin: 0 10px; padding: 15px; background-color: #f5f5f5; border-radius: 8px; text-align: center; }
            .analytics-card:first-child { margin-left: 0; }
            .analytics-card:last-child { margin-right: 0; }
            .analytics-label { font-size: 12px; color: #666; margin-bottom: 5px; }
            .analytics-value { font-size: 18px; font-weight: bold; color: #333; }
            .expense-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .expense-table th, .expense-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .expense-table th { background-color: #0a7ea4; color: white; }
            .expense-table tr:nth-child(even) { background-color: #f9f9f9; }
            .category-breakdown { margin-top: 20px; }
            .category-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .progress-bar { width: 100%; height: 20px; background-color: #e0e0e0; border-radius: 10px; margin: 10px 0; }
            .progress-fill { height: 100%; background-color: #0a7ea4; border-radius: 10px; }
            .summary { background-color: #f0f8ff; padding: 15px; border-radius: 8px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Project Report - ${project.name}</h1>
            <p>Client: ${project.clientName}</p>
            <p>Generated on: ${new Date().toLocaleDateString()}</p>
          </div>

          <div class="section">
            <h2>Project Overview</h2>
            <div class="analytics-grid">
              <div class="analytics-card">
                <div class="analytics-label">Budget</div>
                <div class="analytics-value">₹${project.cost.toLocaleString()}</div>
              </div>
              <div class="analytics-card">
                <div class="analytics-label">Spent</div>
                <div class="analytics-value" style="color: #ff9800;">₹${analytics.totalExpenses.toLocaleString()}</div>
              </div>
              <div class="analytics-card">
                <div class="analytics-label">Remaining</div>
                <div class="analytics-value" style="color: ${analytics.remainingBalance >= 0 ? '#4CAF50' : '#f44336'};">₹${analytics.remainingBalance.toLocaleString()}</div>
              </div>
              <div class="analytics-card">
                <div class="analytics-label">Progress</div>
                <div class="analytics-value">${((analytics.totalExpenses / project.cost) * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>Category Breakdown</h2>
            <div class="category-breakdown">
              ${expenseCategories.map(category => {
                const amount = analytics.categoryBreakdown[category.key];
                const percentage = analytics.totalExpenses > 0 ? (amount / analytics.totalExpenses) * 100 : 0;
                return `
                  <div class="category-item">
                    <span>${category.label}</span>
                    <span>₹${amount.toLocaleString()} (${percentage.toFixed(1)}%)</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="section">
            <h2>Expense Details (${projectExpenses.length} expenses)</h2>
            ${projectExpenses.length > 0 ? `
              <table class="expense-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Vendor</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  ${projectExpenses.map(expense => `
                    <tr>
                      <td>${new Date(expense.date).toLocaleDateString()}</td>
                      <td>${expense.title}</td>
                      <td>${expense.vendor}</td>
                      <td>${expense.category}</td>
                      <td>₹${expense.amount.toLocaleString()}</td>
                      <td>${expense.notes || '-'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<p>No expenses recorded for this project.</p>'}
          </div>

          <div class="summary">
            <h3>Summary</h3>
            <p><strong>Project:</strong> ${project.name}</p>
            <p><strong>Client:</strong> ${project.clientName}</p>
            <p><strong>Total Budget:</strong> ₹${project.cost.toLocaleString()}</p>
            <p><strong>Total Expenses:</strong> ₹${analytics.totalExpenses.toLocaleString()}</p>
            <p><strong>Remaining Balance:</strong> ₹${analytics.remainingBalance.toLocaleString()}</p>
            <p><strong>Budget Utilization:</strong> ${((analytics.totalExpenses / project.cost) * 100).toFixed(1)}%</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false
      });

      const fileName = `Project_Report_${project.name.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      const newUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.moveAsync({
        from: uri,
        to: newUri
      });

      await Sharing.shareAsync(newUri, {
        mimeType: 'application/pdf',
        dialogTitle: `Project Report - ${project.name}`,
        UTI: 'com.adobe.pdf'
      });

    } catch (error) {
      console.error('Error generating PDF:', error);
      Alert.alert('Error', 'Failed to generate PDF report');
    }
  };

  const handleExportData = () => {
    if (projects.length === 0) {
      Alert.alert('No Projects', 'There are no projects to export.');
      return;
    }
    setShowProjectSelector(true);
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All Data',
      'Are you sure you want to reset all data? This action cannot be undone and will delete all projects and expenses.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive', 
          onPress: async () => {
            await resetData();
            Alert.alert('Success', 'All data has been reset successfully!');
          }
        },
      ]
    );
  };

  const handleImportData = () => {
    Alert.alert(
      'Import Data',
      'To import data, please share the exported data file with this app. The import feature will be available in a future update.',
      [{ text: 'OK' }]
    );
  };

  const getTotalProjects = () => projects.length;
  const getTotalExpenses = () => expenses.length;
  const getTotalExpenseAmount = () => expenses.reduce((sum, expense) => sum + expense.amount, 0);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: Colors[colorScheme ?? 'light'].text }]}>
            Loading settings...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
          <Text style={styles.headerTitle}>Settings</Text>
          <Text style={styles.headerSubtitle}>Manage your app data</Text>
        </View>

        {/* Data Overview */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
            Data Overview
          </Text>
          
          <View style={styles.overviewGrid}>
            <View style={[styles.overviewCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
              <Ionicons name="business" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <Text style={[styles.overviewValue, { color: Colors[colorScheme ?? 'light'].text }]}>
                {getTotalProjects()}
              </Text>
              <Text style={[styles.overviewLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
                Projects
              </Text>
            </View>

            <View style={[styles.overviewCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
              <Ionicons name="receipt" size={24} color="#ff9800" />
              <Text style={[styles.overviewValue, { color: Colors[colorScheme ?? 'light'].text }]}>
                {getTotalExpenses()}
              </Text>
              <Text style={[styles.overviewLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
                Expenses
              </Text>
            </View>

            <View style={[styles.overviewCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
              <Ionicons name="wallet" size={24} color="#f44336" />
              <Text style={[styles.overviewValue, { color: Colors[colorScheme ?? 'light'].text }]}>
                ₹{getTotalExpenseAmount().toLocaleString()}
              </Text>
              <Text style={[styles.overviewLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
                Total Spent
              </Text>
            </View>
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
            Data Management
          </Text>
          
          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
            onPress={handleExportData}
          >
            <View style={styles.settingContent}>
              <Ionicons name="download-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Export Project Report
                </Text>
                <Text style={[styles.settingDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Generate PDF report for a project
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors[colorScheme ?? 'light'].icon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
            onPress={handleImportData}
          >
            <View style={styles.settingContent}>
              <Ionicons name="cloud-upload-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Import Data
                </Text>
                <Text style={[styles.settingDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Import data from backup file
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors[colorScheme ?? 'light'].icon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
            onPress={handleResetData}
          >
            <View style={styles.settingContent}>
              <Ionicons name="trash-outline" size={24} color="#ff4444" />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Reset All Data
                </Text>
                <Text style={[styles.settingDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Clear all projects and expenses
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors[colorScheme ?? 'light'].icon} />
          </TouchableOpacity>
        </View>

        {/* App Information */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
            App Information
          </Text>
          
          <View style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <View style={styles.settingContent}>
              <Ionicons name="information-circle-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Version
                </Text>
                <Text style={[styles.settingValue, { color: Colors[colorScheme ?? 'light'].tint }]}>
                  1.0.0
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <View style={styles.settingContent}>
              <Ionicons name="code-slash-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Built with
                </Text>
                <Text style={[styles.settingValue, { color: Colors[colorScheme ?? 'light'].tint }]}>
                  Expo & React Native
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <View style={styles.settingContent}>
              <Ionicons name="cloud-offline-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Offline Mode
                </Text>
                <Text style={[styles.settingValue, { color: '#4CAF50' }]}>
                  Enabled
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Usage Guide */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
            How to Use
          </Text>
          
          <View style={[styles.guideCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <View style={styles.guideStep}>
              <View style={[styles.stepNumber, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={[styles.stepTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Add Projects
                </Text>
                <Text style={[styles.stepDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Create projects with client names and budgets
                </Text>
              </View>
            </View>

            <View style={styles.guideStep}>
              <View style={[styles.stepNumber, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={[styles.stepTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Track Expenses
                </Text>
                <Text style={[styles.stepDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Add expenses linked to specific projects
                </Text>
              </View>
            </View>

            <View style={styles.guideStep}>
              <View style={[styles.stepNumber, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={[styles.stepTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
                  View Analytics
                </Text>
                <Text style={[styles.stepDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Monitor project performance and spending patterns
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
            Support
          </Text>
          
          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
            onPress={() => Alert.alert('Support', 'For support, please contact the development team.')}
          >
            <View style={styles.settingContent}>
              <Ionicons name="help-circle-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: Colors[colorScheme ?? 'light'].text }]}>
                  Get Help
                </Text>
                <Text style={[styles.settingDescription, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  Contact support team
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors[colorScheme ?? 'light'].icon} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Project Selector Modal */}
      {showProjectSelector && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              Select Project to Export
            </Text>
            <ScrollView style={styles.projectList}>
              {projects.map(project => (
                <TouchableOpacity
                  key={project.id}
                  style={[styles.projectItem, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
                  onPress={() => {
                    setShowProjectSelector(false);
                    generateProjectPDF(project);
                  }}
                >
                  <View style={styles.projectInfo}>
                    <Text style={[styles.projectName, { color: Colors[colorScheme ?? 'light'].text }]}>
                      {project.name}
                    </Text>
                    <Text style={[styles.projectClient, { color: Colors[colorScheme ?? 'light'].icon }]}>
                      Client: {project.clientName}
                    </Text>
                    <Text style={[styles.projectBudget, { color: Colors[colorScheme ?? 'light'].tint }]}>
                      Budget: ₹{project.cost.toLocaleString()}
                    </Text>
                  </View>
                  <Ionicons name="document-text-outline" size={24} color={Colors[colorScheme ?? 'light'].tint} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: Colors[colorScheme ?? 'light'].icon }]}
              onPress={() => setShowProjectSelector(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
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
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 30,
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
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  overviewGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  overviewCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  overviewValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  overviewLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: 15,
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 14,
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  guideCard: {
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  guideStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  stepNumberText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    lineHeight: 20,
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
  modal: {
    width: '90%',
    maxHeight: '80%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  projectList: {
    maxHeight: 400,
  },
  projectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2.22,
  },
  projectInfo: {
    flex: 1,
  },
  projectName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  projectClient: {
    fontSize: 14,
    marginBottom: 2,
  },
  projectBudget: {
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    marginTop: 15,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
}); 