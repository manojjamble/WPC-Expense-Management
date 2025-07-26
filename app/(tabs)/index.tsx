// File: app/(tabs)/index.tsx
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors, ThemeColors } from '@/constants/Colors';
import { useAsyncStorage } from '@/hooks/useAsyncStorage';
import { useColorScheme } from '@/hooks/useColorScheme';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const MENU_ITEMS = [
  { name: 'मटण थाळी', price: 250, color: ThemeColors.muttonThali },
  { name: 'चिकन थाळी', price: 200, color: ThemeColors.chickenThali },
  { name: 'व्हेज थाळी', price: 200, color: ThemeColors.vegThali },
];

export default function BillingScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { getItem, setItem } = useAsyncStorage();
  const [selectedItems, setSelectedItems] = useState<{ [key: string]: number }>({});
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalAmount = Object.entries(selectedItems).reduce(
    (sum, [name, qty]) => {
      const item = MENU_ITEMS.find(i => i.name === name);
      return sum + (item ? item.price * qty : 0);
    },
    0
  );

  const handleSelectItem = (name: string) => {
    setSelectedItems(prev => ({ ...prev, [name]: (prev[name] || 0) + 1 }));
  };

  const handlePaymentSelect = (method: 'Cash' | 'UPI') => {
    setPaymentMethod(method);
  };

  const handleSubmitOrder = async () => {
    if (Object.keys(selectedItems).length === 0) {
      Alert.alert('ऑर्डर रिक्त', 'कृपया ऑर्डर देण्यासाठी वस्तू निवडा.');
      return;
    }
    
    setSubmitting(true);
    setMessage(null);
    
    try {
      const order = {
        id: `ORD_${Date.now()}`,
        date: new Date().toISOString(),
        items: Object.entries(selectedItems).map(([name, quantity]) => {
          const item = MENU_ITEMS.find(i => i.name === name);
          return {
            name,
            quantity,
            price: item?.price || 0,
            total: (item?.price || 0) * quantity,
          };
        }),
        totalAmount,
        paymentMethod,
      };
      
      const orders = (await getItem<any[]>('orders')) || [];
      orders.push(order);
      await setItem('orders', orders);
      
      // Reset form
      setSelectedItems({});
      setPaymentMethod('Cash');
      setMessage(`✅ ऑर्डर #${order.id.slice(-6)} यशस्वीरित्या सबमिट केली!`);
      
      // Auto-hide success message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
      
    } catch (error) {
      console.error('Order submission error:', error);
      Alert.alert('त्रुटी', 'ऑर्डर सबमिट करण्यात समस्या आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedItems({});
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title" style={styles.screenTitle}>नवीन ऑर्डर</ThemedText>
      <ThemedView style={styles.menuGrid}>
        {MENU_ITEMS.map(item => (
          <TouchableOpacity
            key={item.name}
            style={[styles.menuBox, { backgroundColor: item.color }]}
            onPress={() => handleSelectItem(item.name)}
            activeOpacity={0.8}
          >
            <ThemedText type="subtitle" style={styles.menuTitle}>{item.name}</ThemedText>
            <ThemedText style={styles.menuPrice}>₹{item.price}</ThemedText>
            <View style={styles.quantityBubble}>
              <ThemedText style={styles.quantityText}>{selectedItems[item.name] || 0}</ThemedText>
            </View>
          </TouchableOpacity>
        ))}
      </ThemedView>
      <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
        <ThemedText style={styles.resetButtonText}>🔄 रिसेट</ThemedText>
      </TouchableOpacity>
      <ThemedView style={styles.summaryCard}>
        <ThemedText type="subtitle">ऑर्डर सारांश</ThemedText>
        {Object.keys(selectedItems).length === 0 ? (
          <ThemedText style={styles.noItemsText}>कृपया वस्तू निवडा.</ThemedText>
        ) : (
          Object.entries(selectedItems).map(([name, qty]) => {
            const item = MENU_ITEMS.find(i => i.name === name);
            return (
              <View key={name} style={styles.orderItem}>
                <ThemedText>{name} x {qty}</ThemedText>
                <ThemedText>₹{(item?.price || 0) * qty}</ThemedText>
              </View>
            );
          })
        )}
        <View style={styles.totalRow}>
          <ThemedText style={styles.totalLabel}>एकूण रक्कम:</ThemedText>
          <ThemedText style={styles.totalAmount}>₹{totalAmount}</ThemedText>
        </View>
        <View style={styles.paymentOptions}>
          <TouchableOpacity
            style={[
              styles.paymentButton,
              { backgroundColor: paymentMethod === 'Cash' ? ThemeColors.cash : colors.border }
            ]}
            onPress={() => handlePaymentSelect('Cash')}
          >
            <ThemedText style={[
              styles.paymentButtonText,
              { color: paymentMethod === 'Cash' ? 'white' : colors.text }
            ]}>
              💵 रोख
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.paymentButton,
              { backgroundColor: paymentMethod === 'UPI' ? ThemeColors.upi : colors.border }
            ]}
            onPress={() => handlePaymentSelect('UPI')}
          >
            <ThemedText style={[
              styles.paymentButtonText,
              { color: paymentMethod === 'UPI' ? 'white' : colors.text }
            ]}>
              📱 युपीआय
            </ThemedText>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[
            styles.submitButton,
            { 
              backgroundColor: submitting ? colors.border : colors.primary,
              opacity: submitting ? 0.6 : 1 
            }
          ]}
          onPress={handleSubmitOrder}
          disabled={submitting}
        >
          <ThemedText style={styles.submitButtonText}>
            {submitting ? '⏳ सबमिट करत आहे...' : '✅ ऑर्डर सबमिट करा'}
          </ThemedText>
        </TouchableOpacity>
        {message && (
          <View style={[styles.messageContainer, { backgroundColor: colors.success + '20' }]}>
            <ThemedText style={[styles.message, { color: colors.success }]}>
              {message}
            </ThemedText>
          </View>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    alignItems: 'stretch',
    backgroundColor: '#FAFAFA',
  },
  screenTitle: {
    fontWeight: 'bold',
    fontSize: 24,
    marginBottom: 20,
    color: '#FF5722',
    textAlign: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
    backgroundColor: 'transparent',
  },
  menuBox: {
    width: '48%',
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    position: 'relative',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  menuTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  menuPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  quantityBubble: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FFC107',
    borderRadius: 20,
    minWidth: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    elevation: 2,
  },
  quantityText: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 14,
  },
  resetButton: {
    backgroundColor: '#E0E0E0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  resetButtonText: {
    color: '#FF5722',
    fontWeight: 'bold',
    fontSize: 16,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginTop: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 6,
    paddingVertical: 4,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FF5722',
    textAlign: 'right',
  },
  paymentOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  paymentButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  paymentButtonText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  submitButton: {
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  messageContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  message: {
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 14,
  },
  noItemsText: {
    color: '#888',
    textAlign: 'center',
    marginVertical: 12,
    fontStyle: 'italic',
  },
});
