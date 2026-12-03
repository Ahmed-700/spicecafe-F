// The "Spices Cafe" wordmark (chili as the "i") for the PDF menus.
// tone "dark": dark letters for light paper (Design 1); "light": white letters for the dark Design 2.
import { Defs, LinearGradient, Path, Stop, Svg } from "@react-pdf/renderer";
import { WORDMARK, WORDMARK_RATIO, WORDMARK_VIEWBOX } from "./wordmark-paths";

const TONES = {
  dark: { ink: "#1A1615", cafe: "#E23B36" },
  light: { ink: "#FFFFFF", cafe: "#FF5A4E" },
};

export function Wordmark({ height, tone }: { height: number; tone: keyof typeof TONES }) {
  const t = TONES[tone];
  return (
    <Svg viewBox={WORDMARK_VIEWBOX} width={height * WORDMARK_RATIO} height={height}>
      <Defs>
        <LinearGradient id="chili" x1="0.7" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor="#ff5a4e" />
          <Stop offset="1" stopColor="#e0352b" />
        </LinearGradient>
      </Defs>
      {WORDMARK.spices.map((d, i) => (
        <Path key={i} d={d} fill={t.ink} />
      ))}
      <Path d={WORDMARK.cafe} fill={t.cafe} />
      <Path d={WORDMARK.chiliBody} fill="url(#chili)" />
      <Path d={WORDMARK.chiliShine} fill="none" stroke="#ffb3ab" strokeWidth={5.29} strokeLinecap="round" opacity={0.6} />
      <Path d={WORDMARK.chiliCap} fill="#3cae5a" />
      <Path d={WORDMARK.chiliStem} fill="none" stroke="#3cae5a" strokeWidth={7.65} strokeLinecap="round" />
    </Svg>
  );
}

export const wordmarkWidth = (height: number) => height * WORDMARK_RATIO;
