// Design 3 ("Classic 18-page") of the printable menu, drawn with @react-pdf/renderer.
// Follows the cafe's own printed menu: one themed A4 page per category (burgundy
// boxes, the pasta hero, gold ornate frames with round price badges, the teal &
// brass rolls page, deal cards, pizza pages and new-launch posters), Cinzel
// headings, Montserrat text and a "SPICES Cafe" logo with the chili "i".
// Everything (dishes, prices, photos, sizes, deal hours) comes from the live menu.
// A page whose content doesn't fit simply continues on the next page in the same style.
/* eslint-disable jsx-a11y/alt-text -- react-pdf <Image> is a PDF image and has no alt prop */
import {
  Defs,
  Document,
  Font,
  Image,
  LinearGradient,
  Page,
  Path,
  RadialGradient,
  Rect,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import path from "node:path";
import type { MenuPdfInfo } from "../MenuPdf";
import type { PhotoBox, PhotoSet } from "../design-2/photos";
import { type D3AddOn, type D3Block, type D3Item, type D3Page, type D3Price, type D3Theme, rows, rs } from "./content";

type Style = NonNullable<React.ComponentProps<typeof View>["style"]>;

/* --------------------------------- fonts --------------------------------- */

let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  const f = (name: string) => path.join(process.cwd(), "assets", "fonts", name);
  Font.register({
    family: "Cinzel",
    fonts: [
      { src: f("cinzel-latin-600-normal.woff"), fontWeight: 600 },
      { src: f("cinzel-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "Mont",
    fonts: [500, 600, 700, 800, 900].map((w) => ({ src: f(`montserrat-latin-${w}-normal.woff`), fontWeight: w })),
  });
  Font.register({ family: "Vibes", src: f("great-vibes-latin-400-normal.woff") });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

/* --------------------------- colours and sizes --------------------------- */

const W = 595.28;
const H = 841.89;

const C = {
  gold: "#D4AF5A",
  goldBright: "#F0CF7B",
  goldMuted: "#A6853C",
  // gold at 20–55% over the dark backgrounds (the PDF has no see-through colours)
  gold20: "#3E3628",
  gold25: "#473E2B",
  gold35: "#5A4D31",
  gold45: "#6D5C37",
  gold55: "#7F6B3E",
  cream: "#F5EBD6",
  text: "#F4F1EA",
  muted: "#C8C0B0",
  burgundy: "#581523",
  burgundyBar: "#621A2A",
  chili: "#E02828",
  ink: "#141008",
  box: "#141417",
};

/** Photo sizes (PDF points); photos are cropped to exactly these boxes. */
const BOX = {
  b2col: { w: 148, h: 108 },
  b3: { w: 210, h: 122 },
  circle4: { w: 74, h: 74 },
  circle3: { w: 88, h: 88 },
  circle2: { w: 104, h: 104 },
  pastaHero: { w: W - 68, h: 205 },
  thumb: { w: 68, h: 58 },
  accent: { w: 140, h: 96 },
  roll: { w: 232, h: 215 },
  rollSmall: { w: 232, h: 112 },
  sandwich: { w: 243, h: 140 },
  platter: { w: 168, h: 132 },
  arc: { w: 250, h: 108 },
  dealThumb: { w: 112, h: 76 },
  dealWide: { w: 165, h: 106 },
  dealStack: { w: 185, h: 118 },
  family: { w: 168, h: 92 },
  launchCream: { w: 380, h: 270 },
  launchFire: { w: W - 48, h: 300 },
} satisfies Record<string, PhotoBox>;

/**
 * Photos: the document is laid out once to collect which photos are needed at
 * which size (recording), then the photos are loaded and it is drawn for real.
 */
export class PhotoPlan {
  recording = true;
  constructor(private set: PhotoSet) {}
  get(url: string | null, box: PhotoBox): string | null {
    if (this.recording) {
      this.set.want(url, box);
      return null;
    }
    return this.set.get(url, box);
  }
}

type Ctx = { info: MenuPdfInfo; photos: PhotoPlan };

const s = StyleSheet.create({
  page: { fontFamily: "Mont", color: C.text },
  center: { alignItems: "center" },
  row: { flexDirection: "row" },
  pageNo: { position: "absolute", top: 10, right: 14, fontSize: 7.5, fontWeight: 600, letterSpacing: 1 },
  // burgundy
  banner: { backgroundColor: C.burgundy, borderWidth: 1, borderColor: C.goldMuted, borderRadius: 6, paddingVertical: 7, paddingHorizontal: 14, marginTop: 9 },
  bannerText: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 18, letterSpacing: 1.5, color: C.cream, textAlign: "center" },
  bBox: { borderWidth: 1, borderColor: C.gold45, backgroundColor: "#161619", borderRadius: 4, marginTop: 11 },
  bHead: { backgroundColor: C.burgundyBar, borderBottomWidth: 1, borderBottomColor: C.gold35, paddingVertical: 5, paddingHorizontal: 12, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  bHeadText: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 13.5, letterSpacing: 1, color: C.cream },
  subTitle: { fontSize: 10.5, fontWeight: 700, color: C.goldBright, letterSpacing: 0.4, marginBottom: 4, textTransform: "uppercase" },
  descSm: { fontSize: 9.3, lineHeight: 1.4, color: C.muted, marginBottom: 7 },
  pricePair: { flexDirection: "row", borderTopWidth: 1, borderTopColor: C.gold25, paddingTop: 5 },
  priceLbl: { fontSize: 8, fontWeight: 600, color: C.muted, letterSpacing: 0.6, textTransform: "uppercase" },
  priceVal: { fontSize: 12, fontWeight: 700, color: C.cream },
  photoBox: { borderRadius: 6, borderWidth: 1.5, borderColor: C.goldMuted },
  miniCard: { borderWidth: 1, borderColor: "#76643B", borderRadius: 6, backgroundColor: "#0F0F12", paddingVertical: 8, paddingHorizontal: 6, alignItems: "center", justifyContent: "space-between" },
  miniTitle: { fontSize: 9.6, fontWeight: 700, color: C.goldBright, letterSpacing: 0.4, textAlign: "center", marginTop: 6, marginBottom: 3 },
  miniDesc: { fontSize: 8.2, lineHeight: 1.35, color: C.muted, textAlign: "center", marginBottom: 6 },
  miniPrice: { borderWidth: 1, borderColor: C.gold45, borderRadius: 3, paddingVertical: 3, paddingHorizontal: 6, backgroundColor: "#2A1219", alignSelf: "stretch" },
  miniPriceText: { fontSize: 8.4, fontWeight: 700, color: C.cream, textAlign: "center", lineHeight: 1.35 },
  strip: { borderWidth: 1, borderColor: C.goldMuted, backgroundColor: "#331219", paddingVertical: 5, paddingHorizontal: 12, borderRadius: 3, alignSelf: "flex-start" },
  stripText: { fontSize: 10.5, fontWeight: 700, color: C.cream, letterSpacing: 0.5 },
  // ornate
  ribbon: { alignSelf: "center", alignItems: "center", minWidth: 280, paddingVertical: 7, paddingHorizontal: 26, backgroundColor: "#151518", borderWidth: 1.5, borderColor: C.gold, borderRadius: 6, marginTop: 8, marginBottom: 6 },
  ribbonTitle: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 19, color: C.goldBright, letterSpacing: 1.4, textAlign: "center" },
  ribbonSub: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 12, color: C.cream, letterSpacing: 2, textAlign: "center" },
  oRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  oTitle: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 13.5, color: C.cream, letterSpacing: 0.6 },
  oDesc: { fontSize: 9.4, lineHeight: 1.38, color: C.muted, marginTop: 2 },
  circle: { borderWidth: 2, borderColor: C.gold, backgroundColor: "#1F1A12", alignItems: "center", justifyContent: "center" },
  circleRs: { fontSize: 7.5, fontWeight: 700, color: C.goldBright, letterSpacing: 0.5 },
  thumb: { width: BOX.thumb.w, height: BOX.thumb.h, borderRadius: 6, borderWidth: 1.5, borderColor: C.gold, marginRight: 12 },
  // shared footers
  fCall: { fontSize: 9, fontWeight: 700, letterSpacing: 1, color: C.cream, textAlign: "center" },
  fPhones: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 15.5, color: C.goldBright, letterSpacing: 1, textAlign: "center", marginVertical: 2 },
  fAddr: { fontSize: 8, color: C.muted, letterSpacing: 0.4, textAlign: "center" },
  // deals
  dealCard: { borderWidth: 1.5, borderColor: C.goldMuted, borderRadius: 8, backgroundColor: "#101013", paddingVertical: 10, paddingHorizontal: 12, justifyContent: "space-between" },
  dealTitle: { fontSize: 13.5, fontWeight: 800, color: C.goldBright, letterSpacing: 0.4, marginBottom: 4, textTransform: "uppercase" },
  dealItems: { fontSize: 9.2, lineHeight: 1.42, color: C.cream, fontWeight: 600, textTransform: "uppercase" },
  dealPrice: { fontSize: 19, fontWeight: 800, color: C.goldBright, letterSpacing: 0.5 },
  hours: { fontSize: 8, fontWeight: 700, color: "#FF6A5A", letterSpacing: 0.6, marginBottom: 3, textTransform: "uppercase" },
});

