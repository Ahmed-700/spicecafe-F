// The printable menu (A4, two columns), drawn with @react-pdf/renderer.
// Design follows the cafe's printed-menu reference: paper background, serif
// headings (Crimson Pro), monospace prices with dotted leaders (Red Hat Mono),
// Lato body text, thin rules, a tinted highlight box and a scan-to-order card.
import { Document, Font, Page, Path, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import path from "node:path";
import QRCode from "qrcode";
import { ICON_PATHS } from "@/components/icon-paths";
import type { Block, PdfAddOnGroup, PdfItem, PdfPage, PdfSection } from "./layout";
import { addOnWraps, BOX_INNER, CELL_W, COL_WIDTH, HIGHLIGHT_PAD, nameMaxWidth, PAGE, tagsInline } from "./layout";

/* --------------------------------- fonts --------------------------------- */

let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  const f = (name: string) => path.join(process.cwd(), "assets", "fonts", name);
  Font.register({
    family: "Crimson",
    fonts: [
      { src: f("crimson-pro-latin-600-normal.woff"), fontWeight: 600 },
      { src: f("crimson-pro-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "Lato",
    fonts: [
      { src: f("lato-latin-400-normal.woff"), fontWeight: 400 },
      { src: f("lato-latin-400-italic.woff"), fontWeight: 400, fontStyle: "italic" },
      { src: f("lato-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "Mono",
    fonts: [
      { src: f("red-hat-mono-latin-500-normal.woff"), fontWeight: 500 },
      { src: f("red-hat-mono-latin-600-normal.woff"), fontWeight: 600 },
    ],
  });
  // never break words with hyphens
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

/* -------------------------------- colours -------------------------------- */

const C = {
  paper: "#FBF8F3",
  tint: "#F3EDE3",
  ink: "#1A1615",
  ink2: "#5D554F",
  muted: "#8A817A",
  rule: "#E0D8CC",
  dots: "#CEC5B8",
  accent: "#C81E30", // Spices red (the website's red text colour)
  accentSoft: "#FBEAEA",
  white: "#FFFFFF",
};

const s = StyleSheet.create({
  page: { backgroundColor: C.paper, paddingTop: PAGE.top, paddingBottom: PAGE.bottom, paddingHorizontal: PAGE.side, fontFamily: "Lato", color: C.ink },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, height: 4 },
  // first-page header
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 13, borderBottomWidth: 1.1, borderBottomColor: C.ink },
  lockup: { flexDirection: "row", alignItems: "center" },
  mark: { width: 38, height: 38, borderRadius: 8, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", marginRight: 11 },
  brand: { fontFamily: "Crimson", fontWeight: 700, fontSize: 27, lineHeight: 1, letterSpacing: -0.4 },
  brandSub: { fontFamily: "Mono", fontWeight: 500, fontSize: 6.8, letterSpacing: 1.3, textTransform: "uppercase", color: C.ink2, marginTop: 5 },
  meta: { alignItems: "flex-end" },
  pill: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.8, letterSpacing: 0.9, textTransform: "uppercase", color: C.accent, backgroundColor: C.accentSoft, paddingVertical: 2, paddingHorizontal: 5, borderRadius: 2, marginBottom: 3 },
  metaLine: { fontFamily: "Mono", fontWeight: 500, fontSize: 6.8, color: C.ink2, lineHeight: 1.5, textAlign: "right" },
  // running header (page 2+)
  runHeader: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingBottom: 9, borderBottomWidth: 1.1, borderBottomColor: C.ink },
  runBrand: { fontFamily: "Crimson", fontWeight: 700, fontSize: 18, lineHeight: 1 },
  runSub: { fontFamily: "Mono", fontWeight: 500, fontSize: 6.8, letterSpacing: 1.3, textTransform: "uppercase", color: C.ink2, marginLeft: 8, marginBottom: 1.5 },
  // columns
  columns: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, flexGrow: 1 },
  col: { width: COL_WIDTH },
  divider: { position: "absolute", top: 0, bottom: 0, left: COL_WIDTH + PAGE.gap / 2, width: 0.6, backgroundColor: C.rule },
  // section
  section: { marginBottom: 15 },
  box: { backgroundColor: C.tint, borderWidth: 0.6, borderColor: C.rule, borderLeftWidth: 2.4, borderLeftColor: C.accent, borderRadius: 2, padding: HIGHLIGHT_PAD },
  sectionHead: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", borderBottomWidth: 0.8, borderBottomColor: C.ink, paddingBottom: 3.5, marginBottom: 7 },
  sectionTitle: { fontFamily: "Crimson", fontWeight: 600, fontSize: 14.5, lineHeight: 1.15, maxWidth: "68%" },
  cont: { fontFamily: "Lato", fontStyle: "italic", fontSize: 9, color: C.muted },
  sectionNote: { fontFamily: "Mono", fontWeight: 500, fontSize: 6.3, letterSpacing: 0.4, textTransform: "uppercase", color: C.muted, textAlign: "right", maxWidth: "48%", marginBottom: 1.5 },
  // item
  item: { marginBottom: 6.5 },
  itemRow: { flexDirection: "row", alignItems: "flex-end" },
  itemNameWrap: { flexShrink: 1, flexGrow: 0, flexBasis: "auto" },
  itemName: { fontWeight: 700, fontSize: 10, lineHeight: 1.26 },
  tag: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.4, letterSpacing: 0.4, textTransform: "uppercase", color: C.accent },
  dots: { flexGrow: 1, flexShrink: 1, borderBottomWidth: 0.8, borderBottomColor: C.dots, borderBottomStyle: "dotted", marginHorizontal: 4, marginBottom: 3, minWidth: 8 },
  price: { fontFamily: "Mono", fontWeight: 500, fontSize: 8.6, color: C.ink, flexShrink: 0 },
  sizes: { fontFamily: "Mono", fontWeight: 500, fontSize: 7.2, color: C.ink2, marginTop: 1.5, lineHeight: 1.35 },
  hours: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.6, letterSpacing: 0.4, textTransform: "uppercase", color: C.accent, marginTop: 1.5 },
  cells: { flexDirection: "row", flexShrink: 0 },
  cell: { width: CELL_W, flexShrink: 0, textAlign: "right", fontFamily: "Mono", fontWeight: 500, fontSize: 8.6, color: C.ink },
  cellHead: { width: CELL_W, flexShrink: 0, textAlign: "right", fontFamily: "Mono", fontWeight: 600, fontSize: 6.4, letterSpacing: 0.4, textTransform: "uppercase", color: C.muted },
  desc: { fontSize: 7.9, lineHeight: 1.34, color: C.ink2, marginTop: 1.5 },
  // extras
  extras: { borderTopWidth: 0.6, borderTopColor: C.rule, paddingTop: 8, marginBottom: 15 },
  extrasTitle: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.8, letterSpacing: 1, textTransform: "uppercase", color: C.ink2, marginBottom: 6 },
  extrasGroup: { fontWeight: 700, fontSize: 8, color: C.ink, marginBottom: 2.5, marginTop: 1 },
  extrasRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2.5 },
  extrasName: { fontSize: 7.9, color: C.ink2, flexShrink: 1, paddingRight: 8 },
  extrasPrice: { fontFamily: "Mono", fontWeight: 500, fontSize: 7.2, color: C.ink, textAlign: "right" },
  extrasPriceBelow: { fontFamily: "Mono", fontWeight: 500, fontSize: 7.2, color: C.ink, marginTop: 1, marginBottom: 1 },
  // info card
  card: { flexDirection: "row", alignItems: "center", borderWidth: 0.9, borderColor: C.ink, backgroundColor: C.white, padding: 10, width: COL_WIDTH },
  cardText: { width: COL_WIDTH - 20 - 1.8 - 58 - 11 },
  qr: { width: 58, height: 58, borderWidth: 0.6, borderColor: C.rule, padding: 3, marginRight: 11, backgroundColor: C.white },
  cardTitle: { fontFamily: "Crimson", fontWeight: 700, fontSize: 12.5, marginBottom: 2 },
  cardCopy: { fontSize: 7.9, lineHeight: 1.38, color: C.ink2 },
  cardMeta: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.6, color: C.accent, marginTop: 3, lineHeight: 1.4 },
  // footer
  footer: { position: "absolute", left: PAGE.side, right: PAGE.side, bottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 0.9, borderTopColor: C.ink, paddingTop: 6 },
  footText: { fontFamily: "Mono", fontWeight: 500, fontSize: 6.4, color: C.muted, letterSpacing: 0.3 },
  footStrong: { fontFamily: "Mono", fontWeight: 600, fontSize: 6.4, color: C.ink2, letterSpacing: 0.3 },
});

