// Design 2 ("Dark & Gold") of the printable menu, drawn with @react-pdf/renderer.
// Based on the owner's reference pages: dark background, gold rules, burgundy
// title bars with numbered Cinzel headings, Plus Jakarta Sans text, Red Hat Mono
// prices and real menu photos. Sections flow over as many A4 pages as needed;
// a row of cards or a deal pair is never split across two pages.
/* eslint-disable jsx-a11y/alt-text -- react-pdf <Image> is a PDF image and has no alt prop */
import { Document, Font, Image, Page, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import path from "node:path";
import QRCode from "qrcode";
import type { MenuPdfInfo } from "../MenuPdf";
import { Wordmark } from "../Wordmark";
import { type D2AddOnGroup, type D2Item, type D2Section, rows } from "./content";
import type { PhotoBox, PhotoSet } from "./photos";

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
    family: "Jakarta",
    fonts: [
      { src: f("plus-jakarta-sans-latin-400-normal.woff"), fontWeight: 400 },
      { src: f("plus-jakarta-sans-latin-600-normal.woff"), fontWeight: 600 },
      { src: f("plus-jakarta-sans-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "GoldMono",
    fonts: [
      { src: f("red-hat-mono-latin-500-normal.woff"), fontWeight: 500 },
      { src: f("red-hat-mono-latin-600-normal.woff"), fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

/* --------------------------- colours and sizes --------------------------- */

const C = {
  bg: "#151517",
  surface: "#1E1D20",
  card: "#171618",
  burgundy: "#581220",
  dealBox: "#2E1218",
  gold: "#C99E4E",
  goldSoft: "#54452A", // gold at 35% on the dark background
  goldFaint: "#3A3123", // gold at 20%
  ivory: "#F6F0E6",
  muted: "#B6AEA2",
  chili: "#E63928",
  ink: "#151517",
};

const PAGE = { width: 595.28, height: 841.89, side: 30, top: 60, bottom: 66 };
const CONTENT_W = PAGE.width - PAGE.side * 2;
const BODY_PAD = 11;
/** width inside a section card's body */
const INNER_W = CONTENT_W - 1.6 - BODY_PAD * 2;
const GAP = 10;
const CARD_W = Math.floor((INNER_W - GAP * 2) / 3);
const DEAL_W = Math.floor((INNER_W - GAP) / 2);
const CELL_W = 46;
const FOOTER_TOP = PAGE.height - 58;
const FOOT_BRAND_W = 92;

export const PHOTO = {
  card: { w: CARD_W - 1.6, h: 94 },
  table: { w: 150, h: 116 },
  feature: { w: 200, h: 140 },
  deal: { w: 62, h: 62 },
} satisfies Record<string, PhotoBox>;

const s = StyleSheet.create({
  page: { backgroundColor: C.bg, paddingTop: PAGE.top, paddingBottom: PAGE.bottom, paddingHorizontal: PAGE.side, fontFamily: "Jakarta", color: C.ivory },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, height: 3, backgroundColor: C.gold },
  // running header (page 2+)
  runHeader: { position: "absolute", top: 20, left: PAGE.side, width: CONTENT_W, height: 26, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 8, borderBottomWidth: 0.8, borderBottomColor: C.goldSoft },
  runTag: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 8.5, letterSpacing: 1.4, color: C.gold, textTransform: "uppercase" },
  // first-page header
  // starts just under the gold bar and covers the running header on page 1
  cover: { alignItems: "center", marginTop: -(PAGE.top - 3), paddingTop: 26, marginBottom: 16, backgroundColor: C.bg },
  coverSub: { fontFamily: "Jakarta", fontWeight: 600, fontSize: 7.2, letterSpacing: 1.6, color: C.muted, textTransform: "uppercase", marginTop: 8 },
  banner: { width: "100%", marginTop: 12, backgroundColor: C.burgundy, borderTopWidth: 0.9, borderBottomWidth: 0.9, borderColor: C.gold, paddingVertical: 6.5 },
  bannerText: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 13, letterSpacing: 2.2, color: C.ivory, textAlign: "center", textTransform: "uppercase" },
  coverMeta: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 7.2, letterSpacing: 0.4, color: C.gold, marginTop: 7, textAlign: "center" },
  // section card
  card: { borderWidth: 0.8, borderColor: C.goldSoft, backgroundColor: C.surface, borderRadius: 4, marginBottom: 14 },
  bar: { backgroundColor: C.burgundy, borderBottomWidth: 0.8, borderBottomColor: C.goldSoft, paddingVertical: 5.5, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopLeftRadius: 3.5, borderTopRightRadius: 3.5 },
  barTitle: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 11.5, letterSpacing: 1, color: C.ivory, textTransform: "uppercase", maxWidth: "62%" },
  barNote: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 7.2, letterSpacing: 0.7, color: C.gold, textTransform: "uppercase", maxWidth: "40%", textAlign: "right" },
  pill: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 6.8, letterSpacing: 0.7, color: "#FFFFFF", backgroundColor: C.chili, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 2, textTransform: "uppercase" },
  body: { paddingHorizontal: BODY_PAD, paddingTop: BODY_PAD },
  bodyLast: { paddingBottom: BODY_PAD },
  row: { flexDirection: "row" },
  // small shared text
  tags: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 6.3, letterSpacing: 0.5, color: C.chili, textTransform: "uppercase", marginTop: 2 },
  hours: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 6.3, letterSpacing: 0.5, color: C.chili, textTransform: "uppercase", marginTop: 2 },
  bullet: { fontSize: 7.6, lineHeight: 1.42, color: C.ivory },
  dot: { color: C.chili, fontWeight: 700 },
  // cards
  itemCard: { width: CARD_W, backgroundColor: C.card, borderWidth: 0.8, borderColor: C.goldSoft, borderRadius: 4 },
  cardPhoto: { width: PHOTO.card.w, height: PHOTO.card.h, borderTopLeftRadius: 3.5, borderTopRightRadius: 3.5 },
  cardBody: { flexGrow: 1, padding: 8, justifyContent: "space-between" },
  cardName: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 10, lineHeight: 1.25, color: C.gold },
  cardDesc: { fontSize: 7.5, lineHeight: 1.4, color: C.muted, marginTop: 3 },
  priceBlock: { borderTopWidth: 0.8, borderTopColor: C.goldFaint, paddingTop: 5, marginTop: 7 },
  priceLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 1 },
  priceLabel: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 7.2, letterSpacing: 0.4, color: C.gold, textTransform: "uppercase" },
  priceValue: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 8.6, color: C.ivory },
  priceSolo: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 9.4, color: C.gold },
  // table
  tablePhoto: { width: PHOTO.table.w, height: PHOTO.table.h, borderRadius: 3, marginRight: 14 },
  tableHead: { flexDirection: "row", justifyContent: "flex-end", paddingBottom: 3, borderBottomWidth: 0.8, borderBottomColor: C.goldSoft, marginBottom: 1 },
  cellHead: { width: CELL_W, textAlign: "right", fontFamily: "GoldMono", fontWeight: 600, fontSize: 7, letterSpacing: 0.5, color: C.gold, textTransform: "uppercase" },
  tRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4.5, borderBottomWidth: 0.7, borderBottomColor: C.goldFaint, borderBottomStyle: "dotted" },
  tName: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 9.8, lineHeight: 1.25, color: C.ivory },
  tDesc: { fontSize: 7.2, lineHeight: 1.35, color: C.muted, marginTop: 1.5 },
  cell: { width: CELL_W, textAlign: "right", fontFamily: "GoldMono", fontWeight: 500, fontSize: 8.8, color: C.ivory },
  tPrices: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 8.6, lineHeight: 1.4, color: C.ivory, textAlign: "right", marginLeft: 10, maxWidth: "55%" },
  // feature
  fTitle: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 15, lineHeight: 1.2, color: C.gold },
  fDesc: { fontSize: 8.8, lineHeight: 1.45, color: C.muted, marginTop: 4 },
  fPhoto: { width: PHOTO.feature.w, height: PHOTO.feature.h, borderRadius: 4, borderWidth: 0.8, borderColor: C.goldSoft, marginLeft: 14 },
  sizeBox: { backgroundColor: C.card, borderWidth: 0.8, borderColor: C.goldSoft, borderRadius: 3, paddingVertical: 5, paddingHorizontal: 9, alignItems: "center", marginRight: 7, minWidth: 64 },
  sizeLabel: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 7, letterSpacing: 0.6, color: C.muted, textTransform: "uppercase" },
  sizeValue: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 10.5, color: C.gold, marginTop: 2 },
  // deals
  deal: { width: DEAL_W, backgroundColor: C.dealBox, borderWidth: 0.8, borderColor: C.gold, borderRadius: 4, padding: 9, flexDirection: "row" },
  dealPhoto: { width: PHOTO.deal.w, height: PHOTO.deal.h, borderRadius: 3, marginRight: 9 },
  dealTitle: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 9.4, lineHeight: 1.25, letterSpacing: 0.4, color: C.gold, textTransform: "uppercase", flexShrink: 1, paddingRight: 6 },
  badge: { backgroundColor: C.gold, borderRadius: 2, paddingVertical: 2.5, paddingHorizontal: 5, flexShrink: 0 },
  badgeText: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 8.4, color: C.ink },
  bigBadge: { backgroundColor: C.gold, borderRadius: 3, paddingVertical: 6, paddingHorizontal: 11, alignItems: "center", alignSelf: "flex-start", marginTop: 10 },
  bigBadgeSmall: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 6.5, letterSpacing: 0.7, color: C.ink, textTransform: "uppercase" },
  bigBadgeValue: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 12, color: C.ink, marginTop: 1 },
  // extras
  exGroup: { fontFamily: "Cinzel", fontWeight: 600, fontSize: 9, color: C.gold, marginBottom: 3 },
  exLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  exName: { fontSize: 7.6, color: C.ivory, flexShrink: 1, paddingRight: 6 },
  exPrice: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 7.4, color: C.gold },
  // order card
  order: { flexDirection: "row", alignItems: "center", backgroundColor: C.dealBox, borderWidth: 0.9, borderColor: C.gold, borderRadius: 4, padding: 12 },
  qr: { width: 74, height: 74, backgroundColor: "#FFFFFF", borderRadius: 3, padding: 5, marginRight: 14 },
  orderTitle: { fontFamily: "Cinzel", fontWeight: 700, fontSize: 13, color: C.gold },
  orderCopy: { fontSize: 8.4, lineHeight: 1.45, color: C.muted, marginTop: 3 },
  orderMeta: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 7.6, color: C.ivory, marginTop: 5, lineHeight: 1.45 },
  // footer
  footer: { position: "absolute", left: PAGE.side, width: CONTENT_W, top: FOOTER_TOP, height: 40, flexDirection: "row", alignItems: "center", borderTopWidth: 1.2, borderTopColor: C.gold, paddingTop: 8 },
  footBrand: { width: FOOT_BRAND_W, fontFamily: "Cinzel", fontWeight: 700, fontSize: 10.5, letterSpacing: 1, color: C.gold, marginRight: 12 },
  footInfo: { flexGrow: 1, flexShrink: 1, borderLeftWidth: 0.8, borderLeftColor: C.goldSoft, paddingLeft: 10 },
  footText: { fontSize: 7.2, lineHeight: 1.4, color: C.muted },
  // second line of the footer text (page numbers only work on a text placed directly on the page)
  pageNo: { position: "absolute", left: PAGE.side + FOOT_BRAND_W + 12 + 0.8 + 10, top: FOOTER_TOP + 1.2 + 8 + 7.2 * 1.4 + (40 - 1.2 - 8 - 7.2 * 1.4 * 2) / 2, width: 260, fontSize: 7.2, lineHeight: 1.4, color: C.muted },
  footRight: { alignItems: "flex-end", maxWidth: 200, marginLeft: 12 },
  footLabel: { fontFamily: "GoldMono", fontWeight: 600, fontSize: 6.4, letterSpacing: 0.7, color: C.gold },
  footPhones: { fontFamily: "GoldMono", fontWeight: 500, fontSize: 7.4, lineHeight: 1.4, color: C.ivory, textAlign: "right" },
});

