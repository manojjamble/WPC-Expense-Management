// File: hooks/useAsyncStorage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Custom hook for AsyncStorage utilities.
 * Provides getItem, setItem, and removeItem with error handling.
 * Usage: const { getItem, setItem, removeItem } = useAsyncStorage();
 */
export function useAsyncStorage() {
  // Get a value by key
  const getItem = async <T = any>(key: string): Promise<T | null> => {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch (error) {
      console.error(`AsyncStorage getItem error for key "${key}":`, error);
      return null;
    }
  };

  // Set a value by key
  const setItem = async (key: string, value: any): Promise<boolean> => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`AsyncStorage setItem error for key "${key}":`, error);
      return false;
    }
  };

  // Remove a value by key
  const removeItem = async (key: string): Promise<boolean> => {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`AsyncStorage removeItem error for key "${key}":`, error);
      return false;
    }
  };

  return { getItem, setItem, removeItem };
}
