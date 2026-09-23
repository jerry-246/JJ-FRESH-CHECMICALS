import React, { useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { colors } from '../theme';
import { Screen, Card, Input, Button, Row, Divider, SectionTitle } from '../ui';
import { api } from '../lib/api';

export default function SettingsScreen() {
  const { data, saveSettings, myBranch, user, catchErr } = useApp();
  const s = data.settings;
  const [form, setForm] = useState({ ...s });
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fp = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const pickLogo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled && res.assets[0]) setLogoUri(res.assets[0].uri);
  };

  const save = async () => {
    setBusy(true);
    try {
      let next: typeof form = { ...form };
      if (logoUri) {
        const url = await api.uploadImage(logoUri, 'logo.jpg', 'logo');
        next = { ...next, logoUrl: url };
      }
      await saveSettings({ ...next, taxRate: Number(form.taxRate) || 0, lowStockThreshold: Number(form.lowStockThreshold) || 0 });
      setLogoUri(null);
    } catch (e) {
      catchErr(e, 'Could not save settings');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{s.businessName}</Text>
            <Text style={{ color: colors.sub, fontSize: 12 }}>{myBranch?.name || 'No branch'} · signed in as {user?.username}</Text>
          </View>
          {s.logoUrl || logoUri ? (
            <Image source={{ uri: logoUri || s.logoUrl }} style={{ width: 56, height: 56, borderRadius: 12 }} resizeMode="contain" />
          ) : null}
        </Row>
      </Card>

      <SectionTitle title="Business details" />
      <Card style={{ justifyContent: undefined }}>
        <Button label="Change company logo" variant="outline" icon="image-outline" onPress={pickLogo} />
        {logoUri ? <Text style={{ color: colors.primary, marginTop: 6 }}>New logo selected — will upload on save.</Text> : null}
        <Input label="Business name" value={form.businessName} onChangeText={(t) => fp('businessName', t)} />
        <Input label="Address" value={form.businessAddress} onChangeText={(t) => fp('businessAddress', t)} multiline />
        <Row>
          <View style={{ flex: 1, marginRight: 8 }}><Input label="Phone" value={form.businessPhone} onChangeText={(t) => fp('businessPhone', t)} /></View>
          <View style={{ flex: 1 }}><Input label="Email" value={form.businessEmail} onChangeText={(t) => fp('businessEmail', t)} /></View>
        </Row>
      </Card>

      <SectionTitle title="Numbers & preferences" />
      <Card>
        <Row>
          <View style={{ flex: 1, marginRight: 8 }}><Input label="Tax rate (%)" keyboardType="numeric" value={String(form.taxRate)} onChangeText={(t) => fp('taxRate', t)} /></View>
          <View style={{ flex: 1 }}><Input label="Currency" value={form.currency} onChangeText={(t) => fp('currency', t)} /></View>
        </Row>
        <Input label="Low stock threshold" keyboardType="numeric" value={String(form.lowStockThreshold)} onChangeText={(t) => fp('lowStockThreshold', t)} />
        <Input label="Receipt footer" value={form.receiptFooter} onChangeText={(t) => fp('receiptFooter', t)} multiline />
      </Card>

      <Button label={busy ? 'Saving…' : 'Save settings'} onPress={save} loading={busy} icon="checkmark" />
      <Divider />
      <Card>
        <Text style={{ color: colors.sub, fontSize: 13 }}>
          These settings apply across every branch and device since all data lives in the cloud.
        </Text>
      </Card>
    </Screen>
  );
}