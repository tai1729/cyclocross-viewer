import { ImageResponse } from "next/og";
import { fetchMeetById } from "@/lib/dataSource";
import { formatMeetName } from "@/lib/meetName";
import { getSharedRace, getSharedView } from "@/lib/sharedRider";
import { buildGapLines, getTitleLayout, type GapLine } from "@/lib/shareImage";
import { loadShareImageFont } from "@/lib/shareImageFont";

export const runtime = "nodejs";

// app/globals.css の配色と同じ値（画像の中では CSS 変数を使えない）
const INK = "#17160f";
const PAPER = "#f7f5ef";
const LINE = "#e2ddcd";
const MUTED = "#6b685d";
const FLAG = "#a83a12";
const SITE_NAME = "AJOCC ラップビューア";
const HOME_TITLE = ["シクロクロスを、", "ラップで読む。"] as const;
const HOME_TEXT = "大会結果と順位・タイムをグラフで";
const CHART = { left: 576, top: 140, width: 528, height: 340 } as const;

/** サイトのアイコンと同じ自転車。 */
function Bike({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1254 1254">
      <circle cx="716" cy="1175" r="446" fill="none" stroke={color} strokeWidth="102" />
      <path
        fill={color}
        d="M0 396H470L418 222Q412 189 442 189H886Q904 189 912 205L982 345Q993 366 993 390A116 116 0 0 1 877 505H774Q760 505 760 491V425Q760 411 774 411H860Q888 408 885 378L835 280H543L671 680L820 1254H711L587 802L525 605L0 1018V895L494 501L490 487H0Z"
      />
    </svg>
  );
}

function Brand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30, color: INK }}>
      <div style={{ display: "flex", width: 60, height: 60, borderRadius: 14, overflow: "hidden", background: FLAG }}>
        <Bike size={60} color={PAPER} />
      </div>
      {SITE_NAME}
    </div>
  );
}

function GapChart({ lines, focusId }: { lines: readonly GapLine[]; focusId: string | null }) {
  const focus = lines.find(({ riderId }) => riderId === focusId);
  const pad = 16;
  return (
    <svg
      width={CHART.width + pad * 2}
      height={CHART.height + pad * 2}
      viewBox={`${-pad} ${-pad} ${CHART.width + pad * 2} ${CHART.height + pad * 2}`}
      style={{ position: "absolute", left: CHART.left - pad, top: CHART.top - pad }}
    >
      {lines.map(({ riderId, path }) => (
        <path key={riderId} d={path} fill="none" stroke={INK} strokeOpacity={focus ? 0.2 : 0.4} strokeWidth="2.5" strokeLinejoin="round" />
      ))}
      {focus ? <path d={focus.path} fill="none" stroke={FLAG} strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" /> : null}
      {focus ? <circle cx={focus.end.x} cy={focus.end.y} r="14" fill={FLAG} /> : null}
    </svg>
  );
}

/** 文字はすべて大会データから作る（URL の文字をそのまま画像に載せない）。 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const meetId = searchParams.get("meet");
  const categoryId = searchParams.get("category");
  const riderId = searchParams.get("rider");
  const meet = meetId ? await fetchMeetById(meetId).catch(() => null) : null;
  const [view, shared] = meet
    ? await Promise.all([getSharedView(meet, categoryId, riderId), getSharedRace(meet, categoryId)])
    : [null, null];
  const rider = view?.rider ?? null;
  const lines = shared ? buildGapLines(shared.race, CHART, riderId) : [];
  const title = meet ? formatMeetName(meet.meetName) : "";
  const dateLine = meet ? `${meet.meetDate.replaceAll("-", ".")}　${meet.series}` : "";
  const chartLabel = lines.length > 0 && shared ? `${shared.categoryName}　先頭とのタイム差` : "";
  const riderLine = rider ? `${view?.categoryName}　${rider.starters}名中` : "";
  const text = [SITE_NAME, ...HOME_TITLE, HOME_TEXT, title, dateLine, chartLabel, riderLine, rider?.name, rider?.positionLabel].join("");
  const font = await loadShareImageFont(text);
  const textWidth = lines.length > 0 ? CHART.left - 64 - 56 : 560;
  const titleLayout = getTitleLayout(title, textWidth);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: PAPER, color: INK, ...(font ? { fontFamily: "Share" } : {}) }}>
        {lines.length > 0 ? null : (
          <div style={{ display: "flex", position: "absolute", left: 610, top: 10 }}>
            <Bike size={740} color={FLAG} />
            <div style={{ position: "absolute", left: 0, top: 0, width: 240, height: 740, backgroundImage: `linear-gradient(to right, ${PAPER} 10%, rgba(247, 245, 239, 0))` }} />
          </div>
        )}
        {lines.length > 0 ? (
          <div style={{ position: "absolute", left: CHART.left - 32, top: 64, width: CHART.width + 64, height: CHART.top + CHART.height - 64 + 32, borderRadius: 24, border: `2px solid ${LINE}`, background: "#ffffff" }} />
        ) : null}
        {lines.length > 0 ? <GapChart lines={lines} focusId={riderId} /> : null}
        {chartLabel ? (
          <div style={{ display: "flex", position: "absolute", right: 96, top: 84, fontSize: 24, color: MUTED }}>{chartLabel}</div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "64px 64px 56px" }}>
          <Brand />
          {rider ? (
            <div style={{ display: "flex", flexDirection: "column", width: textWidth }}>
              <div style={{ display: "flex", fontSize: 28, color: MUTED }}>{riderLine}</div>
              <div style={{ display: "flex", fontSize: rider.positionLabel.length > 4 ? 66 : 168, lineHeight: 1.15, color: FLAG }}>{rider.positionLabel}</div>
              <div style={{ display: "flex", fontSize: [...rider.name].length > 9 ? 44 : 60, lineHeight: 1.25 }}>{rider.name}</div>
            </div>
          ) : meet ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 20, width: textWidth }}>
              <div style={{ display: "flex", fontSize: 28, color: FLAG }}>{dateLine}</div>
              <div style={{ display: "flex", fontSize: titleLayout.fontSize, wordBreak: titleLayout.keepWords ? "keep-all" : "break-word", lineHeight: 1.3 }}>{title}</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", fontSize: 80, lineHeight: 1.3 }}>
              {HOME_TITLE.map((line) => <div key={line} style={{ display: "flex" }}>{line}</div>)}
            </div>
          )}
          <div style={{ display: "block", width: lines.length > 0 ? 1072 : 530, fontSize: 26, color: MUTED, lineHeight: 1.4 }}>
            {rider ? `${meet?.meetDate.replaceAll("-", ".")}　${title}` : meet ? "" : HOME_TEXT}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      ...(font ? { fonts: [{ name: "Share", data: font, weight: 800 as const, style: "normal" as const }] } : {}),
      headers: { "Cache-Control": font ? "public, max-age=600, s-maxage=3600" : "public, max-age=60" },
    },
  );
}
