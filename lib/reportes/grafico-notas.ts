import { View, parse } from "vega";
import { compile } from "vega-lite";
import sharp from "sharp";

export const RANGOS_NOTAS = [
  { etiqueta: "0–1,99", desde: 0, hasta: 2 },
  { etiqueta: "2–3,99", desde: 2, hasta: 4 },
  { etiqueta: "4–5,99", desde: 4, hasta: 6 },
  { etiqueta: "6–7,99", desde: 6, hasta: 8 },
  { etiqueta: "8–10", desde: 8, hasta: 10 },
] as const;

const COLORES_RANGO = ["#c35b50", "#d9874e", "#d0ab45", "#4c9b79", "#3979a8"];

export function distribuirNotas(notas: readonly number[]) {
  return RANGOS_NOTAS.map(({ etiqueta, desde, hasta }, indice) => ({
    etiqueta,
    cantidad: notas.filter((nota) =>
      Number.isFinite(nota) && nota >= desde &&
      (indice === RANGOS_NOTAS.length - 1 ? nota <= hasta : nota < hasta)
    ).length,
  }));
}

export async function generarGraficoNotasPNG(notas: readonly number[]) {
  const distribucion = distribuirNotas(notas);
  const rangos = RANGOS_NOTAS.map(({ etiqueta }) => etiqueta);
  const valores = distribucion.map(({ etiqueta, cantidad }) => ({ rango: etiqueta, cantidad }));
  const total = notas.filter((nota) => Number.isFinite(nota) && nota >= 0 && nota <= 10).length;
  const especificacion = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    width: 760,
    height: 380,
    padding: { left: 12, right: 12, top: 12, bottom: 8 },
    title: {
      text: "Distribución de calificaciones",
      subtitle: `${total} ${total === 1 ? "entrega corregida" : "entregas corregidas"} · escala de 0 a 10`,
      anchor: "start",
      color: "#18324f",
      font: "sans-serif",
      fontSize: 21,
      subtitleColor: "#63758a",
      subtitleFont: "sans-serif",
      subtitleFontSize: 12,
      offset: 14,
    },
    data: { values: valores },
    layer: [
      { mark: { type: "bar", cornerRadiusTopLeft: 6, cornerRadiusTopRight: 6, tooltip: true } },
      {
        mark: { type: "text", dy: -9, font: "sans-serif", fontSize: 14, fontWeight: "bold", color: "#283c50" },
        encoding: { text: { field: "cantidad", type: "quantitative", format: "d" } },
      },
    ],
    encoding: {
      x: {
        field: "rango",
        type: "nominal",
        sort: rangos,
        axis: { title: "Rango de nota", labelAngle: 0, labelPadding: 8, titlePadding: 15, labelFontSize: 12 },
      },
      y: {
        field: "cantidad",
        type: "quantitative",
        scale: { domainMin: 0, nice: true },
        axis: { title: "Cantidad de notas", format: "d", tickMinStep: 1, grid: true, titlePadding: 13, labelFontSize: 11 },
      },
      color: {
        field: "rango",
        type: "nominal",
        sort: rangos,
        scale: { domain: rangos, range: COLORES_RANGO },
        legend: { title: "Rango de nota", orient: "bottom", direction: "horizontal", columns: 5, labelLimit: 110, symbolType: "square", symbolSize: 100, titleFontSize: 12, labelFontSize: 11 },
      },
    },
    config: {
      background: "#ffffff",
      font: "sans-serif",
      view: { stroke: null },
      axis: { domainColor: "#9aa9b8", tickColor: "#9aa9b8", labelColor: "#536578", titleColor: "#34495e", gridColor: "#e7edf3", gridOpacity: 1 },
      legend: { labelColor: "#536578", titleColor: "#34495e", padding: 6, columnPadding: 14, rowPadding: 8 },
    },
  };

  const { spec } = compile(especificacion as never);
  const view = new View(parse(spec), { renderer: "none" });
  try {
    await view.runAsync();
    const svg = await view.toSVG();
    return sharp(Buffer.from(svg)).png().toBuffer();
  } finally {
    view.finalize();
  }
}
