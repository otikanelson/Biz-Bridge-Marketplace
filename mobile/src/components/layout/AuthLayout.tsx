import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Heading, Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';
import { StackHeader } from './Header';
import { Screen } from './Screen';

/** One card on a grey page, like the website's sign-in pages. */
export function AuthLayout({ title, text, children, below }: { title: string; text?: string; children: ReactNode; below?: ReactNode }) {
  return (
    <Screen header={<StackHeader title="" />}>
      <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: space.lg }}>
        <Card style={{ gap: space.lg, padding: space.xl }}>
          <View style={{ gap: 4 }}>
            <Heading size={24}>{title}</Heading>
            {text ? <Text color="textMuted">{text}</Text> : null}
          </View>
          {children}
        </Card>
        {below}
      </View>
    </Screen>
  );
}
