import React, { useState } from 'react';
import { View, Text, Image, Pressable, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Input, Button } from '../ui';
import { useApp } from '../context/AppContext';

export default function LoginScreen() {
  const { login, data } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!username.trim() || !password) { setError('Enter username and password'); return; }
    setBusy(true);
    setError('');
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const s = data.settings;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            {s.logoUrl ? (
              <Image source={{ uri: s.logoUrl }} style={{ width: 96, height: 96, borderRadius: 24, marginBottom: 14 }} resizeMode="contain" />
            ) : (
              <View style={{ width: 96, height: 96, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <Text style={{ fontSize: 40, fontWeight: '900', color: '#fff' }}>JJ</Text>
              </View>
            )}
            <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{s.businessName || 'JJ Fresh Chemicals'}</Text>
            <Text style={{ color: colors.sub, marginTop: 4 }}>Point of Sale — Mobile</Text>
          </View>

          <Input label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="e.g. jerry" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
          {error ? <Text style={{ color: colors.danger, marginBottom: 8 }}>{error}</Text> : null}
          <Button label="Sign in" onPress={submit} loading={busy} icon="log-in-outline" />
          <Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24, fontSize: 12 }}>
            Data is stored securely in the cloud.
            Contact the admin if you forgot your password.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
});