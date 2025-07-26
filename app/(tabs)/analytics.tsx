// File: app/(tabs)/analytics.tsx
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors, ThemeColors } from '@/constants/Colors';
import { useAsyncStorage } from '@/hooks/useAsyncStorage';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Dimensions, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

interface Order {
  id: string;
  date: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  totalAmount: number;
  paymentMethod: 'Cash' | 'UPI';
}

interface Expense {
  id: string;
  date: string;
  title: string;
  vendor: string;
  amount: number;
}

interface AnalyticsSummary {
  daily: { sales: number; expenses: number; profit: number; orders: number };
  weekly: { sales: number; expenses: number; profit: number; orders: number };
  monthly: { sales: number; expenses: number; profit: number; orders: number };
  weeklyChart: Array<{ day: string; sales: number }>;
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  paymentSplit: { cash: number; upi: number };
}

const { width: screenWidth } = Dimensions.get('window');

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

function getWeekDays() {
  const days = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay());
  
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    return {
      day: days[i],
      date: date.toDateString(),
      fullDate: new Date(date),
    };
  });
}

export default function AnalyticsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { getItem } = useAsyncStorage();
  
  const [summary, setSummary] = useState<AnalyticsSummary>({
    daily: { sales: 0, expenses: 0, profit: 0, orders: 0 },
    weekly: { sales: 0, expenses: 0, profit: 0, orders: 0 },
    monthly: { sales: 0, expenses: 0, profit: 0, orders: 0 },
    weeklyChart: [],
    topProducts: [],
    paymentSplit: { cash: 0, upi: 0 },
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(async () => {
    try {
      const orders = (await getItem<Order[]>('orders')) || [];
      const expenses = (await getItem<Expense[]>('expenses')) || [];
      const now = new Date();

      // Initialize counters
      let dailySales = 0, dailyExpenses = 0, dailyOrders = 0;
      let weeklySales = 0, weeklyExpenses = 0, weeklyOrders = 0;
      let monthlySales = 0, monthlyExpenses = 0, totalMonthlyOrders = 0;
      
      // Calculate sales and orders
      orders.forEach(order => {
        const orderDate = new Date(order.date);
        if (isSameDay(orderDate, now)) {
          dailySales += order.totalAmount;
          dailyOrders++;
        }
        if (isSameWeek(orderDate, now)) {
          weeklySales += order.totalAmount;
          weeklyOrders++;
        }
        if (isSameMonth(orderDate, now)) {
          monthlySales += order.totalAmount;
          totalMonthlyOrders++;
        }
      });

      // Calculate expenses
      expenses.forEach(exp => {
        const expDate = new Date(exp.date);
        if (isSameDay(expDate, now)) dailyExpenses += exp.amount;
        if (isSameWeek(expDate, now)) weeklyExpenses += exp.amount;
        if (isSameMonth(expDate, now)) monthlyExpenses += exp.amount;
      });

      // Weekly chart data
      const weekDays = getWeekDays();
      const weeklyChart = weekDays.map(({ day, date }) => {
        const dayOrders = orders.filter(order => 
          new Date(order.date).toDateString() === date
        );
        const daySales = dayOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        return { day, sales: daySales };
      });

      // Top products (monthly)
      const productStats: { [key: string]: { quantity: number; revenue: number } } = {};
      orders.filter(order => isSameMonth(new Date(order.date), now))
        .forEach(order => {
          order.items.forEach(item => {
            if (!productStats[item.name]) {
              productStats[item.name] = { quantity: 0, revenue: 0 };
            }
            productStats[item.name].quantity += item.quantity;
            productStats[item.name].revenue += item.total;
          });
        });

      const topProducts = Object.entries(productStats)
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => b.revenue - a.revenue);

      // Payment split (monthly)
      const monthlyOrders = orders.filter(order => isSameMonth(new Date(order.date), now));
      const cashAmount = monthlyOrders
        .filter(order => order.paymentMethod === 'Cash')
        .reduce((sum, order) => sum + order.totalAmount, 0);
      const upiAmount = monthlyOrders
        .filter(order => order.paymentMethod === 'UPI')
        .reduce((sum, order) => sum + order.totalAmount, 0);

      setSummary({
        daily: {
          sales: dailySales,
          expenses: dailyExpenses,
          profit: dailySales - dailyExpenses,
          orders: dailyOrders,
        },
        weekly: {
          sales: weeklySales,
          expenses: weeklyExpenses,
          profit: weeklySales - weeklyExpenses,
          orders: weeklyOrders,
        },
        monthly: {
          sales: monthlySales,
          expenses: monthlyExpenses,
          profit: monthlySales - monthlyExpenses,
          orders: totalMonthlyOrders,
        },
        weeklyChart,
        topProducts,
        paymentSplit: { cash: cashAmount, upi: upiAmount },
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  }, [getItem]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  }, [loadAnalytics]);

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  const maxWeeklySales = Math.max(...summary.weeklyChart.map(d => d.sales), 1);

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: '#f2f2f2' }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedText type="title" style={[styles.screenTitle, { color: colors.primary }]}>
        विक्री विश्लेषण
      </ThemedText>

      {/* Summary Cards */}
      <View style={styles.summaryGrid}>
        {/* Daily Summary */}
        <ThemedView style={[styles.summaryCard, { backgroundColor: '#E3F2FD' }]}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.cardIcon}>📅</ThemedText>
            <ThemedText style={styles.cardTitle}>आजचे</ThemedText>
          </View>
          <View style={styles.cardContent}>
            <View style={styles.row}>
              <ThemedText style={styles.label}>विक्री:</ThemedText>
              <ThemedText style={[styles.amount, { color: colors.primary }]}>₹{summary.daily.sales}</ThemedText>
            </View>
            <View style={styles.row}>
              <ThemedText style={styles.label}>खर्च:</ThemedText>
              <ThemedText style={[styles.amount, { color: ThemeColors.muttonThali }]}>₹{summary.daily.expenses}</ThemedText>
            </View>
            <View style={[styles.row, styles.profitRow]}>
              <ThemedText style={styles.profitLabel}>नफा:</ThemedText>
              <ThemedText style={[styles.profitAmount, { color: summary.daily.profit >= 0 ? ThemeColors.vegThali : ThemeColors.muttonThali }]}>
                ₹{summary.daily.profit}
              </ThemedText>
            </View>
            <ThemedText style={styles.orderCount}>{summary.daily.orders} ऑर्डर</ThemedText>
          </View>
        </ThemedView>

        {/* Weekly Summary */}
        <ThemedView style={[styles.summaryCard, { backgroundColor: '#F3E5F5' }]}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.cardIcon}>📊</ThemedText>
            <ThemedText style={styles.cardTitle}>या आठवड्याचे</ThemedText>
          </View>
          <View style={styles.cardContent}>
            <View style={styles.row}>
              <ThemedText style={styles.label}>विक्री:</ThemedText>
              <ThemedText style={[styles.amount, { color: colors.primary }]}>₹{summary.weekly.sales}</ThemedText>
            </View>
            <View style={styles.row}>
              <ThemedText style={styles.label}>खर्च:</ThemedText>
              <ThemedText style={[styles.amount, { color: ThemeColors.muttonThali }]}>₹{summary.weekly.expenses}</ThemedText>
            </View>
            <View style={[styles.row, styles.profitRow]}>
              <ThemedText style={styles.profitLabel}>नफा:</ThemedText>
              <ThemedText style={[styles.profitAmount, { color: summary.weekly.profit >= 0 ? ThemeColors.vegThali : ThemeColors.muttonThali }]}>
                ₹{summary.weekly.profit}
              </ThemedText>
            </View>
            <ThemedText style={styles.orderCount}>{summary.weekly.orders} ऑर्डर</ThemedText>
          </View>
        </ThemedView>

        {/* Monthly Summary */}
        <ThemedView style={[styles.summaryCard, { backgroundColor: '#E8F5E8' }]}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.cardIcon}>📈</ThemedText>
            <ThemedText style={styles.cardTitle}>या महिन्याचे</ThemedText>
          </View>
          <View style={styles.cardContent}>
            <View style={styles.row}>
              <ThemedText style={styles.label}>विक्री:</ThemedText>
              <ThemedText style={[styles.amount, { color: colors.primary }]}>₹{summary.monthly.sales}</ThemedText>
            </View>
            <View style={styles.row}>
              <ThemedText style={styles.label}>खर्च:</ThemedText>
              <ThemedText style={[styles.amount, { color: ThemeColors.muttonThali }]}>₹{summary.monthly.expenses}</ThemedText>
            </View>
            <View style={[styles.row, styles.profitRow]}>
              <ThemedText style={styles.profitLabel}>नफा:</ThemedText>
              <ThemedText style={[styles.profitAmount, { color: summary.monthly.profit >= 0 ? ThemeColors.vegThali : ThemeColors.muttonThali }]}>
                ₹{summary.monthly.profit}
              </ThemedText>
            </View>
            <ThemedText style={styles.orderCount}>{summary.monthly.orders} ऑर्डर</ThemedText>
          </View>
        </ThemedView>
      </View>

      {/* Weekly Bar Chart */}
      <ThemedView style={styles.chartCard}>
        <ThemedText type="subtitle" style={styles.chartTitle}>आठवड्याभरची विक्री</ThemedText>
        <View style={styles.chartContainer}>
          {summary.weeklyChart.map((data, index) => (
            <View key={index} style={styles.barContainer}>
              <View 
                style={[
                  styles.bar, 
                  { 
                    height: maxWeeklySales > 0 ? (data.sales / maxWeeklySales) * 100 : 0,
                    backgroundColor: colors.primary,
                  }
                ]} 
              />
              <ThemedText style={styles.barLabel}>{data.day}</ThemedText>
              <ThemedText style={styles.barValue}>₹{data.sales}</ThemedText>
            </View>
          ))}
        </View>
      </ThemedView>

      {/* Top Products */}
      <ThemedView style={styles.sectionCard}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>टॉप उत्पादने (या महिन्यात)</ThemedText>
        {summary.topProducts.length === 0 ? (
          <ThemedText style={styles.noDataText}>अजून डेटा उपलब्ध नाही</ThemedText>
        ) : (
          <View style={styles.productsList}>
            {summary.topProducts.map((product, index) => (
              <View key={product.name} style={styles.productItem}>
                <View style={styles.productRank}>
                  <ThemedText style={styles.rankText}>#{index + 1}</ThemedText>
                </View>
                <View style={styles.productDetails}>
                  <ThemedText style={styles.productName}>{product.name}</ThemedText>
                  <ThemedText style={styles.productStats}>
                    {product.quantity} थाळी • ₹{product.revenue}
                  </ThemedText>
                </View>
              </View>
            ))}
          </View>
        )}
      </ThemedView>

      {/* Payment Split */}
      <ThemedView style={styles.sectionCard}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>पेमेंट विभाजन (या महिन्यात)</ThemedText>
        <View style={styles.paymentSplit}>
          <View style={styles.paymentItem}>
            <View style={[styles.paymentIcon, { backgroundColor: ThemeColors.cash }]}>
              <ThemedText style={styles.paymentIconText}>💵</ThemedText>
            </View>
            <View style={styles.paymentDetails}>
              <ThemedText style={styles.paymentLabel}>रोख पेमेंट</ThemedText>
              <ThemedText style={[styles.paymentAmount, { color: ThemeColors.cash }]}>₹{summary.paymentSplit.cash}</ThemedText>
              <ThemedText style={styles.paymentPercent}>
                {summary.paymentSplit.cash + summary.paymentSplit.upi > 0 
                  ? Math.round((summary.paymentSplit.cash / (summary.paymentSplit.cash + summary.paymentSplit.upi)) * 100)
                  : 0}%
              </ThemedText>
            </View>
          </View>
          
          <View style={styles.paymentItem}>
            <View style={[styles.paymentIcon, { backgroundColor: ThemeColors.upi }]}>
              <ThemedText style={styles.paymentIconText}>📱</ThemedText>
            </View>
            <View style={styles.paymentDetails}>
              <ThemedText style={styles.paymentLabel}>UPI पेमेंट</ThemedText>
              <ThemedText style={[styles.paymentAmount, { color: ThemeColors.upi }]}>₹{summary.paymentSplit.upi}</ThemedText>
              <ThemedText style={styles.paymentPercent}>
                {summary.paymentSplit.cash + summary.paymentSplit.upi > 0 
                  ? Math.round((summary.paymentSplit.upi / (summary.paymentSplit.cash + summary.paymentSplit.upi)) * 100)
                  : 0}%
              </ThemedText>
            </View>
          </View>
        </View>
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
    fontWeight: 'bold',
    fontSize: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  summaryGrid: {
    marginBottom: 24,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  cardContent: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  label: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  profitRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  profitLabel: {
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
  },
  profitAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  orderCount: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  chartCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    elevation: 2,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#000',
    textAlign: 'center',
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150,
    paddingTop: 20,
  },
  barContainer: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: 20,
    backgroundColor: '#FF5722',
    borderRadius: 4,
    marginBottom: 8,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 12,
    color: '#000',
    fontWeight: '600',
    marginBottom: 4,
  },
  barValue: {
    fontSize: 10,
    color: '#666',
  },
  sectionCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    elevation: 2,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#000',
  },
  noDataText: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: '#666',
    marginVertical: 20,
  },
  productsList: {
    gap: 12,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  productRank: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF5722',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  rankText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  productStats: {
    fontSize: 14,
    color: '#666',
  },
  paymentSplit: {
    gap: 16,
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  paymentIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  paymentIconText: {
    fontSize: 20,
  },
  paymentDetails: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  paymentPercent: {
    fontSize: 14,
    color: '#666',
  },
  // Legacy styles for compatibility
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  amountRed: {
    color: '#DC3545',
    fontWeight: 'bold',
  },
  amountGreen: {
    color: '#388e3c',
    fontWeight: 'bold',
  },
}); 