import React from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Screen, Card, StatCard, Row, SectionTitle, ListItem, Badge, Button } from '../ui';
import { colors } from '../theme';
import { formatCurrency } from '../lib/format';

export default function HomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, myBranch, data, todayRevenue, lowStock, outstandingCredit, refresh, refreshing, hasPerm } = useApp();
  const s = data.settings;

  const recent = data.sales.slice(0, 5);
  const { getStock } = useApp();

  return (
    <Screen refresh refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, color: colors.sub }}>Welcome back,</Text>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{user?.firstName || user?.username}</Text>
            <Text style={{ color: colors.primary, marginTop: 4, fontWeight: '600' }}>{myBranch?.name || 'No branch assigned'}</Text>
            <Badge label={user?.role === 'admin' ? 'Admin' : 'Cashier'} color={user?.role === 'admin' ? colors.info : colors.primary} soft />
          </View>
          <View>
            {s.logoUrl ? (
              <Image source={{ uri: s.logoUrl }} style={{ width: 64, height: 64, borderRadius: 14 }} resizeMode="contain" />
            ) : (
              <View style={{ width: 64, height: 64, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '900', color: '#fff' }}>JJ</Text>
              </View>
            )}
          </View>
        </Row>
      </Card>

      <Row>
        <StatCard label="Today's revenue" value={formatCurrency(todayRevenue, s)} icon="cash-outline" color={colors.primary} onPress={() => nav.navigate('Reports')} />
        <StatCard label="Low stock items" value={String(lowStock.length)} icon="warning-outline" color={colors.warning} onPress={() => nav.navigate('Stocks')} />
      </Row>
      <Row>
        <StatCard label="Outstanding credit" value={formatCurrency(outstandingCredit, s)} icon="card-outline" color={colors.danger} onPress={() => nav.navigate('Credits')} />
        <StatCard label="Products" value={String(data.products.filter((p) => p.isActive).length)} icon="cube-outline" color={colors.info} onPress={() => nav.navigate('Products')} />
      </Row>

      <SectionTitle title="Quick actions" />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable style={quick} onPress={() => nav.navigate('Tabs' as never)}>
            <Text style={{ fontSize: 20 }}>🛒</Text>
            <Text style={{ color: colors.text, fontWeight: '600', marginTop: 6 }}>New Sale</Text>
          </Pressable>
          {hasPerm('stock') ? (
            <Pressable style={quick} onPress={() => nav.navigate('Stocks')}>
              <Text style={{ fontSize: 20 }}>📦</Text>
              <Text style={{ color: colors.text, fontWeight: '600', marginTop: 6 }}>Stock</Text>
            </Pressable>
          ) : null}
          <Pressable style={quick} onPress={() => nav.navigate('Reports')}>
            <Text style={{ fontSize: 20 }}>📊</Text>
            <Text style={{ color: colors.text, fontWeight: '600', marginTop: 6 }}>Reports</Text>
          </Pressable>
          <Pressable style={quick} onPress={() => nav.navigate('Settings')}>
            <Text style={{ fontSize: 20 }}>⚙️</Text>
            <Text style={{ color: colors.text, fontWeight: '600', marginTop: 6 }}>Settings</Text>
          </Pressable>
        </Row>
      </Card>

      <SectionTitle title="Today's sales" action={
        <Button label="View all" variant="subtle" onPress={() => nav.navigate('Tabs' as never)} />
      } />
      {recent.length === 0 ? (
        <Card><Text style={{ color: colors.sub }}>No sales yet today.</Text></Card>
      ) : (
        recent.map((sl) => (
          <ListItem
            key={sl.id}
            icon="receipt"
            title={`${sl.invoiceNumber} · ${formatCurrency(sl.totalAmount, s)}`}
            subtitle={`${sl.paymentMethod} · ${myBranch?.name || '—'}`}
            right={<Badge label={sl.paymentMethod === 'credit' ? 'Credit' : sl.paymentMethod.toUpperCase()} color={sl.paymentMethod === 'credit' ? colors.danger : colors.primary} soft />}
            onPress={() => nav.navigate('Receipt', { id: sl.id })}
          />
        ))
      )}

      {lowStock.length > 0 ? (
        <>
          <SectionTitle title="Low stock alerts" />
          <Card>
            {lowStock.slice(0, 3).map((p) => (
              <Text key={p.id} style={{ color: colors.danger, marginVertical: 3 }}>
                • {p.name} — only {getStock(p.id)} left
              </Text>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const quick = { alignItems: 'center' as const, padding: 8 };