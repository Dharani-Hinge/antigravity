/**
 * Resume Templates Utility
 * Handles Markdown-to-HTML conversion and applies professional CSS themes.
 */

const getBaseStyles = () => `
  @page { size: A4; margin: 0; }
  @media print { 
    body { padding: 0; margin: 0; background: white !important; print-color-adjust: exact; -webkit-print-color-adjust: exact; } 
    .no-print { display: none !important; }
    .page { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; }
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { 
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; 
    font-size: 11pt; 
    line-height: 1.5; 
    color: #334155; 
    margin: 0;
    padding: 0;
    background: #fff;
  }
  .page {
    width: 100%;
    max-width: 210mm;
    min-height: 297mm;
    padding: 20mm;
    margin: 0 auto;
    background: white;
  }
  h1, h2, h3, h4 { color: #0f172a; margin-bottom: 0.5em; line-height: 1.2; }
  p { margin-bottom: 0.8em; }
  ul { margin-bottom: 1em; padding-left: 1.2em; }
  li { margin-bottom: 0.3em; }
  a { color: inherit; text-decoration: none; }
  hr { border: 0; border-top: 1px solid #e2e8f0; margin: 1.5em 0; }
`;

const TEMPLATES = {
  professional: {
    name: "Professional",
    styles: `
      .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 1.5em; margin-bottom: 2em; }
      .header h1 { font-size: 24pt; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 0.2em; }
      .contact-info { font-size: 10pt; color: #64748b; }
      h2 { font-size: 14pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 4pt; margin-top: 1.5em; text-transform: uppercase; letter-spacing: 0.5px; }
      h3 { font-size: 12pt; margin-top: 1em; }
    `
  },
  modern: {
    name: "Modern",
    styles: `
      .header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 2.5em; border-left: 6px solid #3b82f6; padding-left: 1.5em; }
      .header h1 { font-size: 28pt; margin: 0; color: #1e3a8a; }
      .contact-info { text-align: right; font-size: 9pt; }
      h2 { color: #3b82f6; font-size: 13pt; margin-top: 2em; display: flex; align-items: center; gap: 10px; }
      h2::after { content: ""; flex: 1; height: 1px; background: #dbeafe; }
      h3 { font-size: 11pt; font-weight: 700; color: #1e293b; }
    `
  },
  executive: {
    name: "Executive",
    styles: `
      .header { border: 3px solid #000; padding: 2em; text-align: center; margin-bottom: 2.5em; }
      .header h1 { font-size: 22pt; margin-bottom: 0.3em; font-family: serif; }
      h2 { font-family: serif; font-size: 15pt; background: #f1f5f9; padding: 4pt 10pt; text-transform: uppercase; margin-top: 1.8em; }
      h3 { font-size: 12pt; border-left: 3px solid #000; padding-left: 8pt; }
    `
  },
  minimalist: {
    name: "Minimalist",
    styles: `
      .header { margin-bottom: 2em; }
      .header h1 { font-size: 20pt; font-weight: 400; border-bottom: 1px solid #000; display: inline-block; padding-bottom: 2pt; }
      .contact-info { margin-top: 5pt; font-size: 9pt; color: #000; }
      h2 { font-size: 11pt; font-weight: 800; margin-top: 2em; text-decoration: underline; }
      h3 { font-size: 10pt; font-weight: 700; }
      .page { padding: 15mm; }
    `
  }
};

export const generateResumeHTML = (markdown = "", templateId = "professional", user = {}) => {
  const template = TEMPLATES[templateId] || TEMPLATES.professional;
  
  // Strip code blocks if AI wrapped the response
  let cleanedMarkdown = markdown;
  if (cleanedMarkdown.includes("```markdown")) {
    cleanedMarkdown = cleanedMarkdown.split("```markdown")[1].split("```")[0].trim();
  } else if (cleanedMarkdown.includes("```")) {
    cleanedMarkdown = cleanedMarkdown.split("```")[1].split("```")[0].trim();
  }
  cleanedMarkdown = cleanedMarkdown.trim();

  // Basic Markdown to HTML conversion
  let html = cleanedMarkdown
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/<\/li>\n<li>/g, '</li><li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');

  // Wrap in paragraphs if not already
  if (!html.startsWith('<h') && !html.startsWith('<p')) {
     html = `<p>${html}</p>`;
  }

  // Extract name and contact if they appear in the first few lines
  // (Note: This is a bit fragile, ideally we'd have structured data)
  const displayName = user?.name || "Candidate";

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Resume - ${displayName}</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>
        ${getBaseStyles()}
        ${template.styles}
      </style>
    </head>
    <body class="bg-slate-100 py-10">
      <div class="page shadow-2xl">
        ${html}
      </div>
      <script>
        window.onload = () => {
          setTimeout(() => {
            window.print();
          }, 500);
        };
      </script>
    </body>
    </html>
  `;
};

export const generateCoverLetterHTML = (markdown = "", user = {}) => {
    // Strip code blocks if AI wrapped the response
    let cleanedMarkdown = markdown;
    if (cleanedMarkdown.includes("```markdown")) {
      cleanedMarkdown = cleanedMarkdown.split("```markdown")[1].split("```")[0].trim();
    } else if (cleanedMarkdown.includes("```")) {
      cleanedMarkdown = cleanedMarkdown.split("```")[1].split("```")[0].trim();
    }
    cleanedMarkdown = cleanedMarkdown.trim();
  
    // Basic Markdown to HTML conversion
    let html = cleanedMarkdown
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/<\/li>\n<li>/g, '</li><li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br/>');
  
    // Wrap in paragraphs if not already
    if (!html.startsWith('<h') && !html.startsWith('<p')) {
       html = `<p>${html}</p>`;
    }
  
    const displayName = user?.name || "Candidate";
  
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Cover Letter - ${displayName}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
          ${getBaseStyles()}
          .page { padding: 30mm 25mm; }
          h1 { font-size: 20pt; margin-bottom: 1.5em; border-bottom: 2px solid #0f172a; padding-bottom: 0.5em; }
          p { margin-bottom: 1.2em; line-height: 1.6; text-align: justify; }
        </style>
      </head>
      <body class="bg-slate-100 py-10">
        <div class="page shadow-2xl">
          ${html}
        </div>
        <script>
          window.onload = () => {
            setTimeout(() => {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `;
};
