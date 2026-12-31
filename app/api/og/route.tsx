import { ImageResponse } from "next/og";
import { fetchMeetById } from "@/lib/dataSource";
import { formatMeetName } from "@/lib/meetName";
import { getSharedView } from "@/lib/sharedRider";

export const runtime = "nodejs";

/** 文字はすべて大会データから作る（URL の文字をそのまま画像に載せない）。 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const meetId = searchParams.get("meet");
  const meet = meetId ? await fetchMeetById(meetId).catch(() => null) : null;
  const view = meet
    ? await getSharedView(meet, searchParams.get("category"), searchParams.get("rider"))
    : null;
  const title = meet ? formatMeetName(meet.meetName) : "シクロクロスの大会結果とラップをグラフで比べる";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          padding: 64, background: "#f7f5ef", color: "#17160f", borderLeft: "24px solid #a83a12",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, color: "#6b685d" }}>
          {meet ? `${meet.meetDate}　${meet.series}` : "AJOCC公認シクロクロス"}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: title.length > 36 ? 48 : 60, fontWeight: 700, lineHeight: 1.3 }}>{title}</div>
          {view ? (
            <div style={{ display: "flex", fontSize: 44, color: "#a83a12" }}>
              {view.rider
                ? `${view.categoryName}　${view.rider.name}　${view.rider.positionLabel} / ${view.rider.starters}名`
                : view.categoryName}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>AJOCC ラップビューア</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" } },
  );
}
