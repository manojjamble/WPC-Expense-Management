/**
 * Wabale Farm POS Color Scheme - Orange Red Theme
 * Primary colors: Orange (#FF5722) and Red (#DC3545)
 * Supporting colors: Green (#28A745) for vegetarian items
 */

const primaryOrange = '#FF5722';
const primaryRed = '#DC3545';
const primaryGreen = '#28A745';
const lightOrange = '#FF8A65';
const darkOrange = '#E64A19';

export const Colors = {
  light: {
    text: '#1A1A1A',
    background: '#f2f2f2',
    surface: '#FFFFFF',
    primary: primaryOrange,
    secondary: primaryRed,
    accent: primaryGreen,
    tint: primaryOrange,
    icon: '#424242',
    tabIconDefault: '#757575',
    tabIconSelected: primaryOrange,
    border: '#E0E0E0',
    cardBackground: '#FFFFFF',
    shadowColor: '#000000',
    success: primaryGreen,
    warning: '#FFC107',
    error: primaryRed,
    info: '#2196F3',
  },
  dark: {
    text: '#FFFFFF',
    background: '#121212',
    surface: '#1E1E1E',
    primary: lightOrange,
    secondary: '#FF6B6B',
    accent: '#4CAF50',
    tint: lightOrange,
    icon: '#E0E0E0',
    tabIconDefault: '#9E9E9E',
    tabIconSelected: lightOrange,
    border: '#333333',
    cardBackground: '#2C2C2C',
    shadowColor: '#000000',
    success: '#4CAF50',
    warning: '#FFB74D',
    error: '#FF6B6B',
    info: '#42A5F5',
  },
};

// Additional theme colors for specific components
export const ThemeColors = {
  muttonThali: '#DC3545',
  chickenThali: '#FD7E14',
  vegThali: '#28A745',
  cash: '#4CAF50',
  upi: '#FF9800',
  gradient: {
    primary: [primaryOrange, darkOrange],
    secondary: [primaryRed, '#B71C1C'],
    success: [primaryGreen, '#1B5E20'],
  },
};
