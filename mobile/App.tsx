import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import { View, Text, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme';

function Root() {
  const { loading, flash, clearFlash, user } = useApp();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.primary, marginBottom: 16 }}>
          {user ? 'JJ Fresh Chemicals' : 'JJ Fresh'}
        </Text>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <AppNavigator />
      {flash ? (
        <View
          style={{
            position: 'absolute', bottom: 30, left: 16, right: 16,
            backgroundColor: flash.type === 'error' ? colors.danger : colors.primary,
            borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center',
            zIndex: 100, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
          }}
        >
          <Ionicons name={flash.type === 'error' ? 'alert-circle' : 'checkmark-circle'} size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={{ color: '#fff', flex: 1, fontWeight: '600' }}>{flash.text}</Text>
          <Ionicons name="close" size={20} color="#fff" onPress={clearFlash} />
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}