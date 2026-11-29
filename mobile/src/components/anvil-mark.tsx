import Svg, { G, Path, Rect } from 'react-native-svg';

// Same geometry as the web's src/ui/AnvilMark.tsx — keep the two in sync.
const ANVIL_D =
  'M84 268 Q126 244 168 244 L424 244 L424 296 L388 296 Q384 328 360 360 ' +
  'L360 380 Q378 408 424 412 L440 452 L128 452 L144 412 Q194 408 216 380 ' +
  'L216 360 Q192 328 188 296 L168 296 Q126 296 84 268 Z';

/** The Hypomone symbol: an anvil under a raised hammer, sparks between them. */
export function AnvilMark({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" fill={color} accessible={false}>
      <Path d={ANVIL_D} />
      <Path d="M210 244 L224 236 L178 196 Z" />
      <Path d="M226 248 L238 243 L216 186 Z" />
      <Path d="M242 245 L251 252 L264 192 Z" />
      <G transform="rotate(-34 235 170)">
        <Rect x={202} y={112} width={66} height={116} rx={10} />
        <Rect x={254} y={151} width={196} height={38} rx={17} />
      </G>
    </Svg>
  );
}