/* ------------------------------ photo plan ------------------------------- */

/** Ask the photo set for every photo this design draws. */
export function planPhotos(sections: D2Section[], photos: PhotoSet) {
  for (const sec of sections) {
    if (sec.layout === "table") photos.want(sec.photo, PHOTO.table);
    if (sec.layout === "feature") photos.want(sec.items[0].photo ?? sec.photo, PHOTO.feature);
    if (sec.layout === "cards") sec.items.forEach((i) => photos.want(i.photo, PHOTO.card));
    if (sec.layout === "deals") sec.items.forEach((i) => photos.want(i.photo, PHOTO.deal));
  }
}

/* -------------------------------- pieces --------------------------------- */

function Qr({ url, size }: { url: string; size: number }) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) cells.push({ x, y });
  return (
    <Svg viewBox={`0 0 ${n} ${n}`} width={size} height={size}>
      {cells.map((c) => (
        <Rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1.04} height={1.04} fill={C.ink} />
      ))}
    </Svg>
  );
}

function Bar({ section, title }: { section: D2Section; title?: string }) {
  return (
    <View style={s.bar}>
      <Text style={s.barTitle}>{title ?? `${section.number}. ${section.title}`}</Text>
      {section.pill ? <Text style={s.pill}>{section.pill}</Text> : section.note ? <Text style={s.barNote}>{section.note}</Text> : null}
    </View>
  );
}