/* ------------------------------ small pieces ----------------------------- */

const pad2 = (n: number) => String(n).padStart(2, "0");
const upper = (t: string) => t.toUpperCase();
const amount = (n: number) => n.toLocaleString("en-US");

/** "5 PCS RS 300" / "RS 300" */
const priceText = (p: D3Price) => `${p.label ? `${upper(p.label)} ` : ""}${rs(p.value)}`;

/** Heading for a block: the subtitle when it names the same thing ("Curated Fries Collection"), else the name. */
export function headline(block: D3Block): { title: string; sub: string | null } {
  const last = block.title.trim().split(/\s+/).pop()!.toLowerCase().replace(/(es|s)$/, "");
  if (block.subtitle && block.subtitle.toLowerCase().includes(last)) return { title: block.subtitle, sub: null };
  return { title: block.title, sub: block.subtitle };
}

function Chili({ width = 18 }: { width?: number }) {
  return (
    <Svg viewBox="0 0 24 36" width={width} height={width * 1.5}>
      <Path d="M13 4 C14 1, 17 1, 18 3" stroke="#4DA338" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Path d="M12 6 C17 6, 19 14, 15 24 C12 31, 6 34, 4 33 C7 29, 9 22, 8 15 C7 9, 9 6, 12 6 Z" fill="#E22323" />
      <Path d="M12 9 C14 11, 14 17, 11 24" stroke="#FF7A7A" strokeWidth={1.3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** "SPICES Cafe" logo with the chili as the "i" (the cafe's own logo). */
function Logo({ size = 28, tone = "light", frame }: { size?: number; tone?: "light" | "dark" | "gold"; frame?: "box" | "plaque" }) {
  const color = tone === "dark" ? "#111111" : tone === "gold" ? C.goldBright : "#FFFFFF";
  const word: Style = { fontFamily: "Mont", fontWeight: 800, fontSize: size, letterSpacing: 1, color };
  const mark = (
    <View style={{ alignItems: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={word}>SP</Text>
        <View style={{ marginHorizontal: -0.5, marginBottom: size * 0.06 }}>
          <Chili width={size * 0.62} />
        </View>
        <Text style={word}>CES</Text>
      </View>
      <Text style={{ fontFamily: "Vibes", fontSize: size * 0.86, color: "#E02828", marginTop: -size * 0.5, marginLeft: size * 1.4 }}>Cafe</Text>
    </View>
  );
  if (frame === "box")
    return (
      <View style={{ alignSelf: "center", backgroundColor: "#141416", borderWidth: 1, borderColor: C.gold45, borderRadius: 8, paddingTop: 7, paddingBottom: 4, paddingHorizontal: 20 }}>
        {mark}
      </View>
    );
  if (frame === "plaque")
    return (
      <View style={{ alignSelf: "center", backgroundColor: "#C9A45E", borderWidth: 2, borderColor: "#F6E1A4", borderRadius: 10, paddingTop: 7, paddingBottom: 4, paddingHorizontal: 24 }}>
        {mark}
      </View>
    );
  return <View style={{ alignSelf: "center" }}>{mark}</View>;
}

/** Small marks after a dish name: chili for spicy, "NEW" for new dishes. */
function Marks({ item, chili = 8 }: { item: D3Item; chili?: number }) {
  if (!item.spicy && !item.isNew) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 5 }}>
      {item.spicy && <Chili width={chili} />}
      {item.isNew && (
        <Text style={{ fontSize: 6.5, fontWeight: 800, color: "#FFFFFF", backgroundColor: C.chili, paddingVertical: 1.5, paddingHorizontal: 4, borderRadius: 2, marginLeft: item.spicy ? 4 : 0, letterSpacing: 0.6 }}>
          NEW
        </Text>
      )}
    </View>
  );
}

function Name({ item, style, center, chili }: { item: D3Item; style: Style; center?: boolean; chili?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: center ? "center" : "flex-start" }}>
      <Text style={[style, { flexShrink: 1 }]}>{item.name}</Text>
      <Marks item={item} chili={chili} />
    </View>
  );
}

function Photo({ src, box, style }: { src: string | null; box: PhotoBox; style?: Style }) {
  if (!src) return null;
  return <Image src={src} style={[{ width: box.w, height: box.h, flexShrink: 0 }, style ?? {}]} />;
}

/* ------------------------------ backgrounds ------------------------------ */

type Grad = { kind: "linear"; x1: number; y1: number; x2: number; y2: number; stops: [number, string][] } | { kind: "radial"; cx: number; cy: number; r: number; stops: [number, string][] };

const BG: Record<string, Grad> = {
  burgundy: { kind: "radial", cx: 0.5, cy: 0.2, r: 0.85, stops: [[0, "#26252A"], [0.75, "#151518"], [1, "#151518"]] },
  pasta: { kind: "linear", x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, "#1B130E"], [0.52, "#0D0C0C"], [1, "#09090A"]] },
  ornate: { kind: "linear", x1: 0, y1: 0, x2: 1, y2: 0.75, stops: [[0, "#1B1D20"], [0.48, "#171618"], [1, "#2D1B12"]] },
  rolls: { kind: "radial", cx: 0.5, cy: 0.35, r: 0.8, stops: [[0, "#123A44"], [0.75, "#0A2027"], [1, "#07151A"]] },
  sandwich: { kind: "radial", cx: 0.5, cy: 0.45, r: 0.8, stops: [[0, "#1E1C1F"], [0.85, "#111013"], [1, "#111013"]] },
  platters: { kind: "linear", x1: 0, y1: 0, x2: 1, y2: 0, stops: [[0, "#0D0D0F"], [0.14, "#1D1E22"], [0.86, "#1D1E22"], [1, "#0D0D0F"]] },
  pizzaTrad: { kind: "radial", cx: 0.5, cy: 0.5, r: 0.8, stops: [[0, "#1B222A"], [0.85, "#0E1116"], [1, "#0E1116"]] },
  pizzaSig: { kind: "radial", cx: 0.5, cy: 0.4, r: 0.8, stops: [[0, "#241E1C"], [0.85, "#121010"], [1, "#121010"]] },
  deals: { kind: "radial", cx: 0.5, cy: 0.25, r: 0.85, stops: [[0, "#232429"], [0.85, "#121215"], [1, "#121215"]] },
  cream: { kind: "linear", x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, "#3C1E0E"], [1, "#241108"]] },
  fire: { kind: "radial", cx: 0.5, cy: 0.42, r: 0.75, stops: [[0, "#D47934"], [0.52, "#8C3712"], [1, "#290E06"]] },
};

function Background({ id, grad }: { id: string; grad: Grad }) {
  const stops = grad.stops.map(([o, c], k) => <Stop key={k} offset={o} stopColor={c} />);
  return (
    <Svg width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }} fixed>
      <Defs>
        {grad.kind === "linear" ? (
          <LinearGradient id={id} x1={grad.x1} y1={grad.y1} x2={grad.x2} y2={grad.y2}>
            {stops}
          </LinearGradient>
        ) : (
          <RadialGradient id={id} cx={grad.cx} cy={grad.cy} r={grad.r} fx={grad.cx} fy={grad.cy}>
            {stops}
          </RadialGradient>
        )}
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill={`url(#${id})`} />
    </Svg>
  );
}

/** Thin gold double frame (ornate pages). */
function OrnateFrame({ inset = 12 }: { inset?: number }) {
  return (
    <>
      <View fixed style={{ position: "absolute", top: inset, left: inset, right: inset, bottom: inset, borderWidth: 1.5, borderColor: C.goldMuted }} />
      <View fixed style={{ position: "absolute", top: inset + 4, left: inset + 4, right: inset + 4, bottom: inset + 4, borderWidth: 0.8, borderColor: C.gold35 }} />
    </>
  );
}

/* --------------------------------- sheet --------------------------------- */

