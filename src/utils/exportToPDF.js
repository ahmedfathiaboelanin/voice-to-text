import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export const containsArabic = (text = "") => /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);

export const sanitizeFilename = (name = "transcript") => {
  const cleaned = String(name || "transcript").trim().replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").slice(0, 80);
  return cleaned || "transcript";
};

/**
 * Why the old code broke Arabic:
 * jsPDF's built-in fonts (helvetica/times) have no Arabic glyphs and jsPDF
 * does no Arabic shaping / bidi reordering, so Arabic came out as
 * disconnected, reversed, or "????".
 *
 * Fix: let the BROWSER render the text (it shapes Arabic + handles RTL
 * perfectly), snapshot it with html2canvas, and embed the snapshot in jsPDF.
 * Result: Arabic, mixed Arabic/English, and RTL all look exactly like on screen.
 */
export const exportToPDF = async (content, title = "transcript") => {
  const text = Array.isArray(content) ? content.join("\n") : String(content || "");
  if (!text.trim()) return false;

  const safeTitle = sanitizeFilename(title);
  const isArabic = containsArabic(text + " " + safeTitle);
  const now = new Date();
  const dateStr = now.toLocaleString(isArabic ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // ---- Build an off-screen, print-styled document (plain hex colors only:
  // html2canvas cannot parse oklch/lab from Tailwind v4) ----
  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-9999px";
  wrapper.style.top = "0";
  wrapper.style.width = "794px"; // A4 @ 96dpi
  wrapper.style.background = "#ffffff";
  wrapper.style.color = "#111827";
  wrapper.style.fontFamily = "'Cairo','Tajawal','Segoe UI',Arial,sans-serif";
  wrapper.style.padding = "0";
  wrapper.style.margin = "0";

  const page = document.createElement("div");
  page.style.padding = "48px 52px";
  page.style.background = "#ffffff";

  page.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <div style="font-size:15px;font-weight:800;letter-spacing:2px;color:#4338ca;">TRANSRECIO</div>
      <div style="font-size:11px;color:#6b7280;">${dateStr}</div>
    </div>
    <div style="font-size:24px;font-weight:800;color:#1e1b4b;margin:6px 0 2px;line-height:1.5;word-break:break-word;">${escapeHtml(safeTitle)}</div>
    <div style="font-size:11px;color:#6b7280;margin-bottom:14px;">${isArabic ? "نسخة صوتية محفوظة" : "Voice transcript"} &bull; ${escapeHtml(String(countWords(text)))} ${isArabic ? "كلمة" : "words"}</div>
    <div style="height:2px;background:#4338ca;border-radius:2px;margin-bottom:20px;"></div>
    <div dir="${isArabic ? "rtl" : "ltr"}" style="font-size:16px;line-height:2.1;color:#111827;white-space:pre-wrap;word-break:break-word;text-align:${isArabic ? "right" : "left"};">${escapeHtml(text)}</div>
    <div style="margin-top:28px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:10px;color:#9ca3af;display:flex;justify-content:space-between;">
      <span>TRANSRECIO &mdash; EchoScribe</span>
      <span>${escapeHtml(dateStr)}</span>
    </div>
  `;

  wrapper.appendChild(page);
  document.body.appendChild(wrapper);

  try {
    // Wait a tick so webfonts apply
    await document.fonts?.ready?.catch(() => {});
    await new Promise((r) => setTimeout(r, 120));

    const canvas = await html2canvas(page, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageW = 210;
    const pageH = 297;
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    let heightLeft = imgH;
    let position = 0;
    let pageNo = 1;
    const totalPages = Math.max(1, Math.ceil(imgH / pageH));

    pdf.addImage(imgData, "PNG", 0, position, imgW, imgH);
    // footer: latin digits only (safe for jsPDF core fonts)
    pdf.setFontSize(9);
    pdf.setTextColor(140);
    pdf.text(`Page ${pageNo} / ${totalPages}`, pageW / 2, pageH - 8, { align: "center" });
    heightLeft -= pageH;

    while (heightLeft > 1) {
      position -= pageH;
      pageNo += 1;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, position, imgW, imgH);
      pdf.setFontSize(9);
      pdf.setTextColor(140);
      pdf.text(`Page ${pageNo} / ${totalPages}`, pageW / 2, pageH - 8, { align: "center" });
      heightLeft -= pageH;
    }

    pdf.save(`${safeTitle} transcript.pdf`);
    return true;
  } catch (err) {
    console.error("PDF export failed, falling back to print:", err);
    printTranscript(text, safeTitle);
    return true;
  } finally {
    document.body.removeChild(wrapper);
  }
};

/**
 * Vector-quality alternative (100% Arabic-safe): opens a clean print view so
 * the user can "Save as PDF" from the browser. Text stays selectable.
 */
export const printTranscript = (content, title = "transcript") => {
  const text = Array.isArray(content) ? content.join("\n") : String(content || "");
  if (!text.trim()) return false;
  const safeTitle = sanitizeFilename(title);
  const isArabic = containsArabic(text + " " + safeTitle);
  const dateStr = new Date().toLocaleString(isArabic ? "ar-EG" : "en-US");
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return false;
  win.document.write(`<!doctype html><html lang="${isArabic ? "ar" : "en"}" dir="${isArabic ? "rtl" : "ltr"}">
<head><meta charset="utf-8"><title>${escapeHtml(safeTitle)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
 body{font-family:'Cairo','Tajawal','Segoe UI',Arial,sans-serif;color:#111827;margin:0;padding:48px;--x:1;}
 .brand{color:#4338ca;font-weight:800;letter-spacing:2px;font-size:14px;}
 h1{color:#1e1b4b;font-size:26px;margin:8px 0 4px;line-height:1.6;word-break:break-word;}
 .meta{color:#6b7280;font-size:12px;margin-bottom:12px;}
 hr{border:none;height:2px;background:#4338ca;border-radius:2px;margin:0 0 20px;}
 .body{font-size:16px;line-height:2.1;white-space:pre-wrap;word-break:break-word;text-align:${isArabic ? "right" : "left"};}
 .foot{margin-top:30px;padding-top:10px;border-top:1px solid #e5e7eb;color:#9ca3af;font-size:11px;display:flex;justify-content:space-between;}
 @media print{body{padding:0;} .no-print{display:none;}}
</style></head>
<body>
<div class="brand">TRANSRECIO</div>
<h1>${escapeHtml(safeTitle)}</h1>
<div class="meta">${escapeHtml(dateStr)} &bull; ${countWords(text)} ${isArabic ? "كلمة" : "words"}</div>
<hr>
<div class="body">${escapeHtml(text)}</div>
<div class="foot"><span>TRANSRECIO &mdash; EchoScribe</span><span>${escapeHtml(dateStr)}</span></div>
<script>window.onload=()=>{window.print();};</script>
</body></html>`);
  win.document.close();
  return true;
};

export const exportToTXT = (content, title = "transcript") => {
  const text = Array.isArray(content) ? content.join("\n") : String(content || "");
  if (!text.trim()) return false;
  const blob = new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" });
  downloadBlob(blob, `${sanitizeFilename(title)} transcript.txt`);
  return true;
};

export const exportToDOC = (content, title = "transcript") => {
  const text = Array.isArray(content) ? content.join("\n") : String(content || "");
  if (!text.trim()) return false;
  const safeTitle = sanitizeFilename(title);
  const isArabic = containsArabic(text);
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${escapeHtml(safeTitle)}</title></head><body dir="${isArabic ? "rtl" : "ltr"}" style="font-family:Cairo,Arial;"><h1>${escapeHtml(safeTitle)}</h1><p>${escapeHtml(text).replace(/\n/g, "<br>")}</p></body></html>`;
  const blob = new Blob(["\uFEFF" + html], { type: "application/msword;charset=utf-8" });
  downloadBlob(blob, `${safeTitle} transcript.doc`);
  return true;
};

export const copyText = async (content) => {
  const text = Array.isArray(content) ? content.join("\n") : String(content || "");
  if (!text.trim()) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(ta);
    }
  }
};

export const countWords = (text = "") => {
  const s = Array.isArray(text) ? text.join(" ") : String(text || "");
  const w = s.trim().split(/\s+/).filter(Boolean);
  return w.length;
};

export const countChars = (text = "") => {
  const s = Array.isArray(text) ? text.join(" ") : String(text || "");
  return s.length;
};

export const readingTimeMinutes = (text = "") => Math.max(1, Math.ceil(countWords(text) / 200));

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 500);
}

function escapeHtml(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