function Tags({ item }: { item: D2Item }) {
  return (
    <>
      {item.tags.length > 0 && <Text style={s.tags}>{item.tags.join("  ·  ")}</Text>}
      {item.hours && <Text style={s.hours}>{`Available ${item.hours}`}</Text>}
    </>
  );
}

function Includes({ list, style }: { list: string[]; style?: Style }) {
  if (!list.length) return null;
  return (
    <View style={[{ marginTop: 3 }, style ?? {}]}>
      {list.map((x, k) => (
        <Text key={k} style={s.bullet}>
          <Text style={s.dot}>{"• "}</Text>
          {x}
        </Text>
      ))}
    </View>
  );
}

function CardPrices({ item }: { item: D2Item }) {
  if (item.prices.length === 1 && !item.prices[0].label) return <Text style={s.priceSolo}>{item.prices[0].value}</Text>;
  return (
    <>
      {item.prices.map((p, k) => (
        <View key={k} style={s.priceLine}>
          <Text style={s.priceLabel}>{p.label ?? ""}</Text>
          <Text style={s.priceValue}>{p.value}</Text>
        </View>
      ))}
    </>
  );
}

function ItemCard({ item, photos }: { item: D2Item; photos: PhotoSet }) {
  const photo = photos.get(item.photo, PHOTO.card);
  return (
    <View style={s.itemCard}>
      {photo && <Image src={photo} style={s.cardPhoto} />}
      <View style={s.cardBody}>
        <View>
          <Text style={s.cardName}>{item.name}</Text>
          <Tags item={item} />
          {item.desc && <Text style={s.cardDesc}>{item.desc}</Text>}
          <Includes list={item.includes} />
        </View>
        <View style={s.priceBlock}>
          <CardPrices item={item} />
        </View>
      </View>
    </View>
  );
}

