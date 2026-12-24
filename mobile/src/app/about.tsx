import * as WebBrowser from 'expo-web-browser';
import { CodeXml } from 'lucide-react-native';
import { View } from 'react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Heading, Text } from '@/components/ui/Text';
import { DEMONSTRATES, NOTICES, POSITIONING_LINE, REPO_URL, TEAM } from '@/constants/about';
import { APP_VERSION } from '@/lib/config';
import { space } from '@/theme/tokens';

const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

export default function About() {
  return (
    <Screen header={<StackHeader title="About" />}>
      <View style={{ gap: space.sm }}>
        <Heading size={24} weight="700">About bizzbridge</Heading>
        <Text color="textMuted" style={{ lineHeight: 24 }}>{POSITIONING_LINE}</Text>
      </View>
      <Card title="What it demonstrates">
        {DEMONSTRATES.map((d) => (
          <View key={d.title}><Text weight="600">{d.title}</Text><Text size={14} color="textMuted">{d.text}</Text></View>
        ))}
      </Card>
      <Card title="Demo and data">{NOTICES.map((n) => <Text key={n} size={14} color="textMuted">{`•  ${n}`}</Text>)}</Card>
      <Card title="Built by">
        {TEAM.map((m) => (
          <View key={m.name} style={{ flexDirection: 'row', gap: space.md }}>
            <Avatar name={m.name} size={44} />
            <View style={{ flex: 1 }}>
              <Text weight="600">{m.name}</Text>
              <Text size={13} color="brandText">{m.role}</Text>
              <View style={{ flexDirection: 'row', gap: space.lg }}>
                {Object.entries(m.links).map(([label, url]) => <Button key={label} size="sm" variant="link" title={label} accessibilityLabel={`${m.name} on ${label}`} onPress={() => open(url)} />)}
              </View>
            </View>
          </View>
        ))}
      </Card>
      <Button title="View the code on GitHub" icon={CodeXml} variant="dark" onPress={() => open(REPO_URL)} />
      <Text center size={12} color="textSubtle">Version {APP_VERSION} · MIT licence</Text>
    </Screen>
  );
}
