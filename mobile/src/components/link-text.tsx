import { Linking, Text, type StyleProp, type TextStyle } from 'react-native';

import { linkify } from '@core/selectors/linkify';

import { Brand } from '@/constants/brand';

/** Plain text with bare URLs made tappable (web: src/ui/LinkText.tsx), via the shared `linkify`. */
export function LinkText({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {linkify(children).map((seg, i) =>
        seg.kind === 'link' && seg.href ? (
          <Text
            key={i}
            accessibilityRole="link"
            style={{ color: Brand.ink100, textDecorationLine: 'underline' }}
            onPress={() => void Linking.openURL(seg.href as string)}>
            {seg.value}
          </Text>
        ) : (
          seg.value
        ),
      )}
    </Text>
  );
}