type SheetProps = {
  page: D3Page;
  bg: string;
  base: string;
  padTop: number;
  padX: number;
  /** space kept free at the bottom for the footer */
  padBottom: number;
  numColor?: string;
  decor?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** One themed page (continues on more pages in the same style if needed). */
function Sheet({ page, bg, base, padTop, padX, padBottom, numColor = C.gold55, decor, footer, children }: SheetProps) {
  return (
    <Page size="A4" style={[s.page, { backgroundColor: base, paddingTop: padTop, paddingBottom: padBottom, paddingHorizontal: padX }]}>
      <Background id={`bg-${page.key}`} grad={BG[bg]} />
      {decor}
      <Text style={[s.pageNo, { color: numColor }]} fixed render={({ pageNumber, totalPages }) => `${pad2(pageNumber)} / ${pad2(totalPages)}`} />
      {children}
      {footer}
    </Page>
  );
}

/** A footer pinned to the bottom of every page of the sheet. */
function Foot({ height, bottom, padX, children, style }: { height: number; bottom: number; padX: number; children: React.ReactNode; style?: Style }) {
  return (
    <View fixed style={[{ position: "absolute", left: padX, width: W - padX * 2, top: H - bottom - height, height, justifyContent: "center" }, style ?? {}]}>
      {children}
    </View>
  );
}

const footSpace = (height: number, bottom: number, gap = 8) => height + bottom + gap;

/** The stretchy middle of a page: content sits in the middle of the free space. */
function Body({ children, justify = "center" }: { children: React.ReactNode; justify?: "center" | "space-evenly" | "flex-start" }) {
  return <View style={{ flexGrow: 1, justifyContent: justify }}>{children}</View>;
}

function contact(info: MenuPdfInfo) {
  return {
    phones: info.phones.slice(0, 2).join("  |  "),
    phonesComma: info.phones.slice(0, 2).join(", "),
    allPhones: info.phones.join("  •  "),
    address: upper(info.addressLines.join(" ")),
  };
}

function OrnateFooter({ info, padX, label = "CALL NOW FOR ORDERS" }: { info: MenuPdfInfo; padX: number; label?: string }) {
  const c = contact(info);
  return (
    <Foot height={44} bottom={20} padX={padX} style={{ borderTopWidth: 1, borderTopColor: C.gold45, paddingTop: 5 }}>
      <Text style={s.fCall}>{label}</Text>
      <Text style={s.fPhones}>{c.phones}</Text>
      <Text style={s.fAddr}>{`VISIT US: SPICES CAFE, ${c.address}`}</Text>
    </Foot>
  );
}
const ORNATE_FOOT = footSpace(44, 20);

/* ---------------------------- price badges ------------------------------- */

function Circle({ top, value, size = 54 }: { top: string; value: number; size?: number }) {
  const big = value >= 1000;
  return (
    <View style={[s.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[s.circleRs, size < 50 ? { fontSize: 6.5 } : {}]}>{top}</Text>
      <Text style={{ fontSize: big ? size * 0.23 : size * 0.29, fontWeight: 800, color: C.cream }}>{amount(value)}</Text>
    </View>
  );
}

/** Round price badges for an item: one, DINE/TAKE pair, or one per size (up to 3). */
function PriceCircles({ prices }: { prices: D3Price[] }) {
  const dine = prices.length === 1 && prices[0].dineIn != null;
  if (prices.length === 1 && !dine) return <Circle top={prices[0].label ? upper(prices[0].label) : "RS"} value={prices[0].value} />;
  if (dine)
    return (
      <View style={s.row}>
        <Circle top="DINE IN" value={prices[0].dineIn!} size={48} />
        <View style={{ width: 6 }} />
        <Circle top="TAKE" value={prices[0].value} size={48} />
      </View>
    );
  if (prices.length <= 3)
    return (
      <View style={s.row}>
        {prices.map((p, k) => (
          <View key={k} style={{ marginLeft: k ? 6 : 0 }}>
            <Circle top={upper(p.label ?? "RS")} value={p.value} size={48} />
          </View>
        ))}
      </View>
    );
  return (
    <View style={{ alignItems: "flex-end" }}>
      {rows(prices, 2).map((pair, k) => (
        <Text key={k} style={{ fontSize: 10.5, fontWeight: 800, color: C.goldBright, lineHeight: 1.45 }}>
          {pair.map((p) => `${upper(p.label ?? "")}: ${rs(p.value)}`).join("  |  ")}
        </Text>
      ))}
    </View>
  );
}

/* ================================ THEMES ================================= */

/* ---------------- burgundy (appetizers, fries): numbered boxes ----------- */

function BurgundyPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 24;
  const cw = W - padX * 2;
  const inner = cw - 2 - 20;
  const c = contact(ctx.info);
  const groups = page.main.groups;
  const { title } = headline(page.main);
  const footer = (
    <Foot height={34} bottom={16} padX={padX} style={{ borderTopWidth: 1, borderTopColor: C.goldMuted, paddingTop: 6, flexDirection: "row", alignItems: "center" }}>
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 12.5, color: C.goldBright, letterSpacing: 1 }}>SPICES CAFE</Text>
      <Text style={{ flexGrow: 1, flexShrink: 1, marginHorizontal: 12, paddingHorizontal: 10, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.gold35, fontSize: 7.8, lineHeight: 1.35, color: C.muted }}>
        {`ADDRESS: ${c.address}`}
      </Text>
      <Text style={{ fontSize: 8.2, fontWeight: 600, lineHeight: 1.35, color: C.cream, textAlign: "right" }}>{`FOR BOOKING & ORDERS:\n${c.phonesComma}`}</Text>
    </Foot>
  );
  const decor = <View fixed style={{ position: "absolute", top: 10, left: 10, right: 10, bottom: 10, borderWidth: 1, borderColor: "#3B3426" }} />;

  const pricePair = (item: D3Item, big = false) => (
    <View style={s.pricePair}>
      {item.prices.map((p, k) => (
        <View key={k} style={{ marginRight: big ? 24 : 14 }}>
          <Text style={s.priceLbl}>{p.label ?? "PRICE"}</Text>
          <Text style={[s.priceVal, big ? { fontSize: 14 } : {}]}>{rs(p.value)}</Text>
        </View>
      ))}
    </View>
  );

  const sideW = inner - BOX.b2col.w - 12; // text beside the photo
  const groupBody = (items: D3Item[], k: number) => {
    const last = k === groups.length - 1 && groups.length > 1;
    const multi = items.every((i) => i.prices.length > 1);
    // one dish, last box: photo on the left with a price strip
    if (items.length === 1 && last) {
      const item = items[0];
      return (
        <View style={[s.row, { padding: 10, alignItems: "center" }]}>
          <Photo src={ctx.photos.get(item.photo, BOX.b3)} box={BOX.b3} style={[s.photoBox, { marginRight: 14 }]} />
          <View style={{ width: inner - BOX.b3.w - 14 }}>
            <Text style={s.subTitle}>Description:</Text>
            {item.desc && <Text style={[s.descSm, { fontSize: 10, color: C.cream }]}>{item.desc}</Text>}
            <View style={s.strip}>
              <Text style={s.stripText}>{item.prices.map(priceText).join("  |  ")}</Text>
            </View>
          </View>
        </View>
      );
    }
    // one dish, or two dishes with sizes: text columns with the photo on the right
    if (items.length === 1 || (items.length === 2 && multi)) {
      const photo = ctx.photos.get(items[0].photo, BOX.b2col);
      return (
        <View style={[s.row, { padding: 10, alignItems: "center" }]}>
          <View style={[s.row, { width: sideW, marginRight: 12 }]}>
            {items.map((item, j) => (
              <View key={j} style={{ width: (sideW - 12 * (items.length - 1)) / items.length, marginRight: j < items.length - 1 ? 12 : 0 }}>
                {items.length > 1 && <Text style={s.subTitle}>{`${String.fromCharCode(65 + j)}. ${item.name}`}</Text>}
                {item.desc && <Text style={[s.descSm, items.length === 1 ? { fontSize: 10, color: C.cream } : {}]}>{item.desc}</Text>}
                {pricePair(item, items.length === 1)}
              </View>
            ))}
          </View>
          <Photo src={photo} box={BOX.b2col} style={s.photoBox} />
        </View>
      );
    }
    // several dishes: round photo cards
    const cols = Math.min(4, items.length);
    const box = cols >= 4 ? BOX.circle4 : cols === 3 ? BOX.circle3 : BOX.circle2;
    const cardW = (inner - (cols - 1) * 8) / cols;
    return (
      <View style={{ padding: 10 }}>
        {rows(items, cols).map((row, r) => (
          <View key={r} style={[s.row, { alignItems: "stretch", marginTop: r ? 8 : 0 }]} wrap={false}>
            {row.map((item, j) => {
              const photo = ctx.photos.get(item.photo, box);
              const letter = String.fromCharCode(65 + r * cols + j);
              return (
                <View key={j} style={[s.miniCard, { width: cardW, marginRight: j < row.length - 1 ? 8 : 0 }]}>
                  <View style={{ alignItems: "center" }}>
                    {photo && <Image src={photo} style={{ width: box.w, height: box.h, borderRadius: box.w / 2, borderWidth: 2, borderColor: C.gold }} />}
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 3 }}>
                      <Text style={[s.miniTitle, { marginTop: 0, marginBottom: 0 }, cols <= 2 ? { fontSize: 12.5 } : {}]}>
                        {cols >= 3 ? `${letter}. ${upper(item.name)}` : `${letter}. ${item.name}`}
                      </Text>
                      <Marks item={item} chili={7} />
                    </View>
                    {item.desc && <Text style={[s.miniDesc, cols <= 2 ? { fontSize: 9.2 } : {}]}>{item.desc}</Text>}
                  </View>
                  <View style={[s.miniPrice, cols <= 2 ? { alignSelf: "center", paddingHorizontal: 20 } : {}]}>
                    <Text style={[s.miniPriceText, cols <= 2 ? { fontSize: 12.5 } : {}]}>{item.prices.map(priceText).join("\n")}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <Sheet page={page} bg="burgundy" base="#151518" padTop={18} padX={padX} padBottom={footSpace(34, 16)} decor={decor} footer={footer}>
      <Logo frame="box" size={24} />
      <View style={s.banner}>
        <Text style={s.bannerText}>{upper(title)}</Text>
      </View>
      <Body justify="space-evenly">
        {groups.map((g, k) => (
          <View key={k} style={s.bBox} wrap={false}>
            <View style={s.bHead}>
              <Text style={s.bHeadText}>{`${k + 1}. ${upper(g.title ?? page.main.title)}`}</Text>
            </View>
            {groupBody(g.items, k)}
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ---------------------- pasta: big photo + name list --------------------- */

function PastaPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 34;
  const c = contact(ctx.info);
  const items = page.main.items;
  const many = items.length > 6;
  const heroBox = many ? { ...BOX.pastaHero, h: 150 } : BOX.pastaHero;
  const hero = ctx.photos.get(page.main.photo, heroBox);
  const footer = (
    <Foot height={62} bottom={18} padX={padX} style={{ alignItems: "center" }}>
      <Text style={{ backgroundColor: "#FFFFFF", color: C.ink, fontSize: 8.5, fontWeight: 800, letterSpacing: 1, paddingVertical: 2, paddingHorizontal: 12, borderRadius: 8, marginBottom: 3 }}>CALL FOR ORDERS</Text>
      <View style={{ backgroundColor: "#E2BF6A", borderRadius: 20, paddingVertical: 7, paddingHorizontal: 22 }}>
        <Text style={{ fontSize: 14, fontWeight: 800, color: C.ink, letterSpacing: 0.6 }}>{c.phones}</Text>
      </View>
      <Text style={{ fontSize: 8.5, color: C.cream, marginTop: 6, textAlign: "center" }}>
        <Text style={{ color: C.goldBright, fontWeight: 700, letterSpacing: 0.8 }}>VISIT US: </Text>
        {`SPICES CAFE, ${c.address}`}
      </Text>
    </Foot>
  );
  return (
    <Sheet page={page} bg="pasta" base="#0D0C0C" padTop={18} padX={padX} padBottom={footSpace(62, 18)} footer={footer}>
      <Logo size={26} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: page.main.title.length > 10 ? 28 : 36, letterSpacing: 5, color: C.cream, textAlign: "center", marginTop: 4, marginBottom: 8 }}>
        {upper(page.main.title)}
      </Text>
      {hero && <Image src={hero} style={{ width: heroBox.w, height: heroBox.h, borderRadius: 14, borderWidth: 2, borderColor: C.gold55 }} />}
      {page.main.description && <Text style={{ fontSize: 9, color: C.muted, textAlign: "center", marginTop: 8 }}>{page.main.description}</Text>}
      <Body>
        {items.map((item, k) => (
          <View key={k} wrap={false} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexGrow: 1, maxHeight: many ? 46 : 62, paddingVertical: many ? 5 : 7, borderBottomWidth: k < items.length - 1 ? 1 : 0, borderBottomColor: C.gold25, borderBottomStyle: "dashed" }}>
            <View style={{ flexGrow: 1, flexShrink: 1, paddingRight: 10 }}>
              <Name item={item} style={{ fontSize: many ? 13 : 16.5, fontWeight: 800, color: "#F3D58D", letterSpacing: 0.6, textTransform: "uppercase" }} chili={9} />
              {item.desc && <Text style={{ fontSize: 8.5, color: C.muted, marginTop: 2 }}>{item.desc}</Text>}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              {item.prices.map((p, j) => (
                <Text key={j} style={{ fontSize: many ? 11 : 13, fontWeight: 700, color: C.cream }}>
                  {p.label && <Text style={{ color: C.goldBright }}>{`${upper(p.label)}   `}</Text>}
                  {rs(p.value)}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ------------- ornate: gold frame, round price badges (rolls, burgers, extras) ------------- */

function Ribbon({ title, sub, small }: { title: string; sub?: string | null; small?: boolean }) {
  return (
    <View style={[s.ribbon, small ? { minWidth: 200, paddingVertical: 5, marginTop: 12 } : {}]}>
      <Text style={[s.ribbonTitle, small ? { fontSize: 15 } : {}]}>{upper(title)}</Text>
      {sub && <Text style={s.ribbonSub}>{upper(sub)}</Text>}
    </View>
  );
}

function AddOnRow({ addOn, last }: { addOn: D3AddOn; last: boolean }) {
  return (
    <View wrap={false} style={[s.oRow, { flexGrow: 1, maxHeight: 96, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.gold25 }]}>
      <View style={{ width: W - 56 - circlesWidth(addOn.prices) - 10 }}>
        <Text style={s.oTitle}>{upper(addOn.name)}</Text>
        {addOn.prices.length > 1 && <Text style={[s.oDesc, { color: C.cream }]}>{addOn.prices.map((p) => p.label).join("  •  ")}</Text>}
      </View>
      <PriceCircles prices={addOn.prices} />
    </View>
  );
}

/** width of the round price badges for an item */
function circlesWidth(prices: D3Price[]) {
  if (prices.length === 1) return prices[0].dineIn != null ? 102 : 54;
  if (prices.length <= 3) return prices.length * 48 + (prices.length - 1) * 6;
  return 190;
}

function OrnatePage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 28;
  const cw = W - padX * 2;
  const items = page.main.items;
  const thumbs = page.key === "burgers" || page.theme === "ornate" && !["paratha-rolls", "shawarma", "extras"].includes(page.key) && items.every((i) => i.photo);
  const seal = page.addOns.find((a) => a.prices.length === 1 && !a.prices[0].label);
  const extraRows = page.key === "extras" ? page.addOns : [];
  const accent = !thumbs && !page.guests.length && !extraRows.length ? ctx.photos.get(page.main.photo, BOX.accent) : null;
  const dense = items.length + extraRows.length > 6;
  return (
    <Sheet page={page} bg="ornate" base="#171618" padTop={24} padX={padX} padBottom={ORNATE_FOOT} decor={<OrnateFrame />} footer={<OrnateFooter info={ctx.info} padX={padX} />}>
      {seal && page.key !== "extras" && (
        <View style={{ position: "absolute", top: 34, left: 36, width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: C.gold, backgroundColor: "#141210", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 6.8, fontWeight: 700, color: C.cream, textAlign: "center", lineHeight: 1.15 }}>{`${upper(seal.name).split(/\s+/).join("\n")}\nADD-ON`}</Text>
          <Text style={{ fontSize: 9.5, fontWeight: 800, color: C.goldBright, marginTop: 1 }}>{rs(seal.prices[0].value)}</Text>
        </View>
      )}
      <Logo size={26} />
      <Ribbon title={page.main.title} sub={/section$/i.test(page.main.title) ? null : "Section"} />
      <Body>
        {extraRows.map((a, k) => (
          <AddOnRow key={`a${k}`} addOn={a} last={false} />
        ))}
        {items.map((item, k) => {
          const dine = item.prices.length === 1 && item.prices[0].dineIn != null;
          return (
            <View key={k} wrap={false} style={[s.oRow, dense ? { paddingVertical: 6 } : {}, { flexGrow: 1, maxHeight: 96, borderBottomWidth: k < items.length - 1 ? 1 : 0, borderBottomColor: C.gold25 }]}>
              <View style={{ flexDirection: "row", alignItems: "center", width: cw - circlesWidth(item.prices) - 10 }}>
                {thumbs && <Photo src={ctx.photos.get(item.photo, BOX.thumb)} box={BOX.thumb} style={s.thumb} />}
                <View style={{ width: cw - circlesWidth(item.prices) - 10 - (thumbs ? BOX.thumb.w + 12 : 0) }}>
                  <Name item={item} style={s.oTitle} chili={8} />
                  {item.desc && <Text style={s.oDesc}>{item.desc}</Text>}
                  {dine && (
                    <Text style={{ fontSize: 8.4, fontWeight: 700, color: C.goldBright, marginTop: 2 }}>
                      {`DINE IN: ${rs(item.prices[0].dineIn!)}  |  TAKE AWAY & DELIVERY: ${rs(item.prices[0].value)}`}
                    </Text>
                  )}
                </View>
              </View>
              <PriceCircles prices={item.prices} />
            </View>
          );
        })}
        {page.guests.map((g) => (
          <View key={g.slug}>
            <Ribbon title={g.title} small />
            {rows(g.items, 2).map((pair, r) => (
              <View key={r} style={[s.row, { marginTop: 4 }]} wrap={false}>
                {pair.map((item, j) => (
                  <View key={j} style={{ width: (cw - 18) / 2, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginRight: j === 0 ? 18 : 0, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.gold20 }}>
                    <Name item={item} style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 11, color: C.cream }} />
                    <Text style={{ fontSize: 11, fontWeight: 800, color: C.goldBright }}>{item.prices.map((p) => rs(p.value)).join(" / ")}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
        {accent && <Image src={accent} style={{ width: BOX.accent.w, height: BOX.accent.h, borderRadius: 10, borderWidth: 1.5, borderColor: C.gold, alignSelf: "flex-end", marginTop: 6 }} />}
      </Body>
    </Sheet>
  );
}

/* ------------------- rolls: teal & brass framed photo cards -------------- */

function RollsPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 30;
  const c = contact(ctx.info);
  const items = page.main.items;
  const box = items.length > 2 ? BOX.rollSmall : BOX.roll;
  const cardW = (W - padX * 2 - 18) / 2;
  const footer = (
    <Foot height={72} bottom={22} padX={padX} style={{ alignItems: "center" }}>
      <View style={{ backgroundColor: "#7F5838", borderWidth: 2, borderColor: "#D7B56D", borderRadius: 8, paddingVertical: 5, paddingHorizontal: 28, alignItems: "center", marginBottom: 6 }}>
        <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 15, color: C.cream, letterSpacing: 2 }}>ORDER NOW</Text>
        <Text style={{ fontSize: 13, fontWeight: 700, color: "#FFF6E0", letterSpacing: 0.8 }}>{c.phones}</Text>
      </View>
      <View style={{ alignSelf: "stretch", backgroundColor: "#C9A45E", borderRadius: 4, paddingVertical: 5, paddingHorizontal: 14 }}>
        <Text style={{ fontSize: 8.5, fontWeight: 700, color: "#18130A", textAlign: "center", letterSpacing: 0.5 }}>{`VISIT US AT: SPICES CAFE, ${c.address}`}</Text>
      </View>
    </Foot>
  );
  const decor = (
    <>
      <View fixed style={{ position: "absolute", top: 12, left: 12, right: 12, bottom: 12, borderWidth: 3, borderColor: "#9C7A3C" }} />
      <View fixed style={{ position: "absolute", top: 15, left: 15, right: 15, bottom: 15, borderWidth: 1.5, borderColor: "#D7B76E" }} />
    </>
  );
  const title = /section$/i.test(page.main.title) ? page.main.title : `${page.main.title} Section`;
  return (
    <Sheet page={page} bg="rolls" base="#0A2027" padTop={26} padX={padX} padBottom={footSpace(72, 22)} numColor="#D7B76E" decor={decor} footer={footer}>
      <Logo frame="plaque" tone="dark" size={26} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 19, color: C.cream, letterSpacing: 1.5, textAlign: "center", marginTop: 10, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: C.gold45 }}>
        {upper(title)}
      </Text>
      <Body>
        {rows(items, 2).map((pair, r) => (
          <View key={r} style={[s.row, { justifyContent: "center", marginTop: r ? 14 : 0 }]} wrap={false}>
            {pair.map((item, j) => (
              <View key={j} style={{ width: cardW, alignItems: "center", marginRight: j === 0 && pair.length > 1 ? 18 : 0 }}>
                <Name item={item} center style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 14, color: C.goldBright, letterSpacing: 0.8, textTransform: "uppercase" }} />
                <View style={{ width: "100%", backgroundColor: "#E6D7B9", borderWidth: 3, borderColor: "#A88644", borderRadius: 4, padding: 8, alignItems: "center", marginTop: 6 }}>
                  <Photo src={ctx.photos.get(item.photo, box)} box={box} style={{ borderWidth: 1, borderColor: "#8A6C31" }} />
                  {item.serving && <Text style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 0.8, color: "#2B2113", marginTop: 7 }}>{upper(item.serving)}</Text>}
                  <View style={{ backgroundColor: "#C39A52", borderWidth: 1.5, borderColor: "#5C4314", borderRadius: 4, paddingVertical: 3, paddingHorizontal: 18, marginTop: 6 }}>
                    <Text style={{ fontSize: 16, fontWeight: 800, color: "#1A1308" }}>{item.prices.map((p) => `${p.label && item.prices.length > 1 ? `${p.label} ` : ""}Rs ${amount(p.value)}`).join(" / ")}</Text>
                  </View>
                </View>
                {item.desc && (
                  <View style={{ width: "92%", backgroundColor: "#D8C7A3", borderWidth: 1, borderTopWidth: 0, borderColor: "#8C6F38", padding: 9 }}>
                    <Text style={{ fontSize: 9.2, lineHeight: 1.45, color: "#231C11", textAlign: "center", fontWeight: 500 }}>{item.desc}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* --------------------------- sandwich: 2 × 2 cards ----------------------- */

function SandwichPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 26;
  const c = contact(ctx.info);
  const items = page.main.items;
  const cardW = (W - padX * 2 - 12) / 2;
  const { title } = headline(page.main);
  const footer = (
    <Foot height={30} bottom={20} padX={padX} style={{ backgroundColor: "#6E161E", borderWidth: 1, borderColor: C.goldMuted, borderRadius: 6, paddingHorizontal: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={{ fontSize: 9, color: C.cream }}>
        <Text style={{ color: C.goldBright, fontWeight: 700 }}>ORDER NOW: </Text>
        {c.phones}
      </Text>
      <Text style={{ fontSize: 7.4, color: C.cream, textAlign: "right", maxWidth: 230, lineHeight: 1.3 }}>{`SPICES CAFE, ${c.address}`}</Text>
    </Foot>
  );
  const card = (item: D3Item, k: number) => {
    const photo = <Photo src={ctx.photos.get(item.photo, BOX.sandwich)} box={BOX.sandwich} style={{ borderRadius: 6, borderWidth: 1, borderColor: C.gold35 }} />;
    const words = (
      <View style={{ alignItems: "center", marginVertical: 5 }}>
        <Name item={item} center style={{ fontSize: 13.5, fontWeight: 800, color: C.goldBright, letterSpacing: 0.4, textTransform: "uppercase", textAlign: "center" }} />
        {(item.tagline || item.desc) && <Text style={{ fontSize: 9, color: C.muted, textAlign: "center", marginTop: 2 }}>{item.tagline ?? item.desc}</Text>}
      </View>
    );
    const price = <Text style={{ fontSize: 15, fontWeight: 800, color: C.cream, marginTop: 3 }}>{item.prices.map((p) => `${p.label ? `${p.label} ` : ""}Rs. ${amount(p.value)}/-`).join("  ")}</Text>;
    return (
      <View style={{ width: cardW, borderWidth: 1.5, borderColor: C.goldMuted, borderRadius: 10, backgroundColor: "#121114", padding: 10, alignItems: "center", justifyContent: "space-between" }}>
        {k % 2 === 0 ? (
          <>
            {photo}
            {words}
            {price}
          </>
        ) : (
          <>
            {words}
            {photo}
            {price}
          </>
        )}
      </View>
    );
  };
  return (
    <Sheet page={page} bg="sandwich" base="#111013" padTop={22} padX={padX} padBottom={footSpace(30, 20)} decor={<OrnateFrame />} footer={footer}>
      <Logo size={26} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 19, color: C.cream, letterSpacing: 1.4, textAlign: "center", marginTop: 4 }}>{upper(title)}</Text>
      <Body>
        {rows(items, 2).map((pair, r) => (
          <View key={r} style={[s.row, { alignItems: "stretch", justifyContent: "center", marginTop: r ? 12 : 0 }]} wrap={false}>
            {pair.map((item, j) => (
              <View key={j} style={{ marginRight: j === 0 && pair.length > 1 ? 12 : 0, flexDirection: "row" }}>
                {card(item, r * 2 + j)}
              </View>
            ))}
          </View>
        ))}
        {page.main.description && (
          <View wrap={false} style={{ marginTop: 14, backgroundColor: "#DDCBA6", borderWidth: 2, borderColor: "#9B7A3C", borderRadius: 6, paddingVertical: 8, paddingHorizontal: 14 }}>
            <Text style={{ fontSize: 9, fontWeight: 800, color: "#3D2410", letterSpacing: 0.5, marginBottom: 3 }}>COLLECTION DETAILS:</Text>
            <Text style={{ fontSize: 8.8, lineHeight: 1.4, color: "#231B0F" }}>{page.main.description}</Text>
          </View>
        )}
      </Body>
    </Sheet>
  );
}

/* ---------------------- platters: photo rows + gold pill ----------------- */

function PlattersPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 38;
  const c = contact(ctx.info);
  const footer = (
    <Foot height={52} bottom={20} padX={padX} style={{ borderWidth: 1.5, borderColor: C.goldMuted, borderRadius: 8, backgroundColor: "#0E0E11", alignItems: "center" }}>
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 12, color: C.goldBright, letterSpacing: 1 }}>CALL NOW FOR ORDERS</Text>
      <Text style={{ fontSize: 14, fontWeight: 800, color: C.cream, marginVertical: 1 }}>{c.phones}</Text>
      <Text style={{ fontSize: 8, color: C.muted }}>{`VISIT US: SPICES CAFE, ${c.address}`}</Text>
    </Foot>
  );
  return (
    <Sheet page={page} bg="platters" base="#1D1E22" padTop={22} padX={padX} padBottom={footSpace(52, 20)} footer={footer}>
      <Logo size={26} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 23, color: C.goldBright, letterSpacing: 1.6, textAlign: "center", paddingBottom: 6, borderBottomWidth: 1.5, borderBottomColor: C.goldMuted, marginTop: 6 }}>
        {upper(page.main.title)}
      </Text>
      <Body justify="space-evenly">
        {page.main.items.map((item, k) => {
          const text = [item.tagline, item.desc ?? (item.includes.length ? item.includes.join(", ") : null)].filter(Boolean).join(" — ");
          return (
            <View key={k} wrap={false} style={[s.row, { alignItems: "center", marginTop: 12 }]}>
              <Photo src={ctx.photos.get(item.photo, BOX.platter)} box={BOX.platter} style={{ borderWidth: 2, borderColor: C.gold, borderRadius: 4, marginRight: 18 }} />
              <View style={{ width: W - padX * 2 - BOX.platter.w - 18 }}>
                <Name item={item} style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 15.5, color: C.goldBright, letterSpacing: 0.6, textTransform: "uppercase" }} chili={9} />
                {text && <Text style={{ fontSize: 10.3, lineHeight: 1.45, color: C.cream, marginTop: 6, marginBottom: 9 }}>{text}</Text>}
                <Text style={{ alignSelf: "flex-start", backgroundColor: "#E0BF6A", color: "#161108", fontSize: 12, fontWeight: 800, paddingVertical: 5, paddingHorizontal: 18, borderRadius: 14, letterSpacing: 0.6 }}>
                  {item.prices.map(priceText).join("  /  ")}
                </Text>
              </View>
            </View>
          );
        })}
      </Body>
    </Sheet>
  );
}

/* --------------- pizza (traditional): arched photo + size grid ----------- */

function SizeGrid({ prices }: { prices: D3Price[] }) {
  return (
    <View style={[s.row, { justifyContent: "center", marginTop: 3 }]}>
      {prices.map((p, k) => (
        <View key={k} style={{ width: 92, alignItems: "center" }}>
          <Text style={{ fontSize: 8.5, color: C.muted }}>{p.label ?? "Price"}</Text>
          <Text style={{ fontSize: 11.5, fontWeight: 700, color: C.cream }}>{`Rs ${amount(p.value)}`}</Text>
        </View>
      ))}
    </View>
  );
}

function PizzaTradPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 32;
  const c = contact(ctx.info);
  const arc = ctx.photos.get(page.main.photo, BOX.arc);
  const items = page.main.items;
  const footer = (
    <Foot height={40} bottom={20} padX={padX} style={{ alignItems: "center" }}>
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 12.5, color: C.cream }}>SPICES CAFE</Text>
      <Text style={s.fAddr}>{`ADDRESS: ${c.address}`}</Text>
      <Text style={[s.fAddr, { color: C.goldBright, fontWeight: 700 }]}>{`FOR BOOKING AND ORDERS: ${c.phonesComma}`}</Text>
    </Foot>
  );
  return (
    <Sheet page={page} bg="pizzaTrad" base="#0E1116" padTop={0} padX={padX} padBottom={footSpace(40, 20)} decor={<OrnateFrame />} footer={footer}>
      {arc ? (
        <Image src={arc} style={{ width: BOX.arc.w, height: BOX.arc.h, alignSelf: "center", borderBottomLeftRadius: 125, borderBottomRightRadius: 125, borderWidth: 2, borderTopWidth: 0, borderColor: C.gold }} />
      ) : (
        <View style={{ height: 24 }} />
      )}
      <View style={{ marginTop: 6 }}>
        <Logo size={24} />
      </View>
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 22, color: C.cream, letterSpacing: 1.6, textAlign: "center", marginTop: 4 }}>{upper(page.main.title)}</Text>
      {page.main.description && <Text style={{ fontSize: 8.8, color: C.muted, textAlign: "center", marginTop: 3 }}>{page.main.description}</Text>}
      <Body>
        {items.map((item, k) => (
          <View key={k} wrap={false} style={{ alignItems: "center", justifyContent: "center", flexGrow: 1, maxHeight: 76, paddingVertical: 6, borderBottomWidth: k < items.length - 1 ? 1 : 0, borderBottomColor: C.gold20 }}>
            <Name item={item} center style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 14.5, color: C.goldBright, letterSpacing: 0.8, textTransform: "uppercase" }} chili={9} />
            <SizeGrid prices={item.prices} />
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ----------- pizza (signature): red & gold frame, price lines ------------ */

function PizzaSigPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 30;
  const c = contact(ctx.info);
  const blocks = [page.main, ...page.guests];
  const count = blocks.reduce((n, b) => n + b.items.length, 0);
  const dense = count > 9;
  const footer = (
    <Foot height={52} bottom={20} padX={padX} style={{ alignItems: "center" }}>
      <View style={{ backgroundColor: C.cream, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 24, alignItems: "center" }}>
        <Text style={{ fontSize: 8.5, fontWeight: 800, color: "#7C1818", letterSpacing: 0.8 }}>CALL NOW FOR ORDERS</Text>
        <Text style={{ fontSize: 13, fontWeight: 800, color: C.ink }}>{c.phones}</Text>
      </View>
      <Text style={{ fontSize: 8.2, color: C.cream, marginTop: 5 }}>
        <Text style={{ color: C.goldBright, fontWeight: 700 }}>VISIT US: </Text>
        {`SPICES CAFE, ${c.address}`}
      </Text>
    </Foot>
  );
  const decor = (
    <>
      <View fixed style={{ position: "absolute", top: 10, left: 10, right: 10, bottom: 10, borderWidth: 2, borderColor: "#B52424" }} />
      <View fixed style={{ position: "absolute", top: 15, left: 15, right: 15, bottom: 15, borderWidth: 1, borderColor: C.goldMuted }} />
    </>
  );
  const list = (b: D3Block) =>
    b.items.map((item, k) => (
      <View key={k} wrap={false} style={{ alignItems: "center", justifyContent: "center", flexGrow: 1, maxHeight: 50, paddingVertical: dense ? 3.5 : 5, borderBottomWidth: k < b.items.length - 1 ? 1 : 0, borderBottomColor: C.gold20, borderBottomStyle: "dashed" }}>
        <Name item={item} center style={{ fontSize: dense ? 12.5 : 13.5, fontWeight: 800, color: C.cream, letterSpacing: 0.8, textTransform: "uppercase" }} chili={8} />
        <Text style={{ fontSize: dense ? 9.2 : 9.8, color: C.goldBright, fontWeight: 600, letterSpacing: 0.3, marginTop: 1 }}>
          {item.prices.map((p) => `${p.label ?? "Price"} Rs ${amount(p.value)}`).join("   |   ")}
        </Text>
      </View>
    ));
  return (
    <Sheet page={page} bg="pizzaSig" base="#121010" padTop={22} padX={padX} padBottom={footSpace(52, 20)} decor={decor} footer={footer}>
      <Logo size={24} />
      <Ribbon title={page.main.title} />
      <Body>
        {list(page.main)}
        {page.guests.map((g) => (
          <View key={g.slug}>
            <Ribbon title={g.title} small />
            {list(g)}
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ----------------------- deals: cards two per row ------------------------ */

function DealsFooter({ info, padX }: { info: MenuPdfInfo; padX: number }) {
  const c = contact(info);
  return (
    <Foot height={34} bottom={20} padX={padX} style={{ borderTopWidth: 1, borderTopColor: C.goldMuted, paddingTop: 5, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <View>
        <Text style={{ fontSize: 8.5, color: C.goldBright, fontWeight: 700 }}>CALL NOW FOR ORDERS:</Text>
        <Text style={{ fontSize: 11.5, fontWeight: 800, color: C.cream }}>{c.phones}</Text>
      </View>
      <View style={{ alignItems: "flex-end", maxWidth: 270 }}>
        <Text style={{ fontSize: 8.5, color: C.goldBright, fontWeight: 700 }}>VISIT US: SPICES CAFE</Text>
        <Text style={{ fontSize: 7.6, color: C.muted, textAlign: "right" }}>{c.address}</Text>
      </View>
    </Foot>
  );
}
const DEALS_FOOT = footSpace(34, 20);

const dealPrice = (item: D3Item) => item.prices.map((p) => (p.label && item.prices.length > 1 ? `${upper(p.label)} ${rs(p.value)}` : rs(p.value))).join(" / ");

function DealLines({ item, size }: { item: D3Item; size?: number }) {
  const lines = item.includes.length ? item.includes : item.desc ? [item.desc] : [];
  return <Text style={[s.dealItems, size ? { fontSize: size } : {}]}>{lines.join("\n")}</Text>;
}

function DealsGridPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 26;
  const cw = W - padX * 2;
  const items = page.main.items;
  const cardW = (cw - 10) / 2;
  const pairs = rows(items.length % 2 ? items.slice(0, -1) : items, 2);
  const wide = items.length % 2 ? items[items.length - 1] : null;
  const { title } = headline(page.main);
  return (
    <Sheet page={page} bg="deals" base="#121215" padTop={24} padX={padX} padBottom={DEALS_FOOT} decor={<OrnateFrame />} footer={<DealsFooter info={ctx.info} padX={padX} />}>
      <Logo frame="plaque" tone="dark" size={22} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 19, color: C.goldBright, letterSpacing: 1.5, textAlign: "center", marginTop: 8 }}>{`SPICES CAFE: ${upper(title)}`}</Text>
      <Body>
        {pairs.map((pair, r) => (
          <View key={r} wrap={false} style={[s.row, { alignItems: "stretch", marginTop: r ? 10 : 0 }]}>
            {pair.map((item, j) => (
              <View key={j} style={[s.dealCard, { width: cardW, marginRight: j === 0 ? 10 : 0 }]}>
                <View>
                  <Text style={s.dealTitle}>{item.name}</Text>
                  {item.hours && <Text style={s.hours}>{`Available ${item.hours}`}</Text>}
                  <DealLines item={item} />
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 8 }}>
                  <Text style={s.dealPrice}>{dealPrice(item)}</Text>
                  <Photo src={ctx.photos.get(item.photo, BOX.dealThumb)} box={BOX.dealThumb} style={{ borderRadius: 6, borderWidth: 1, borderColor: C.gold35 }} />
                </View>
              </View>
            ))}
          </View>
        ))}
        {wide && (
          <View wrap={false} style={[s.dealCard, { flexDirection: "row", alignItems: "center", marginTop: pairs.length ? 10 : 0 }]}>
            <Photo src={ctx.photos.get(wide.photo, BOX.dealWide)} box={BOX.dealWide} style={{ borderRadius: 6, borderWidth: 1, borderColor: C.gold35, marginRight: 14 }} />
            <View style={{ flexGrow: 1, flexShrink: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
              <View style={{ flexShrink: 1, paddingRight: 8 }}>
                <Text style={[s.dealTitle, { fontSize: 16 }]}>{wide.name}</Text>
                {wide.hours && <Text style={s.hours}>{`Available ${wide.hours}`}</Text>}
                <DealLines item={wide} size={10} />
              </View>
              <Text style={[s.dealPrice, { fontSize: 22 }]}>{dealPrice(wide)}</Text>
            </View>
          </View>
        )}
        {page.guests.map((g) => (
          <View key={g.slug} wrap={false} style={{ marginTop: 10, borderWidth: 1.5, borderColor: C.goldMuted, borderRadius: 8, backgroundColor: "#101013", paddingVertical: 9, paddingHorizontal: 16 }}>
            <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 15, color: C.goldBright, letterSpacing: 1, textAlign: "center", marginBottom: 5 }}>{upper(g.title)}</Text>
            {g.items.flatMap((item) => item.prices.map((p) => ({ item, p }))).map(({ item, p }, k, all) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 3.5, paddingHorizontal: 10, borderBottomWidth: k < all.length - 1 ? 1 : 0, borderBottomColor: C.gold20 }}>
                <Text style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{upper(p.label ? `${p.label} ${item.name}` : item.name)}</Text>
                <Text style={{ fontSize: 14, fontWeight: 700, color: C.goldBright }}>{rs(p.value)}</Text>
              </View>
            ))}
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ------------------- deals: one wide card per row ------------------------ */

function DealsStackPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 26;
  const { title, sub } = headline(page.main);
  const items = page.main.items;
  const box = items.length > 3 ? { ...BOX.dealStack, h: 100 } : items.length <= 2 ? { w: 220, h: 150 } : BOX.dealStack;
  return (
    <Sheet page={page} bg="deals" base="#121215" padTop={24} padX={padX} padBottom={ORNATE_FOOT} decor={<OrnateFrame />} footer={<OrnateFooter info={ctx.info} padX={padX} />}>
      <Logo frame="plaque" tone="dark" size={22} />
      <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 21, color: C.cream, letterSpacing: 1.4, textAlign: "center", marginTop: 8 }}>{upper(title)}</Text>
      {sub && <Text style={{ fontSize: 9.5, color: C.goldBright, letterSpacing: 2, textAlign: "center", marginTop: 2 }}>{upper(sub)}</Text>}
      <Body justify={items.length <= 2 ? "center" : "space-evenly"}>
        {items.map((item, k) => (
          <View key={k} wrap={false} style={{ flexDirection: "row", alignItems: "center", marginBottom: items.length <= 2 ? 16 : 0, borderWidth: 1.5, borderColor: C.goldMuted, borderRadius: 10, backgroundColor: "#121317", paddingVertical: 10, paddingHorizontal: 14, marginTop: 10 }}>
            <Photo src={ctx.photos.get(item.photo, box)} box={box} style={{ borderRadius: 8, borderWidth: 1, borderColor: C.gold35, marginRight: 14 }} />
            <View style={{ flexGrow: 1, flexShrink: 1 }}>
              <Text style={[s.dealTitle, { fontSize: 16 }]}>{item.name}</Text>
              {item.hours && <Text style={[s.hours, { fontSize: 8.6 }]}>{`Available ${item.hours}`}</Text>}
              {item.tagline && <Text style={{ fontSize: 8.6, fontWeight: 700, color: C.goldBright, letterSpacing: 0.6, marginBottom: 3 }}>{upper(item.tagline)}</Text>}
              <DealLines item={item} size={10} />
              <Text style={{ alignSelf: "flex-start", backgroundColor: "#D9B45F", color: "#151008", fontSize: 16, fontWeight: 800, paddingVertical: 3, paddingHorizontal: 18, borderRadius: 4, marginTop: 7 }}>{dealPrice(item)}</Text>
            </View>
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ---------------------------- family deals ------------------------------- */

function FamilyPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const padX = 26;
  const c = contact(ctx.info);
  const { title, sub } = headline(page.main);
  const words = upper(title).split(/\s+/);
  const titleLines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : words;
  const items = page.main.items;
  const box = items.length > 3 ? { ...BOX.family, h: 80 } : BOX.family;
  const footer = (
    <Foot height={30} bottom={20} padX={padX} style={{ alignItems: "center" }}>
      <Text style={{ fontSize: 12, fontWeight: 800, color: C.goldBright }}>{`ORDER NOW: ${ctx.info.phones.slice(0, 2).join(" / ")}`}</Text>
      <Text style={s.fAddr}>{`VISIT US: SPICES CAFE, ${c.address}`}</Text>
    </Foot>
  );
  return (
    <Sheet page={page} bg="deals" base="#121215" padTop={24} padX={padX} padBottom={footSpace(30, 20)} decor={<OrnateFrame />} footer={footer}>
      <View style={[s.row, { justifyContent: "center", alignItems: "center" }]}>
        <Logo size={26} tone="gold" />
        <Text style={{ fontFamily: "Cinzel", fontWeight: 700, fontSize: 23, color: C.goldBright, lineHeight: 1, marginLeft: 16 }}>{titleLines.join("\n")}</Text>
      </View>
      {sub && <Text style={{ fontSize: 9.5, letterSpacing: 2.5, color: C.goldBright, textAlign: "center", marginTop: 6 }}>{upper(sub)}</Text>}
      <Body justify="space-evenly">
        {items.map((item, k) => (
          <View key={k} wrap={false} style={[s.dealCard, { marginTop: 9, paddingVertical: 8, paddingHorizontal: 14 }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: C.gold25, paddingBottom: 4, marginBottom: 7 }}>
              <Text style={{ fontSize: 13, fontWeight: 800, color: C.cream, letterSpacing: 0.6, flexShrink: 1, paddingRight: 8 }}>{upper(item.name)}</Text>
              <Text style={{ backgroundColor: C.gold, color: C.ink, fontSize: 10.5, fontWeight: 800, paddingVertical: 2, paddingHorizontal: 10, borderRadius: 9 }}>{dealPrice(item)}</Text>
            </View>
            <View style={[s.row, { alignItems: "center" }]}>
              <Photo src={ctx.photos.get(item.photo, box)} box={box} style={{ borderRadius: 8, borderWidth: 1, borderColor: C.gold35, marginRight: 14 }} />
              <View style={{ flexGrow: 1, flexShrink: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                <View style={{ flexShrink: 1, paddingRight: 8 }}>
                  {item.hours && <Text style={s.hours}>{`Available ${item.hours}`}</Text>}
                  <DealLines item={item} />
                </View>
                <Text style={[s.dealPrice, { fontSize: 19 }]}>{dealPrice(item)}</Text>
              </View>
            </View>
          </View>
        ))}
      </Body>
    </Sheet>
  );
}

/* ------------------------- new launch posters ---------------------------- */

function LaunchPrices({ item, light }: { item: D3Item; light: boolean }) {
  const lines = item.includes;
  const ink = light ? "#3A2A1A" : "#FFFFFF";
  return (
    <View style={{ width: 360, alignSelf: "center", borderRadius: 10, borderWidth: 2, borderColor: C.gold, marginTop: 12 }}>
      <Text style={{ backgroundColor: "#8E5624", color: "#FFF4D8", fontSize: 14.5, fontWeight: 800, letterSpacing: 1.5, paddingVertical: 5, textAlign: "center", borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
        {lines.length ? "WHAT'S INSIDE:" : "PRICED AT:"}
      </Text>
      <View style={{ backgroundColor: "#FFFDF7", paddingVertical: 9, paddingHorizontal: 24, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
        {lines.map((l, k) => (
          <Text key={k} style={{ fontSize: 11.5, fontWeight: 700, color: ink, lineHeight: 1.45, textAlign: "center" }}>
            {upper(l)}
          </Text>
        ))}
        {item.prices.map((p, k) => (
          <View key={`p${k}`} style={{ flexDirection: "row", justifyContent: lines.length ? "center" : "space-between", borderTopWidth: lines.length && k === 0 ? 1 : 0, borderTopColor: "#E9D9D7", marginTop: lines.length && k === 0 ? 6 : 0, paddingTop: lines.length && k === 0 ? 5 : 2 }}>
            <Text style={{ fontSize: 17, fontWeight: 800, color: "#8F1D18" }}>{lines.length ? `DEAL PRICE  ${rs(p.value)}` : upper(p.label ?? "PRICE")}</Text>
            {!lines.length && <Text style={{ fontSize: 17, fontWeight: 800, color: "#8F1D18" }}>{rs(p.value)}</Text>}
          </View>
        ))}
      </View>
    </View>
  );
}

function LaunchPage({ page, ctx }: { page: D3Page; ctx: Ctx }) {
  const item = page.main.items[0];
  const c = contact(ctx.info);
  const fire = page.variant % 2 === 1;
  if (!fire) {
    const padX = 24;
    const footer = (
      <Foot height={46} bottom={18} padX={padX} style={{ alignItems: "center" }}>
        <Text style={{ fontSize: 16, fontWeight: 800, color: C.goldBright, letterSpacing: 1 }}>SPICES CAFE</Text>
        <Text style={{ fontSize: 9, fontWeight: 600, color: "#FFFFFF", marginVertical: 2 }}>{c.address}</Text>
        <Text style={{ fontSize: 10, fontWeight: 800, color: C.goldBright }}>{`CALL US NOW: ${c.allPhones}`}</Text>
      </Foot>
    );
    return (
      <Sheet page={page} bg="cream" base="#2E160A" padTop={0} padX={padX} padBottom={footSpace(46, 18)} numColor="#C9A07A" footer={footer}>
        <View style={{ backgroundColor: "#F4EAD5", borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 20, alignItems: "center" }}>
          <Logo size={30} tone="dark" />
          <Text style={{ fontSize: 26, fontWeight: 900, color: "#16110B", letterSpacing: 0.5, marginTop: 6 }}>NEW LAUNCH!</Text>
          <Text style={{ fontSize: item.name.length > 22 ? 17 : 21, fontWeight: 900, backgroundColor: "#14110C", color: "#FFF5DF", paddingVertical: 5, paddingHorizontal: 16, borderRadius: 4, marginTop: 6, letterSpacing: 0.5, textAlign: "center" }}>
            {upper(item.name)}
          </Text>
          {item.tagline && <Text style={{ fontSize: 11, fontWeight: 800, color: "#8F1D18", letterSpacing: 0.8, marginTop: 7 }}>{upper(item.tagline)}</Text>}
        </View>
        <Body>
          <Photo src={ctx.photos.get(item.photo ?? page.main.photo, BOX.launchCream)} box={BOX.launchCream} style={{ alignSelf: "center", borderRadius: 16, borderWidth: 3, borderColor: C.gold }} />
          <LaunchPrices item={item} light />
        </Body>
      </Sheet>
    );
  }
  const padX = 24;
  const photo = ctx.photos.get(item.photo ?? page.main.photo, BOX.launchFire);
  const footer = (
    <Foot height={40} bottom={0} padX={0} style={{ backgroundColor: "#140804", borderTopWidth: 1.5, borderTopColor: C.goldMuted, paddingHorizontal: 20, alignItems: "center" }}>
      <Text style={{ fontSize: 9.5, fontWeight: 700, color: C.cream }}>{c.address}</Text>
      <Text style={{ fontSize: 9.5, fontWeight: 700, color: C.goldBright, marginTop: 2 }}>
        {`CONTACT NO. ${ctx.info.phones[0] ?? ""}${ctx.info.whatsapp ? `  –  WHATSAPP: ${ctx.info.whatsapp}` : ""}`}
      </Text>
    </Foot>
  );
  return (
    <Sheet page={page} bg="fire" base="#8C3712" padTop={20} padX={padX} padBottom={footSpace(40, 0)} numColor="#FFF4D8" footer={footer}>
      <Text style={{ fontSize: 30, fontWeight: 900, color: "#FFE29A", textAlign: "center", lineHeight: 1.05, letterSpacing: 1 }}>{`NEW LAUNCH!\n${upper(item.name)}`}</Text>
      <View style={{ marginTop: 6 }}>
        <Logo size={30} tone="dark" />
      </View>
      <Body>
        <View style={{ position: "relative", alignSelf: "center", width: BOX.launchFire.w, height: BOX.launchFire.h }}>
          {photo ? (
            <Photo src={photo} box={BOX.launchFire} style={{ borderRadius: 14, borderWidth: 2, borderColor: C.goldBright }} />
          ) : (
            // no photo yet: keep the stage, with a big chili
            <View style={{ width: BOX.launchFire.w, height: BOX.launchFire.h, borderRadius: 14, borderWidth: 2, borderColor: C.goldBright, backgroundColor: "#3A1608", alignItems: "center", justifyContent: "center" }}>
              <Chili width={70} />
            </View>
          )}
          <View style={{ position: "absolute", top: 14, left: 14, backgroundColor: "#140C08", borderWidth: 1.5, borderColor: C.goldBright, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: 900, color: C.goldBright }}>{item.prices.map((p) => rs(p.value)).join(" / ")}</Text>
            <Text style={{ fontSize: 8.5, fontWeight: 700, color: "#FFFFFF", letterSpacing: 0.8 }}>{item.isDeal ? "DEAL PRICE" : item.prices.map((p) => upper(p.label ?? "Single item")).join(" / ")}</Text>
          </View>
          {item.includes.length > 0 && (
            <View style={{ position: "absolute", bottom: 14, right: 14, maxWidth: 230, backgroundColor: "#160A06", borderWidth: 1.5, borderColor: C.goldBright, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 13 }}>
              <Text style={{ fontSize: 13, fontWeight: 900, color: "#FFCF66", marginBottom: 3 }}>WHAT&apos;S INSIDE</Text>
              {item.includes.map((l, k) => (
                <Text key={k} style={{ fontSize: 9.5, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.45 }}>{`• ${upper(l)}`}</Text>
              ))}
            </View>
          )}
        </View>
        {(item.tagline || item.desc) && (
          <Text style={{ fontSize: 14.5, fontWeight: 900, color: "#FFF6DB", textAlign: "center", lineHeight: 1.25, marginTop: 12 }}>{upper(item.tagline ?? item.desc ?? "")}</Text>
        )}
      </Body>
    </Sheet>
  );
}

/* -------------------------------- document ------------------------------- */

const PAGES: Record<D3Theme, (p: { page: D3Page; ctx: Ctx }) => React.ReactElement> = {
  launch: LaunchPage,
  burgundy: BurgundyPage,
  pasta: PastaPage,
  ornate: OrnatePage,
  rolls: RollsPage,
  sandwich: SandwichPage,
  platters: PlattersPage,
  pizzaTrad: PizzaTradPage,
  pizzaSig: PizzaSigPage,
  dealsGrid: DealsGridPage,
  dealsStack: DealsStackPage,
  family: FamilyPage,
};

export function MenuPdf3({ pages, info, photos }: { pages: D3Page[]; info: MenuPdfInfo; photos: PhotoPlan }) {
  registerFonts();
  const ctx: Ctx = { info, photos };
  return (
    <Document title={`${info.cafeName} Menu`} author={info.cafeName} subject={info.edition} creator={info.website} producer={info.website}>
      {pages.map((page) => {
        const Themed = PAGES[page.theme];
        return <Themed key={page.key} page={page} ctx={ctx} />;
      })}
    </Document>
  );
}
