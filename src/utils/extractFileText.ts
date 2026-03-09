import * as pdfjsLib from "pdfjs-dist";

// Use CDN worker to avoid bundling issues
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

type PdfJsTextItem = {
  str?: string;
};

export async function extractFileText(file: File): Promise<string> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return extractPdfText(file);
  }
  // TXT and other text files
  return file.text();
}

async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  const maxPages = Math.min(pdf.numPages, 50); // Limit to 50 pages
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => (item as PdfJsTextItem).str ?? "")
      .join(" ");
    pages.push(text);
  }

  return pages.join("\n\n");
}

export function isValidUploadFile(file: File): boolean {
  const validTypes = [
    "application/pdf",
    "text/plain",
    "text/markdown",
    "text/csv",
  ];
  const validExtensions = [".pdf", ".txt", ".md", ".csv", ".text"];
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  return validTypes.includes(file.type) || validExtensions.includes(ext);
}

export function getFileIcon(file: File): "pdf" | "text" {
  return file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "text";
}
