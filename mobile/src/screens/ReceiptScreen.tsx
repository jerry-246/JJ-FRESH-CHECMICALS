import React from 'react';
import { View, Text, Image, ScrollView, Share } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors } from '../theme';
import { Screen, Card, Row, Divider, Button, Empty } from '../ui';
import { formatCurrency, formatDateTime } from '../lib/format';

export default function ReceiptScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Receipt'>>();
  const { data, getBranch, getProduct, user, catchErr } = useApp();
  const s = data.settings;
  const sale = data.sales.find((x) => x.id === route.params.id);

  if (!sale) return <Screen><Empty text="Sale not found" icon="receipt-outline" /></Screen>;

  const share = async () => {
    const lines = [
      s.businessName, s.businessAddress, `${s.businessPhone} ${s.businessEmail}`,
      '--------------------------------',
      `Invoice: ${sale.invoiceNumber}`,
      `Date: ${new Date(sale.createdAt).toLocaleString('en-GB')}`,
      `Branch: ${getBranch(sale.branchId)?.name || '—'}`,
      '--------------------------------',
      ...sale.items.map((i) => {
        const p = getProduct(i.productId);
        return `${p?.name || i.productId}  ${i.quantity} x ${formatCurrency(i.unitPrice, s)}  ${formatCurrency(i.total, s)}`;
      }),
      '--------------------------------',
      `Subtotal: ${formatCurrency(sale.subtotal, s)}`,
      `Discount: ${formatCurrency(sale.totalDiscount, s)}`,
      `VAT: ${formatCurrency(sale.totalVat, s)}`,
      `TOTAL: ${formatCurrency(sale.totalAmount, s)}`,
      `Paid: ${formatCurrency(sale.amountPaid, s)}`,
      `Balance: ${formatCurrency(sale.balance, s)}`,
      `Payment: ${sale.paymentMethod}`,
      '--------------------------------',
      s.receiptFooter,
    ];
    try { await Share.share({ message: lines.join('\n'), title: 'Receipt' }); }
    catch (e) { catchErr(e, 'Share failed'); }
  };

  return (
    <Screen>
      <Card>
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          {s.logoUrl ? (
            <Image source={{ uri: s.logoUrl }} style={{ width: 56, height: 56, borderRadius: 12 }} resizeMode="contain" />
          ) : null}
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{s.businessName}</Text>
          {s.businessAddress ? <Text style={{ color: colors.sub, textAlign: 'center' }}>{s.businessAddress}</Text> : null}
          <Text style={{ color: colors.sub, fontSize: 12 }}>
            {s.businessPhone} {s.businessEmail ? `· ${s.businessEmail}` : ''}
          </Text>
        </View>
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.sub }}>Invoice</Text>
          <Text style={{ fontWeight: '800', color: colors.text }}>{sale.invoiceNumber}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={{ color: colors.sub }}>Date</Text>
          <Text style={{ color: colors.text }}>{formatDateTime(sale.createdAt)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={{ color: colors.sub }}>Branch</Text>
          <Text style={{ color: colors.text }}>{getBranch(sale.branchId)?.name || '—'}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={{ color: colors.sub }}>Cashier</Text>
          <Text style={{ color: colors.text }}>{user?.firstName || '—'}</Text>
        </Row>
        <Divider />
        {sale.items.map((it) => (
          <Row key={it.id} style={{ justifyContent: 'space-between', marginVertical: 3 }}>
            <Text style={{ flex: 1, color: colors.text }}>
              {getProduct(it.productId)?.name || it.productId}
              {'\n'}<Text style={{ color: colors.sub, fontSize: 11 }}>{it.quantity} × {formatCurrency(it.unitPrice, s)}</Text>
            </Text>
            <Text style={{ fontWeight: '600', color: colors.text }}>{formatCurrency(it.total, s)}</Text>
          </Row>
        ))}
        <Divider />
        <Row style={{ justifyContent: 'space-between', marginVertical: 2 }}>
          <Text style={{ color: colors.sub }}>Subtotal</Text><Text>{formatCurrency(sale.subtotal, s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginVertical: 2 }}>
          <Text style={{ color: colors.sub }}>Discount</Text><Text>- {formatCurrency(sale.totalDiscount, s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginVertical: 2 }}>
          <Text style={{ color: colors.sub }}>VAT</Text><Text>{formatCurrency(sale.totalVat, s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginVertical: 4 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>TOTAL</Text>
          <Text style={{ fontWeight: '800', color: colors.primary }}>{formatCurrency(sale.totalAmount, s)}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginVertical: 2 }}>
          <Text style={{ color: colors.sub }}>Paid ({sale.paymentMethod})</Text><Text>{formatCurrency(sale.amountPaid, s)}</Text>
        </Row>
        {sale.balance > 0 ? (
          <Row style={{ justifyContent: 'space-between', marginVertical: 2 }}>
            <Text style={{ color: colors.danger }}>Balance due</Text>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>{formatCurrency(sale.balance, s)}</Text>
          </Row>
        ) : null}
        {s.receiptFooter ? (
          <>
            <Divider />
            <Text style={{ color: colors.sub, textAlign: 'center', fontSize: 12 }}>{s.receiptFooter}</Text>
          </>
        ) : null}
      </Card>
      <Button label="Share receipt" icon="share-outline" onPress={share} />
    </Screen>
  );
}