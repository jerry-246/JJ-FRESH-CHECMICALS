import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors } from '../theme';
import { Screen, Card, Row, Input, Button, Sheet, SectionTitle, Empty } from '../ui';
import { formatCurrency } from '../lib/format';

export default function CapitalScreen() {
  const { data, addCapital, myBranch, getStock, catchErr } = useApp();
  const s = data.settings;
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const cap = data.capitals.find((c) => c.branchId === myBranch?.id);
  const stockValue = data.branchStocks
    .filter((bs) => bs.branchId === myBranch?.id)
    .reduce((a, bs) => {
      const p = data.products.find((x) => x.id === bs.productId);
      return a + (p ? bs.quantity * p.buyingPrice : 0);
    }, 0);

  const submit = async () => {
    const amt = Number(amount);
    if (!amt) { catchErr(new Error('Enter amount'), 'Amount required'); return; }
    setBusy(true);
    try {
      await addCapital(amt);
      setAmount(''); setOpen(false);
    } catch (e) {
      catchErr(e, 'Could not add capital');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card>
        <Text style={{ color: colors.sub }}>Total capital ({myBranch?.name || '—'})</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.primary }}>{formatCurrency(cap?.totalCapital || 0, s)}</Text>
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.sub }}>Initial capital</Text>
          <Text style={{ fontWeight: '700', color: colors.text }}>{formatCurrency(cap?.initialCapital || 0, s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={{ color: colors.sub }}>Additional capital</Text>
          <Text style={{ fontWeight: '700', color: colors.text }}>{formatCurrency((cap?.additionalCapital || 0) + (cap?.totalCapital || 0) - (cap?.initialCapital || 0), s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={{ color: colors.sub }}>Stock value (at cost)</Text>
          <Text style={{ fontWeight: '700', color: colors.text }}>{formatCurrency(stockValue, s)}</Text>
        </Row>
      </Card>
      <SectionTitle title="Capital injections" />
      {!cap ? <Empty text="No capital recorded yet" icon="trending-up-outline" /> : null}
      <Button label="Add capital" icon="add-circle-outline" onPress={() => setOpen(true)} />

      <Sheet visible={open} title="Add capital" onClose={() => setOpen(false)}>
        <Text style={{ color: colors.sub, marginBottom: 10 }}>Record additional capital injected into this branch.</Text>
        <Input label="Amount *" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        <Button label="Add capital" onPress={submit} loading={busy} icon="checkmark" />
      </Sheet>
    </Screen>
  );
}