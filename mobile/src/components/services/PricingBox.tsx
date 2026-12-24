import { StyleSheet, View } from 'react-native';

import { Badge, Card } from '@/components/ui/Card';
import { Heading, Text } from '@/components/ui/Text';
import { listPrice, naira, PRICING_LABEL } from '@/lib/format';
import { useStyles } from '@/theme/ThemeProvider';
import { space, type Colors } from '@/theme/tokens';
import type { Pricing } from '@/types';

const TONE = { fixed: 'green', negotiate: 'amber', categorized: 'sky' } as const;

export function PricingBox({ pricing }: { pricing: Pricing }) {
  const s = useStyles(styles);
  return (
    <Card>
      <View style={s.between}>
        <Heading size={16}>Price</Heading>
        <Badge label={PRICING_LABEL[pricing.type]} tone={TONE[pricing.type]} />
      </View>
      {pricing.type === 'categorized' ? (
        <View>
          {(pricing.categories ?? []).map((t, i) => (
            <View key={t.name} style={[s.tier, i > 0 && s.line]}>
              <View style={{ flex: 1 }}>
                <Text weight="500">{t.name}</Text>
                <Text size={13} color="textSubtle">{[t.duration, t.description].filter(Boolean).join(' · ')}</Text>
              </View>
              <Text weight="700">{naira(t.price)}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View>
          <Text size={22} weight="700">{listPrice({ pricing })}</Text>
          <Text size={13} color="textMuted">
            {pricing.type === 'fixed' ? `Takes about ${pricing.baseDuration ?? 'as agreed'}` : 'Describe what you need and the artisan will quote a price.'}
          </Text>
        </View>
      )}
      {pricing.description ? <Text size={13} color="textMuted">{pricing.description}</Text> : null}
    </Card>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    tier: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
    line: { borderTopWidth: 1, borderTopColor: c.border },
  });
