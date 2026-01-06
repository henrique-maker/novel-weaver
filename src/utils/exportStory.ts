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

/**
 * Export only AI-generated story chapters (approved content)
 * Filters out meta-commentary, plans, and focuses on pure narrative
 */
export function exportApprovedChaptersPdf(title: string, messages: Message[]): void {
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
  let chapterCount = 0;

  // Title
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(title, maxWidth);
  doc.text(titleLines, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += titleLines.length * 10 + 5;

  // Subtitle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(128);
  doc.text('Trechos Aprovados', pageWidth / 2, yPosition, { align: 'center' });
  doc.setTextColor(0);
  yPosition += 10;

  // Separator
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 15;

  // Check if there are manually approved messages
  const hasManualApprovals = messages.some(m => m.approved === true);

  // Filter messages based on approval status
  const storyMessages = messages.filter((m) => {
    if (m.role !== 'assistant') return false;
    
    // If there are manual approvals, only include those
    if (hasManualApprovals) {
      return m.approved === true;
    }
    
    // Otherwise, fall back to automatic filtering
    // Skip messages that are clearly meta/planning content
    const metaPatterns = [
      /^(aqui está|segue|vou|posso|entendi|ok|certo|perfeito)/i,
      /^(plano|análise|resumo|observação|nota):/i,
      /\*\*(plano|análise|estrutura|outline)\*\*/i,
      /^#{1,3}\s*(plano|análise|estrutura)/i,
    ];
    
    const isMetaContent = metaPatterns.some(pattern => pattern.test(m.content.trim()));
    
    // Must have substantial content (at least 200 chars to be considered a chapter)
    const hasSubstantialContent = m.content.length > 200;
    
    return hasSubstantialContent && !isMetaContent;
  });

  if (storyMessages.length === 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'italic');
    doc.text('Nenhum trecho de história aprovado encontrado.', margin, yPosition);
  } else {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');

    for (const message of storyMessages) {
      chapterCount++;
      
      // Chapter header
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = margin;
      }
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(`Trecho ${chapterCount}`, margin, yPosition);
      yPosition += 8;
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      
      const paragraphs = message.content.split('\n\n');

      for (const paragraph of paragraphs) {
        if (!paragraph.trim()) continue;
        
        const lines = doc.splitTextToSize(paragraph.trim(), maxWidth);

        for (const line of lines) {
          if (yPosition > pageHeight - margin) {
            doc.addPage();
            yPosition = margin;
          }
          doc.text(line, margin, yPosition);
          yPosition += 5.5;
        }
        yPosition += 3;
      }

      // Add separator between chapters
      if (chapterCount < storyMessages.length) {
        yPosition += 5;
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = margin;
        }
        doc.setDrawColor(180);
        doc.line(margin + 30, yPosition, pageWidth - margin - 30, yPosition);
        yPosition += 15;
      }
    }
  }

  // Footer with chapter count
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(
      `Página ${i} de ${totalPages} | ${chapterCount} trecho(s)`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  doc.save(`${title.replace(/[^a-z0-9]/gi, '_')}_trechos_aprovados.pdf`);
}

/**
 * Export full conversation history with clear role indicators
 * Useful for sharing with other AIs or for review
 */
export function exportConversationHistoryPdf(title: string, messages: Message[]): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2 - 10; // Extra margin for role indicator
  let yPosition = margin;

  // Title
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(title, maxWidth);
  doc.text(titleLines, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += titleLines.length * 10 + 5;

  // Subtitle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(128);
  doc.text('Histórico Completo da Conversa', pageWidth / 2, yPosition, { align: 'center' });
  doc.setTextColor(0);
  yPosition += 10;

  // Separator
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 15;

  // Legend
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text('📝 VOCÊ = Suas mensagens  |  🤖 IA = Respostas da IA', margin, yPosition);
  doc.setTextColor(0);
  yPosition += 12;

  if (messages.length === 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'italic');
    doc.text('Nenhuma mensagem na conversa.', margin, yPosition);
  } else {
    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      const isUser = message.role === 'user';
      
      // Check if we need a new page for the header
      if (yPosition > pageHeight - 30) {
        doc.addPage();
        yPosition = margin;
      }

      // Role indicator with styling
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      
      if (isUser) {
        doc.setTextColor(30, 100, 180); // Blue for user
        doc.text(`[VOCÊ] Mensagem #${i + 1}`, margin, yPosition);
      } else {
        doc.setTextColor(50, 150, 80); // Green for AI
        doc.text(`[IA] Resposta #${i + 1}`, margin, yPosition);
      }
      
      doc.setTextColor(0);
      yPosition += 6;

      // Draw a subtle background line to indicate the message block
      doc.setDrawColor(isUser ? 200 : 220, isUser ? 220 : 240, isUser ? 240 : 220);
      doc.setLineWidth(0.5);
      doc.line(margin, yPosition - 1, margin + 3, yPosition - 1);
      doc.setLineWidth(0.2);
      yPosition += 2;

      // Message content
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      
      const paragraphs = message.content.split('\n');
      
      for (const paragraph of paragraphs) {
        if (!paragraph.trim()) {
          yPosition += 2;
          continue;
        }
        
        const lines = doc.splitTextToSize(paragraph, maxWidth);

        for (const line of lines) {
          if (yPosition > pageHeight - margin) {
            doc.addPage();
            yPosition = margin;
          }
          doc.text(line, margin + 5, yPosition);
          yPosition += 4.5;
        }
      }

      yPosition += 8; // Space between messages
      
      // Separator line between messages
      if (i < messages.length - 1) {
        if (yPosition > pageHeight - 15) {
          doc.addPage();
          yPosition = margin;
        }
        doc.setDrawColor(230);
        doc.setLineWidth(0.3);
        doc.line(margin + 10, yPosition - 4, pageWidth - margin - 10, yPosition - 4);
      }
    }
  }

  // Footer with message count
  const totalPages = doc.getNumberOfPages();
  const userCount = messages.filter(m => m.role === 'user').length;
  const aiCount = messages.filter(m => m.role === 'assistant').length;
  
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(
      `Página ${i}/${totalPages} | ${userCount} msg usuário, ${aiCount} msg IA`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  doc.save(`${title.replace(/[^a-z0-9]/gi, '_')}_historico_conversa.pdf`);
}

/**
 * Export conversation history as TXT (simpler format for other AIs)
 */
export function exportConversationHistoryTxt(title: string, messages: Message[]): void {
  let content = `${title}\n${'='.repeat(title.length)}\nHistórico Completo da Conversa\n\n`;
  content += `Legenda: [VOCÊ] = Suas mensagens | [IA] = Respostas da IA\n`;
  content += `${'─'.repeat(50)}\n\n`;

  messages.forEach((msg, index) => {
    const roleLabel = msg.role === 'user' ? '[VOCÊ]' : '[IA]';
    content += `${roleLabel} Mensagem #${index + 1}\n`;
    content += `${'─'.repeat(30)}\n`;
    content += `${msg.content}\n\n`;
  });

  content += `${'─'.repeat(50)}\n`;
  content += `Total: ${messages.filter(m => m.role === 'user').length} mensagens do usuário, `;
  content += `${messages.filter(m => m.role === 'assistant').length} respostas da IA\n`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[^a-z0-9]/gi, '_')}_historico_conversa.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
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
