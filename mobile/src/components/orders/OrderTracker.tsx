// Four steps: Requested → Accepted → Confirmed → Completed.
import { Check, X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { END_LABEL, STAGES, type Order } from '@/lib/orders';
import { useTheme } from '@/theme/ThemeProvider';

export function OrderTracker({ order }: { order: Pick<Order, 'stage' | 'ended' | 'status'> }) {
  const { colors: c } = useTheme();
  const { stage, ended } = order;
  const summary = ended ? END_LABEL[order.status] : STAGES[stage];
  return (
    <View style={{ flexDirection: 'row' }} accessible accessibilityLabel={`Progress: ${summary}`}>
      {STAGES.map((label, i) => {
        const isEnd = ended && i === stage + 1;
        const done = i <= stage;
        const dot = isEnd ? c.dangerSolid : done ? c.successSolid : c.surface;
        return (
          <View key={label} style={s.step}>
            <View style={s.track}>
              <View style={[s.line, { backgroundColor: i === 0 ? 'transparent' : i <= stage ? c.successSolid : c.border }]} />
              <View style={[s.dot, { backgroundColor: dot, borderColor: isEnd || done ? dot : c.borderStrong }]}>
                {isEnd ? <X size={13} color="#fff" strokeWidth={3} /> : done ? <Check size={13} color="#fff" strokeWidth={3} /> : null}
              </View>
              <View style={[s.line, { backgroundColor: i === STAGES.length - 1 ? 'transparent' : i < stage ? c.successSolid : c.border }]} />
            </View>
            <Text size={11} weight={isEnd ? '600' : '400'} color={isEnd ? 'danger' : done ? 'text' : 'placeholder'} numberOfLines={1}>{isEnd ? END_LABEL[order.status] : label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  step: { flex: 1, alignItems: 'center', gap: 4 },
  track: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  line: { flex: 1, height: 2 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
