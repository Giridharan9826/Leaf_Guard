import type { AnalysisResult } from "./types";

interface ReportInput {
  result: AnalysisResult;
  image?: string; // JPEG data URL
  createdAt?: string;
  fileName?: string;
}

// jsPDF's built-in fonts only cover Latin-1, so normalise common typographic characters.
function clean(s: string): string {
  return (s ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF]/g, "-")
    .replace(/[^\x00-\xFF]/g, "");
}

function imageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 4, h: 3 });
    img.src = src;
  });
}

export async function downloadReport({ result, image, createdAt, fileName }: ReportInput) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const M = 16;
  const CW = W - M * 2;
  let y = 0;

  const drawHeader = () => {
    doc.setFillColor(6, 78, 59);
    doc.rect(0, 0, W, 26, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("LeafGuard AI", M, 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Plant Leaf Analysis Report", M, 19);
  };
  const drawFooter = (page: number, total: number) => {
    doc.setFontSize(8);
    doc.setTextColor(110, 120, 115);
    const note =
      "AI-generated guidance for information only. It is not a substitute for a diagnosis by a qualified agronomist or plant pathologist.";
    doc.text(doc.splitTextToSize(note, CW - 20), M, H - 11);
    doc.text(`Page ${page} of ${total}`, W - M, H - 7, { align: "right" });
  };
  const ensure = (needed: number) => {
    if (y + needed > H - 20) {
      doc.addPage();
      drawHeader();
      y = 36;
    }
  };

  drawHeader();
  y = 36;

  const date = createdAt ? new Date(createdAt) : new Date();
  doc.setTextColor(90, 100, 95);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Generated: ${date.toLocaleString()}`, M, y);
  if (fileName) doc.text(clean(`Image: ${fileName}`).slice(0, 70), W - M, y, { align: "right" });
  y += 8;

  // Summary block (image + key facts)
  let textX = M;
  let blockH = 0;
  if (image) {
    try {
      const { w, h } = await imageSize(image);
      const maxW = 60;
      const maxH = 60;
      const ratio = Math.min(maxW / w, maxH / h);
      const iw = w * ratio;
      const ih = h * ratio;
      doc.addImage(image, "JPEG", M, y, iw, ih);
      textX = M + iw + 8;
      blockH = ih;
    } catch {
      /* skip image if it cannot be embedded */
    }
  }

  const statusLabel =
    result.status === "healthy" ? "Healthy" : result.status === "infected" ? "Infected" : "Undetermined";
  const rows: [string, string][] = [
    ["Plant", result.plantName],
    ["Condition", result.diseaseName],
    ["Status", statusLabel],
    ["AI confidence", result.identifiable ? `${Math.round(result.confidence)}%` : "n/a"],
    ["Severity", result.severity === "unknown" ? "n/a" : result.severity],
  ];
  let ry = y + 5;
  doc.setFontSize(11);
  for (const [k, v] of rows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(6, 78, 59);
    doc.text(`${k}:`, textX, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 40, 35);
    const lines = doc.splitTextToSize(clean(v || "-"), W - M - textX - 30);
    doc.text(lines, textX + 32, ry);
    ry += Math.max(7, lines.length * 5.5);
  }
  y += Math.max(blockH, ry - y) + 8;

  const heading = (t: string) => {
    ensure(14);
    doc.setFillColor(220, 245, 232);
    doc.rect(M, y - 5, CW, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(6, 78, 59);
    doc.text(t, M + 3, y + 0.8);
    y += 9;
  };
  const paragraph = (t: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(35, 45, 40);
    const lines: string[] = doc.splitTextToSize(clean(t), CW);
    for (const line of lines) {
      ensure(6);
      doc.text(line, M, y);
      y += 5.2;
    }
    y += 3;
  };
  const bullets = (items: string[]) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(35, 45, 40);
    for (const item of items) {
      const lines: string[] = doc.splitTextToSize(clean(item), CW - 7);
      ensure(lines.length * 5.2 + 1);
      doc.setFillColor(16, 185, 129);
      doc.circle(M + 1.6, y - 1.2, 0.9, "F");
      lines.forEach((l, i) => {
        doc.text(l, M + 6, y + i * 5.2);
      });
      y += lines.length * 5.2 + 1.6;
    }
    y += 3;
  };

  if (result.description) {
    heading("Overview");
    paragraph(result.description);
  }
  if (result.symptoms.length) {
    heading("Visible symptoms");
    bullets(result.symptoms);
  }
  if (result.causes.length) {
    heading("Possible causes");
    bullets(result.causes);
  }
  if (result.treatment.length) {
    heading("Recommended treatment");
    bullets(result.treatment);
  }
  if (result.prevention.length) {
    heading("Prevention");
    bullets(result.prevention);
  }
  if (result.notes) {
    heading("Notes from the AI");
    paragraph(result.notes);
  }

  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    drawFooter(p, total);
  }

  const slug = (result.plantName || "leaf").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  doc.save(`leafguard-report-${slug || "leaf"}-${date.toISOString().slice(0, 10)}.pdf`);
}