/* ------------------------------- pieces -------------------------------- */

export type MenuPdfInfo = {
  cafeName: string;
  subtitle: string;
  edition: string; // "Menu · December 2026"
  addressLines: string[];
  hours: string | null;
  phones: string[];
  whatsapp: string | null; // display, e.g. "0349-1919877"
  website: string; // "www.spices.cafe"
  orderUrl: string; // "https://www.spices.cafe/menu"
};

function Flame({ size }: { size: number }) {
  const p = ICON_PATHS.local_fire_department;
  return (
    <Svg viewBox="0 -960 960 960" width={size} height={size}>
      <Path d={p.f ?? p.o} fill="#FF5A4E" />
    </Svg>
  );
}

function Qr({ url }: { url: string }) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) cells.push({ x, y });
  return (
    <Svg viewBox={`0 0 ${n} ${n}`} width={50} height={50}>
      {cells.map((c) => (
        <Rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1.04} height={1.04} fill={C.ink} />
      ))}
    </Svg>
  );
}

function Item({ item, width }: { item: PdfItem; width: number }) {
  const inline = tagsInline(item, width);
  return (
    <View style={s.item} wrap={false}>
      <View style={s.itemRow}>
        <View style={[s.itemNameWrap, { maxWidth: nameMaxWidth(item, width) }]}>
          {inline ? (
            <Text style={s.itemName}>
              {item.name}
              {item.tags.map((t) => (
                <Text key={t} style={s.tag}>{`  ${t}`}</Text>
              ))}
            </Text>
          ) : (
            <Text style={s.itemName}>{item.name}</Text>
          )}
        </View>
        <View style={s.dots} />
        {item.cells ? (
          <View style={s.cells}>
            {item.cells.map((c, k) => (
              <Text key={k} style={s.cell}>{c}</Text>
            ))}
          </View>
        ) : (
          <Text style={s.price}>{item.price}</Text>
        )}
      </View>
      {!inline && item.tags.length > 0 && <Text style={s.hours}>{item.tags.join("  ·  ")}</Text>}
      {item.hours && <Text style={s.hours}>{`Available ${item.hours}`}</Text>}
      {item.sizes && <Text style={s.sizes}>{item.sizes}</Text>}
      {item.desc && <Text style={s.desc}>{item.desc}</Text>}
    </View>
  );
}

