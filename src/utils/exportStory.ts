import { jsPDF } from 'jspdf';
import { Message } from '@/hooks/useChat';

export function exportToTxt(title: string, messages: Message[]): void {
  const content = messages
    .filter((m) => m.role === 'assistant')
    .map((m) => m.content)
    .join('\n\n---\n\n');

  const fullContent = `${title}\n${'='.repeat(title.length)}\n\n${content}`;

  const blob = new Blob([fullContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[^a-z0-9]/gi, '_')}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPdf(title: string, messages: Message[]): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let yPosition = margin;

  // Title
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(title, maxWidth);
  doc.text(titleLines, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += titleLines.length * 10 + 10;

  // Separator
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 15;

  // Content
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');

  const content = messages
    .filter((m) => m.role === 'assistant')
    .map((m) => m.content)
    .join('\n\n---\n\n');

  const paragraphs = content.split('\n\n');

  for (const paragraph of paragraphs) {
    const lines = doc.splitTextToSize(paragraph.trim(), maxWidth);

    for (const line of lines) {
      if (yPosition > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }

      if (line === '---') {
        doc.setDrawColor(200);
        doc.line(margin + 20, yPosition, pageWidth - margin - 20, yPosition);
        yPosition += 10;
      } else {
        doc.text(line, margin, yPosition);
        yPosition += 6;
      }
    }

    yPosition += 4; // Extra space between paragraphs
  }

  doc.save(`${title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
}

export function shareText(text: string, title?: string): Promise<void> {
  if (navigator.share) {
    return navigator.share({
      title: title || 'Light Novel Studio',
      text,
    });
  }
  // Fallback to clipboard
  return navigator.clipboard.writeText(text);
}
