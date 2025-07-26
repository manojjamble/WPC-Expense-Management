// File: app/(tabs)/daily.tsx
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors, ThemeColors } from '@/constants/Colors';
import { useAsyncStorage } from '@/hooks/useAsyncStorage';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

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

interface DailySummary {
  totalSales: number;
  cashAmount: number;
  upiAmount: number;
  totalOrders: number;
  productsSold: { [key: string]: number };
  averageDailySales: { [key: string]: number };
}

const MENU_ITEMS = [
  { name: 'मटण थाळी', price: 250, color: ThemeColors.muttonThali },
  { name: 'चिकन थाळी', price: 200, color: ThemeColors.chickenThali },
  { name: 'व्हेज थाळी', price: 200, color: ThemeColors.vegThali },
];

export default function DailyScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { getItem } = useAsyncStorage();
  
  const [dailySummary, setDailySummary] = useState<DailySummary>({
    totalSales: 0,
    cashAmount: 0,
    upiAmount: 0,
    totalOrders: 0,
    productsSold: {},
    averageDailySales: {},
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadDailySummary = useCallback(async () => {
    try {
      const orders = (await getItem<Order[]>('orders')) || [];
      const today = new Date().toDateString();
      
      // Filter today's orders
      const todayOrders = orders.filter(order => 
        new Date(order.date).toDateString() === today
      );

      // Calculate totals
      const totalSales = todayOrders.reduce((sum, order) => sum + order.totalAmount, 0);
      const cashAmount = todayOrders
        .filter(order => order.paymentMethod === 'Cash')
        .reduce((sum, order) => sum + order.totalAmount, 0);
      const upiAmount = todayOrders
        .filter(order => order.paymentMethod === 'UPI')
        .reduce((sum, order) => sum + order.totalAmount, 0);

      // Calculate products sold today
      const productsSold: { [key: string]: number } = {};
      todayOrders.forEach(order => {
        order.items.forEach(item => {
          productsSold[item.name] = (productsSold[item.name] || 0) + item.quantity;
        });
      });

      // Calculate average daily sales for each product
      const averageDailySales: { [key: string]: number } = {};
      if (orders.length > 0) {
        // Get unique dates
        const uniqueDates = [...new Set(orders.map(order => 
          new Date(order.date).toDateString()
        ))];
        const totalDays = uniqueDates.length;

        // Calculate total quantity sold for each product across all days
        const totalProductsSold: { [key: string]: number } = {};
        orders.forEach(order => {
          order.items.forEach(item => {
            totalProductsSold[item.name] = (totalProductsSold[item.name] || 0) + item.quantity;
          });
        });

        // Calculate averages
        Object.keys(totalProductsSold).forEach(productName => {
          averageDailySales[productName] = Math.round((totalProductsSold[productName] / totalDays) * 10) / 10;
        });
      }

      setDailySummary({
        totalSales,
        cashAmount,
        upiAmount,
        totalOrders: todayOrders.length,
        productsSold,
        averageDailySales,
      });
    } catch (error) {
      console.error('Error loading daily summary:', error);
    }
  }, [getItem]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDailySummary();
    setRefreshing(false);
  }, [loadDailySummary]);

  useFocusEffect(
    useCallback(() => {
      loadDailySummary();
    }, [loadDailySummary])
  );

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: '#f2f2f2' }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedText type="title" style={[styles.screenTitle, { color: colors.primary }]}>
        {new Date().toLocaleDateString('mr-IN', { weekday: 'long' })} : 
        {new Date().toLocaleDateString('mr-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
      </ThemedText>

      {/* Sales Summary Cards */}
      <View style={styles.summaryGrid}>
        {/* First Row - Total Sales */}
        <ThemedView style={[styles.summaryCard, styles.totalSalesCard]}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.cardIcon}>💰</ThemedText>
            <ThemedText style={styles.cardTitle}>एकूण विक्री</ThemedText>
          </View>
          <ThemedText style={[styles.cardAmount, { color: colors.primary }]}>
            ₹{dailySummary.totalSales}
          </ThemedText>
          <ThemedText style={[styles.cardSubtext, { color: '#000' }]}>
            {dailySummary.totalOrders} ऑर्डर
          </ThemedText>
        </ThemedView>

        {/* Second Row - Cash and UPI in 2 columns */}
        <View style={styles.paymentRow}>
          <ThemedView style={[styles.summaryCard, styles.cashCard]}>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.cardIcon}>💵</ThemedText>
              <ThemedText style={styles.cardTitle}>रोख पेमेंट</ThemedText>
            </View>
            <ThemedText style={[styles.cardAmount, { color: ThemeColors.cash }]}>
              ₹{dailySummary.cashAmount}
            </ThemedText>
            <ThemedText style={[styles.cardSubtext, { color: '#000' }]}>
              {Math.round((dailySummary.cashAmount / dailySummary.totalSales) * 100) || 0}%
            </ThemedText>
          </ThemedView>

          <ThemedView style={[styles.summaryCard, styles.upiCard]}>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.cardIcon}>📱</ThemedText>
              <ThemedText style={styles.cardTitle}>UPI पेमेंट</ThemedText>
            </View>
            <ThemedText style={[styles.cardAmount, { color: ThemeColors.upi }]}>
              ₹{dailySummary.upiAmount}
            </ThemedText>
            <ThemedText style={[styles.cardSubtext, { color: '#000' }]}>
              {Math.round((dailySummary.upiAmount / dailySummary.totalSales) * 100) || 0}%
            </ThemedText>
          </ThemedView>
        </View>
      </View>

      {/* Products Sold Today */}
      <ThemedView style={styles.sectionCard}>
        <ThemedText type="subtitle" style={[styles.sectionTitle, { color: '#000' }]}>
          आज विकले गेलेले पदार्थ
        </ThemedText>
        {Object.keys(dailySummary.productsSold).length === 0 ? (
          <ThemedText style={[styles.noDataText, { color: '#000' }]}>
            आज अजून कोणताही ऑर्डर नाही
          </ThemedText>
        ) : (
          <View style={styles.productsGrid}>
            {MENU_ITEMS.map(item => {
              const soldToday = dailySummary.productsSold[item.name] || 0;
              return (
                <View
                  key={item.name}
                  style={[styles.productCard, { backgroundColor: item.color + '20', borderColor: item.color }]}
                >
                  <ThemedText style={[styles.productName, { color: '#000' }]}>
                    {item.name}
                  </ThemedText>
                  <ThemedText style={[styles.productQuantity, { color: item.color }]}>
                    {soldToday} थाळी
                  </ThemedText>
                  <ThemedText style={[styles.productRevenue, { color: '#000' }]}>
                    ₹{soldToday * item.price}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        )}
      </ThemedView>

      {/* Average Daily Sales */}
      <ThemedView style={styles.sectionCard}>
        <ThemedText type="subtitle" style={[styles.sectionTitle, { color: '#000' }]}>
          दैनिक सरासरी विक्री
        </ThemedText>
        {Object.keys(dailySummary.averageDailySales).length === 0 ? (
          <ThemedText style={[styles.noDataText, { color: '#000' }]}>
            अजून डेटा उपलब्ध नाही
          </ThemedText>
        ) : (
          <View style={styles.averageGrid}>
            {MENU_ITEMS.map(item => {
              const avgSales = dailySummary.averageDailySales[item.name] || 0;
              return (
                <View key={item.name} style={styles.averageItem}>
                  <View style={[styles.averageIcon, { backgroundColor: item.color }]}>
                    <ThemedText style={styles.averageIconText}>📊</ThemedText>
                  </View>
                  <View style={styles.averageContent}>
                    <ThemedText style={[styles.averageName, { color: '#000' }]}>
                      {item.name}
                    </ThemedText>
                    <ThemedText style={[styles.averageValue, { color: colors.primary }]}>
                      {avgSales} थाळी/दिवस
                    </ThemedText>
                  </View>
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
    fontWeight: 'bold',
    fontSize: 24,
    marginBottom: 8,
    textAlign: 'center',
  },
  dateText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    opacity: 0.7,
  },
  summaryGrid: {
    marginBottom: 24,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  totalSalesCard: {
    marginBottom: 16,
    backgroundColor: '#FFF',
    borderLeftWidth: 4,
    borderLeftColor: '#FF5722',
  },
  cashCard: {
    flex: 1,
    backgroundColor: '#E8F5E8',
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  upiCard: {
    flex: 1,
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    color: '#000',
  },
  cardAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardSubtext: {
    fontSize: 12,
    opacity: 0.7,
    fontWeight: '500',
    color: '#000',
  },
  sectionCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    backgroundColor: '#FFF',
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
    opacity: 0.6,
    marginVertical: 20,
    fontSize: 16,
    color: '#000',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
    color: '#000',
  },
  productQuantity: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  productRevenue: {
    fontSize: 12,
    opacity: 0.7,
    color: '#000',
  },
  averageGrid: {
    gap: 12,
  },
  averageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  averageIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    elevation: 2,
  },
  averageIconText: {
    fontSize: 18,
  },
  averageContent: {
    flex: 1,
  },
  averageName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#000',
  },
  averageValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
