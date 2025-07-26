import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, View } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#FF5722',
        tabBarInactiveTintColor: '#757575',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E0E0E0',
          elevation: 8,
          shadowColor: '#000000',
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 70,
          paddingBottom: 10,
          paddingTop: 10,
          paddingHorizontal: 8,
          ...Platform.select({
            ios: {
              position: 'absolute',
            },
            default: {},
          }),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
          color: '#000000',
        },
        tabBarItemStyle: {
          paddingVertical: 6,
          borderRadius: 12,
          marginHorizontal: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'बिलिंग',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              backgroundColor: focused ? '#FF5722' : 'transparent',
              borderRadius: 8,
              padding: 6,
              marginBottom: 2,
            }}>
              <IconSymbol 
                size={24} 
                name="creditcard.fill" 
                color={focused ? '#FFFFFF' : '#757575'} 
              />
            </View>
          ),
          tabBarLabelStyle: {
            color: '#000000',
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      />
      <Tabs.Screen
        name="daily"
        options={{
          title: 'दैनिक',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              backgroundColor: focused ? '#FF5722' : 'transparent',
              borderRadius: 8,
              padding: 6,
              marginBottom: 2,
            }}>
              <IconSymbol 
                size={24} 
                name="calendar" 
                color={focused ? '#FFFFFF' : '#757575'} 
              />
            </View>
          ),
          tabBarLabelStyle: {
            color: '#000000',
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'विश्लेषण',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              backgroundColor: focused ? '#FF5722' : 'transparent',
              borderRadius: 8,
              padding: 6,
              marginBottom: 2,
            }}>
              <IconSymbol 
                size={24} 
                name="chart.bar.fill" 
                color={focused ? '#FFFFFF' : '#757575'} 
              />
            </View>
          ),
          tabBarLabelStyle: {
            color: '#000000',
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'खर्च',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              backgroundColor: focused ? '#FF5722' : 'transparent',
              borderRadius: 8,
              padding: 6,
              marginBottom: 2,
            }}>
              <IconSymbol 
                size={24} 
                name="banknote" 
                color={focused ? '#FFFFFF' : '#757575'} 
              />
            </View>
          ),
          tabBarLabelStyle: {
            color: '#000000',
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      />
    </Tabs>
  );
}
