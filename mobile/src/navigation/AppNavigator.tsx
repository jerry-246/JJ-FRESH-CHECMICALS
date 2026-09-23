import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useApp } from '../context/AppContext';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import PosScreen from '../screens/PosScreen';
import SalesScreen from '../screens/SalesScreen';
import MenuScreen from '../screens/MenuScreen';
import ProductsScreen from '../screens/ProductsScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import SuppliersScreen from '../screens/SuppliersScreen';
import CustomersScreen from '../screens/CustomersScreen';
import StockScreen from '../screens/StockScreen';
import StockRequestsScreen from '../screens/StockRequestsScreen';
import StockApprovalScreen from '../screens/StockApprovalScreen';
import TransfersScreen from '../screens/TransfersScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import CreditsScreen from '../screens/CreditsScreen';
import CapitalScreen from '../screens/CapitalScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ReportsScreen from '../screens/ReportsScreen';
import UsersScreen from '../screens/UsersScreen';
import AuditScreen from '../screens/AuditScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ReceiptScreen from '../screens/ReceiptScreen';

export type RootStackParamList = {
  Login: undefined;
  Tabs: undefined;
  Products: undefined;
  Categories: undefined;
  Suppliers: undefined;
  Customers: undefined;
  Stocks: undefined;
  StockRequests: undefined;
  StockApproval: undefined;
  Transfers: undefined;
  Expenses: undefined;
  Credits: undefined;
  Capital: undefined;
  Notifications: undefined;
  Reports: undefined;
  Users: undefined;
  Audit: undefined;
  Settings: undefined;
  Receipt: { id: string };
};

export type TabsParamList = {
  Home: undefined;
  POS: undefined;
  Sales: undefined;
  Menu: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabsParamList>();

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.sub,
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home', POS: 'cart', Sales: 'receipt', Menu: 'menu',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: colors.border },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="POS" component={PosScreen} />
      <Tab.Screen name="Sales" component={SalesScreen} />
      <Tab.Screen name="Menu" component={MenuScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user } = useApp();
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' as const },
        }}
      >
        {user ? (
          <>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="Products" component={ProductsScreen} options={{ title: 'Products' }} />
            <Stack.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Categories' }} />
            <Stack.Screen name="Suppliers" component={SuppliersScreen} options={{ title: 'Suppliers' }} />
            <Stack.Screen name="Customers" component={CustomersScreen} options={{ title: 'Customers' }} />
            <Stack.Screen name="Stocks" component={StockScreen} options={{ title: 'Stock' }} />
            <Stack.Screen name="StockRequests" component={StockRequestsScreen} options={{ title: 'Stock Requests' }} />
            <Stack.Screen name="StockApproval" component={StockApprovalScreen} options={{ title: 'Request Approval' }} />
            <Stack.Screen name="Transfers" component={TransfersScreen} options={{ title: 'Transfers' }} />
            <Stack.Screen name="Expenses" component={ExpensesScreen} options={{ title: 'Expenses' }} />
            <Stack.Screen name="Credits" component={CreditsScreen} options={{ title: 'Credits' }} />
            <Stack.Screen name="Capital" component={CapitalScreen} options={{ title: 'Capital' }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
            <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: 'Reports' }} />
            <Stack.Screen name="Users" component={UsersScreen} options={{ title: 'Users' }} />
            <Stack.Screen name="Audit" component={AuditScreen} options={{ title: 'Audit Log' }} />
            <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
            <Stack.Screen name="Receipt" component={ReceiptScreen} options={{ title: 'Receipt' }} />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}