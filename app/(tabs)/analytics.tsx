import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/Colors';
import { useAppContext } from '@/contexts/AppContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ExpenseCategory } from '@/types/index';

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

export default function AnalyticsScreen() {
  const colorScheme = useColorScheme();
  const { projects, expenses, getProjectAnalytics, getClientAnalytics, getOverallAnalytics, isLoading } = useAppContext();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const overallAnalytics = getOverallAnalytics();

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      {/* Key Metrics */}
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
          <Ionicons name="business" size={24} color={Colors[colorScheme ?? 'light'].tint} />
          <Text style={[styles.metricValue, { color: Colors[colorScheme ?? 'light'].text }]}>
            {overallAnalytics.totalProjects}
          </Text>
          <Text style={[styles.metricLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
            Total Projects
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
          <Ionicons name="trending-up" size={24} color="#4CAF50" />
          <Text style={[styles.metricValue, { color: '#4CAF50' }]}>
            ₹{overallAnalytics.totalEarnings.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
            Total Earnings
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
          <Ionicons name="trending-down" size={24} color="#f44336" />
          <Text style={[styles.metricValue, { color: '#f44336' }]}>
            ₹{overallAnalytics.totalExpenses.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
            Total Expenses
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
          <Ionicons name="wallet" size={24} color={overallAnalytics.totalProfit >= 0 ? '#4CAF50' : '#f44336'} />
          <Text style={[styles.metricValue, { color: overallAnalytics.totalProfit >= 0 ? '#4CAF50' : '#f44336' }]}>
            ₹{overallAnalytics.totalProfit.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>
            Net Profit
          </Text>
        </View>
      </View>

      {/* Category Breakdown */}
      <View style={[styles.section, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
          Expense Breakdown by Category
        </Text>
        {EXPENSE_CATEGORIES.map(category => {
          const amount = overallAnalytics.categoryBreakdown[category.key];
          const percentage = overallAnalytics.totalExpenses > 0 ? (amount / overallAnalytics.totalExpenses) * 100 : 0;
          
          return (
            <View key={category.key} style={styles.categoryRow}>
              <View style={styles.categoryInfo}>
                <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
                  <Ionicons name={category.icon as any} size={16} color={category.color} />
                </View>
                <Text style={[styles.categoryName, { color: Colors[colorScheme ?? 'light'].text }]}>
                  {category.label}
                </Text>
              </View>
              <View style={styles.categoryAmount}>
                <Text style={[styles.categoryAmountText, { color: Colors[colorScheme ?? 'light'].text }]}>
                  ₹{amount.toLocaleString()}
                </Text>
                <Text style={[styles.categoryPercentage, { color: Colors[colorScheme ?? 'light'].icon }]}>
                  {percentage.toFixed(1)}%
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Top Clients */}
      <View style={[styles.section, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <Text style={[styles.sectionTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
          Top Clients
        </Text>
        {overallAnalytics.topClients.map((client, index) => (
          <View key={client.clientName} style={styles.clientRow}>
            <View style={styles.clientRank}>
              <Text style={[styles.rankText, { color: Colors[colorScheme ?? 'light'].icon }]}>
                #{index + 1}
              </Text>
            </View>
            <View style={styles.clientInfo}>
              <Text style={[styles.clientName, { color: Colors[colorScheme ?? 'light'].text }]}>
                {client.clientName}
              </Text>
              <Text style={[styles.clientProjects, { color: Colors[colorScheme ?? 'light'].icon }]}>
                {client.projectCount} project{client.projectCount !== 1 ? 's' : ''}
              </Text>
            </View>
            <View style={styles.clientAmount}>
              <Text style={[styles.clientAmountText, { color: Colors[colorScheme ?? 'light'].tint }]}>
                ₹{client.totalProjectCost.toLocaleString()}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: Colors[colorScheme ?? 'light'].text }]}>
            Loading analytics...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
        <Text style={styles.headerTitle}>Analytics</Text>
        <Text style={styles.headerSubtitle}>
          Track your project performance
        </Text>
      </View>

      {/* Tab Content */}
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderOverviewTab()}
      </ScrollView>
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
    padding: 10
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
  scrollView: {
    flex: 1,
  },
  tabContent: {
    padding: 20,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryAmount: {
    alignItems: 'flex-end',
  },
  categoryAmountText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  categoryPercentage: {
    fontSize: 12,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  clientRank: {
    width: 30,
    alignItems: 'center',
  },
  rankText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  clientInfo: {
    flex: 1,
    marginLeft: 12,
  },
  clientName: {
    fontSize: 14,
    fontWeight: '500',
  },
  clientProjects: {
    fontSize: 12,
  },
  clientAmount: {
    alignItems: 'flex-end',
  },
  clientAmountText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
}); 