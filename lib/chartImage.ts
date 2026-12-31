const PADDING = 16;
const LINE_HEIGHT = 18;
const SCALE = 2;

export interface ChartImageLegendItem {
  label: string;
  color: string;
  dash?: string;
}

/** 画像にした SVG はページの CSS を参照できないため、変数を実際の値に置き換える。 */
function resolveCssVariables(markup: string): string {
  const styles = getComputedStyle(document.documentElement);
  return markup.replace(/var\((--[\w-]+)\)/g, (match, name: string) =>
    styles.getPropertyValue(name).trim().replaceAll('"', "'") || match,
  );
}

/** 表示中のグラフ（SVG）に、見出しと線の凡例を付けて PNG にする。 */
export async function renderChartPng(
  svg: SVGSVGElement,
  lines: readonly string[],
  legend: readonly ChartImageLegendItem[],
): Promise<Blob> {
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("font-family", "sans-serif");
  const url = URL.createObjectURL(
    new Blob([resolveCssVariables(new XMLSerializer().serializeToString(clone))], { type: "image/svg+xml" }),
  );
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const top = PADDING + lines.length * LINE_HEIGHT + 8;
    const canvas = document.createElement("canvas");
    canvas.width = (width + PADDING * 2) * SCALE;
    canvas.height = (top + height + legend.length * LINE_HEIGHT + PADDING * 2) * SCALE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas-unavailable");
    context.scale(SCALE, SCALE);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textBaseline = "top";
    lines.forEach((line, index) => {
      context.fillStyle = index === 0 ? "#17160f" : "#6b685d";
      context.font = `${index === 0 ? "bold 14px" : "12px"} sans-serif`;
      context.fillText(line, PADDING, PADDING + index * LINE_HEIGHT, width);
    });
    context.drawImage(image, PADDING, top, width, height);
    context.font = "12px sans-serif";
    legend.forEach((item, index) => {
      const y = top + height + PADDING / 2 + index * LINE_HEIGHT;
      context.strokeStyle = item.color;
      context.lineWidth = 2;
      context.setLineDash(item.dash?.split(/[ ,]+/).map(Number).filter(Number.isFinite) ?? []);
      context.beginPath();
      context.moveTo(PADDING, y + 6);
      context.lineTo(PADDING + 24, y + 6);
      context.stroke();
      context.fillStyle = "#17160f";
      context.fillText(item.label, PADDING + 32, y, width - 32);
    });
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png-failed"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