/** room for the deal name next to its price badge */
const DEAL_TEXT_W = DEAL_W - 1.6 - 18 - PHOTO.deal.w - 9;
const badgeWidth = (text: string) => text.length * 5.1 + 10;

function Deal({ item, photos }: { item: D2Item; photos: PhotoSet }) {
  const photo = photos.get(item.photo, PHOTO.deal);
  const price = item.prices.map((p) => (p.label ? `${p.label} ${p.value}` : p.value)).join(" / ");
  const textW = photo ? DEAL_TEXT_W : DEAL_TEXT_W + PHOTO.deal.w + 9;
  return (
    <View style={s.deal}>
      {photo && <Image src={photo} style={s.dealPhoto} />}
      <View style={{ flexGrow: 1, flexShrink: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <Text style={[s.dealTitle, { width: textW - badgeWidth(price) }]}>{item.name}</Text>
          <View style={s.badge}>
            <Text style={s.badgeText}>{price}</Text>
          </View>
        </View>
        <Tags item={item} />
        {item.desc && <Text style={s.cardDesc}>{item.desc}</Text>}
        <Includes list={item.includes} />
      </View>
    </View>
  );
}

function TableRows({ section }: { section: D2Section }) {
  return (
    <View style={{ flexGrow: 1, flexShrink: 1 }}>
      {section.columns && (
        <View style={s.tableHead}>
          {section.columns.map((c) => (
            <Text key={c} style={s.cellHead}>{c}</Text>
          ))}
        </View>
      )}
      {section.items.map((item, k) => (
        <View key={k} style={[s.tRow, k === section.items.length - 1 ? { borderBottomWidth: 0 } : {}]} wrap={false}>
          <View style={{ flexGrow: 1, flexShrink: 1 }}>
            <Text style={s.tName}>{item.name}</Text>
            <Tags item={item} />
            {item.desc && <Text style={s.tDesc}>{item.desc}</Text>}
            {item.includes.length > 0 && <Text style={s.tDesc}>{item.includes.join(" · ")}</Text>}
          </View>
          {item.cells ? (
            <View style={s.row}>
              {item.cells.map((c, j) => (
                <Text key={j} style={s.cell}>{c || "—"}</Text>
              ))}
            </View>
          ) : (
            <Text style={s.tPrices}>
              {item.prices.map((p, j) => (
                <Text key={j}>
                  {j > 0 ? "  ·  " : ""}
                  {p.label && <Text style={{ color: C.gold }}>{`${p.label} `}</Text>}
                  {p.value}
                </Text>
              ))}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

function Feature({ section, photos }: { section: D2Section; photos: PhotoSet }) {
  const item = section.items[0];
  const photo = photos.get(item.photo ?? section.photo, PHOTO.feature);
  const solo = item.prices.length === 1;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <View style={{ flexGrow: 1, flexShrink: 1 }}>
        <Text style={s.fTitle}>{item.name}</Text>
        <Tags item={item} />
        {item.desc && <Text style={s.fDesc}>{item.desc}</Text>}
        <Includes list={item.includes} style={{ marginTop: 5 }} />
        {solo ? (
          <View style={s.bigBadge}>
            <Text style={s.bigBadgeSmall}>{item.prices[0].label ?? (item.includes.length ? "Deal price" : "Price")}</Text>
            <Text style={s.bigBadgeValue}>{item.prices[0].value}</Text>
          </View>
        ) : (
          <View style={[s.row, { marginTop: 10, flexWrap: "wrap" }]}>
            {item.prices.map((p, k) => (
              <View key={k} style={s.sizeBox}>
                <Text style={s.sizeLabel}>{p.label ?? ""}</Text>
                <Text style={s.sizeValue}>{p.value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      {photo && <Image src={photo} style={s.fPhoto} />}
    </View>
  );
}

function Section({ section, photos }: { section: D2Section; photos: PhotoSet }) {
  // feature and table sections stay together on one page
  if (section.layout === "feature" || section.layout === "table") {
    const photo = section.layout === "table" ? photos.get(section.photo, PHOTO.table) : null;
    return (
      <View style={s.card} wrap={section.layout === "table" && section.items.length > 10}>
        <Bar section={section} />
        <View style={[s.body, s.bodyLast]}>
          {section.layout === "feature" ? (
            <Feature section={section} photos={photos} />
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {photo && <Image src={photo} style={s.tablePhoto} />}
              <TableRows section={section} />
            </View>
          )}
        </View>
      </View>
    );
  }
  // cards and deals: the title bar stays with the first row; rows never split
  const perRow = section.layout === "cards" ? 3 : 2;
  const groups = rows(section.items, perRow);
  const renderRow = (row: D2Item[]) => (
    <View style={s.row}>
      {row.map((item, k) => (
        <View key={k} style={{ marginRight: k < row.length - 1 ? GAP : 0, flexDirection: "row" }}>
          {section.layout === "cards" ? <ItemCard item={item} photos={photos} /> : <Deal item={item} photos={photos} />}
        </View>
      ))}
    </View>
  );
  return (
    <View style={s.card} wrap={groups.length > (section.layout === "cards" ? 2 : 3)}>
      {groups.map((row, k) => (
        <View key={k} wrap={false} style={[s.body, k === groups.length - 1 ? s.bodyLast : {}]}>
          {k === 0 && (
            <View style={{ marginHorizontal: -BODY_PAD, marginTop: -BODY_PAD, marginBottom: BODY_PAD }}>
              <Bar section={section} />
            </View>
          )}
          {renderRow(row)}
        </View>
      ))}
    </View>
  );
}

function Extras({ groups }: { groups: D2AddOnGroup[] }) {
  const colW = Math.floor((INNER_W - GAP * 2) / 3);
  const cols: D2AddOnGroup[][] = [[], [], []];
  // fill columns in order, keeping them about the same height
  const total = groups.reduce((n, g) => n + g.lines.length + 2, 0);
  let col = 0, used = 0;
  for (const g of groups) {
    if (used > 0 && used + g.lines.length + 2 > Math.ceil(total / 3) && col < 2) {
      col++;
      used = 0;
    }
    cols[col].push(g);
    used += g.lines.length + 2;
  }
  return (
    <View style={s.card} wrap={false}>
      <View style={s.bar}>
        <Text style={s.barTitle}>Extras &amp; Add-ons</Text>
        <Text style={s.barNote}>Add to any order</Text>
      </View>
      <View style={[s.body, s.bodyLast, s.row]}>
        {cols.map((list, k) => (
          <View key={k} style={{ width: colW, marginRight: k < 2 ? GAP : 0 }}>
            {list.map((g) => (
              <View key={g.name} style={{ marginBottom: 7 }}>
                <Text style={s.exGroup}>{g.name}</Text>
                {g.lines.map((l) =>
                  l.price.length > 12 ? (
                    <View key={l.name} style={{ marginBottom: 3 }}>
                      <Text style={s.exName}>{l.name}</Text>
                      <Text style={[s.exPrice, { lineHeight: 1.4 }]}>{l.price}</Text>
                    </View>
                  ) : (
                    <View key={l.name} style={s.exLine}>
                      <Text style={s.exName}>{l.name}</Text>
                      <Text style={s.exPrice}>{l.price}</Text>
                    </View>
                  ),
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function OrderCard({ info }: { info: MenuPdfInfo }) {
  return (
    <View style={s.order} wrap={false}>
      <View style={s.qr}>
        <Qr url={info.orderUrl} size={64} />
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={s.orderTitle}>Order online or on WhatsApp</Text>
        <Text style={s.orderCopy}>Scan to see today&apos;s menu and prices, build your order and send it to us on WhatsApp in one tap.</Text>
        <Text style={s.orderMeta}>
          {info.orderUrl.replace(/^https?:\/\//, "")}
          {info.whatsapp ? `   ·   WhatsApp ${info.whatsapp}` : ""}
          {info.hours ? `\n${info.hours}` : ""}
        </Text>
      </View>
    </View>
  );
}

/* -------------------------------- document ------------------------------- */

const pad2 = (n: number) => String(n).padStart(2, "0");

export function MenuPdf2({ sections, addOns, info, photos }: { sections: D2Section[]; addOns: D2AddOnGroup[]; info: MenuPdfInfo; photos: PhotoSet }) {
  registerFonts();
  const address = info.addressLines.join(" ");
  return (
    <Document title={`${info.cafeName} Menu`} author={info.cafeName} subject={info.edition} creator={info.website} producer={info.website}>
      <Page size="A4" style={s.page}>
        <View style={s.topBar} fixed />
        {/* running header on every page; the page-1 header is drawn over it */}
        <View style={s.runHeader} fixed>
          <Wordmark height={17} tone="light" />
          <Text style={s.runTag}>{`The Full Menu · ${info.edition.replace(/^Menu · /, "")}`}</Text>
        </View>

        {/* page 1 header */}
        <View style={s.cover}>
          <Wordmark height={48} tone="light" />
          <Text style={s.coverSub}>{info.subtitle}</Text>
          <View style={s.banner}>
            <Text style={s.bannerText}>{`The Full Menu · ${info.edition.replace(/^Menu · /, "")}`}</Text>
          </View>
          <Text style={s.coverMeta}>
            {[info.hours, `Order online: ${info.orderUrl.replace(/^https?:\/\//, "")}`].filter(Boolean).join("   ·   ")}
          </Text>
        </View>

        {sections.map((sec) => (
          <Section key={sec.key} section={sec} photos={photos} />
        ))}
        {addOns.length > 0 && <Extras groups={addOns} />}
        <OrderCard info={info} />

        <View style={s.footer} fixed>
          <Text style={s.footBrand}>SPICES CAFE</Text>
          <View style={s.footInfo}>
            {address ? <Text style={s.footText}>{address}</Text> : null}
            {/* room for the page number line, drawn below as its own fixed text */}
            <Text style={s.footText}> </Text>
          </View>
          {info.phones.length > 0 && (
            <View style={s.footRight}>
              <Text style={s.footLabel}>CALL OR WHATSAPP</Text>
              <Text style={s.footPhones}>{info.phones.join(" · ")}</Text>
            </View>
          )}
        </View>
        <Text
          style={s.pageNo}
          fixed
          render={({ pageNumber, totalPages }) => `Page ${pad2(pageNumber)} / ${pad2(totalPages)}  ·  All prices in Rs  ·  ${info.website}`}
        />
      </Page>
    </Document>
  );
}