function Section({ section, items, cont }: { section: PdfSection; items: PdfItem[]; cont: boolean }) {
  const body = (
    <>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>
          {section.title}
          {cont && <Text style={s.cont}> (cont.)</Text>}
        </Text>
        {section.cellLabels ? (
          <View style={[s.cells, { marginBottom: 1.5 }]}>
            {section.cellLabels.map((l) => (
              <Text key={l} style={s.cellHead}>{l}</Text>
            ))}
          </View>
        ) : (
          section.note && <Text style={s.sectionNote}>{section.note}</Text>
        )}
      </View>
      {items.map((i, k) => (
        <Item key={`${i.name}-${k}`} item={i} width={section.highlight ? BOX_INNER : COL_WIDTH} />
      ))}
    </>
  );
  return section.highlight ? <View style={[s.section, s.box]}>{body}</View> : <View style={s.section}>{body}</View>;
}

function Extras({ groups }: { groups: PdfAddOnGroup[] }) {
  return (
    <View style={s.extras} wrap={false}>
      <Text style={s.extrasTitle}>Extras &amp; Add-ons (Rs)</Text>
      {groups.map((g) => (
        <View key={g.name}>
          <Text style={s.extrasGroup}>{g.name}</Text>
          {g.lines.map((l) =>
            addOnWraps(l) ? (
              <View key={l.name} style={{ marginBottom: 2.5 }}>
                <Text style={s.extrasName}>{l.name}</Text>
                <Text style={s.extrasPriceBelow}>{l.price}</Text>
              </View>
            ) : (
              <View key={l.name} style={s.extrasRow}>
                <Text style={s.extrasName}>{l.name}</Text>
                <Text style={s.extrasPrice}>{l.price}</Text>
              </View>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

function InfoCard({ info }: { info: MenuPdfInfo }) {
  return (
    <View style={s.card} wrap={false}>
      <View style={s.qr}>
        <Qr url={info.orderUrl} />
      </View>
      <View style={s.cardText}>
        <Text style={s.cardTitle}>Order online or on WhatsApp</Text>
        <Text style={s.cardCopy}>Scan to see today&apos;s menu and prices, build your order and send it to us on WhatsApp in one tap.</Text>
        <Text style={s.cardMeta}>
          {info.orderUrl.replace(/^https?:\/\//, "")}
          {info.whatsapp ? `  ·  WhatsApp ${info.whatsapp}` : ""}
        </Text>
      </View>
    </View>
  );
}

function Blocks({ blocks, info }: { blocks: Block[]; info: MenuPdfInfo }) {
  return (
    <>
      {blocks.map((b, i) =>
        b.kind === "section" ? (
          <Section key={i} section={b.section} items={b.items} cont={b.cont} />
        ) : b.kind === "addons" ? (
          <Extras key={i} groups={b.groups} />
        ) : (
          <InfoCard key={i} info={info} />
        ),
      )}
    </>
  );
}

/* -------------------------------- document ------------------------------- */

export function MenuPdf({ pages, info }: { pages: PdfPage[]; info: MenuPdfInfo }) {
  registerFonts();
  const total = String(pages.length).padStart(2, "0");
  return (
    <Document title={`${info.cafeName} Menu`} author={info.cafeName} subject={info.edition} creator={info.website} producer={info.website}>
      {pages.map((page, i) => (
        <Page key={i} size="A4" style={s.page}>
          <View style={[s.topBar, { backgroundColor: i === 0 ? C.accent : C.ink }]} fixed />
          {i === 0 ? (
            <View style={s.header}>
              <View style={s.lockup}>
                <View style={s.mark}>
                  <Flame size={25} />
                </View>
                <View>
                  <Text style={s.brand}>{info.cafeName}</Text>
                  <Text style={s.brandSub}>{info.subtitle}</Text>
                </View>
              </View>
              <View style={s.meta}>
                <Text style={s.pill}>{info.edition}</Text>
                {info.addressLines.map((l) => (
                  <Text key={l} style={s.metaLine}>{l}</Text>
                ))}
                {info.hours && <Text style={s.metaLine}>{info.hours}</Text>}
                {info.phones.length > 0 && <Text style={s.metaLine}>{info.phones.join("  ·  ")}</Text>}
                <Text style={s.metaLine}>{info.website}</Text>
              </View>
            </View>
          ) : (
            <View style={s.runHeader}>
              <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
                <Text style={s.runBrand}>{info.cafeName}</Text>
                <Text style={s.runSub}>Full Menu</Text>
              </View>
              <Text style={[s.runSub, { marginLeft: 0 }]}>{info.edition}</Text>
            </View>
          )}
          <View style={s.columns}>
            <View style={s.divider} />
            <View style={s.col}>
              <Blocks blocks={page.columns[0]} info={info} />
            </View>
            <View style={s.col}>
              <Blocks blocks={page.columns[1]} info={info} />
            </View>
          </View>
          <View style={s.footer} fixed>
            <Text style={s.footText}>
              All prices in Rs{info.whatsapp ? `  ·  Order on WhatsApp ${info.whatsapp}` : ""}  ·  {info.website}
            </Text>
            <Text style={s.footStrong}>{`PAGE ${String(i + 1).padStart(2, "0")} / ${total}`}</Text>
          </View>
        </Page>
      ))}
    </Document>
  );
}
