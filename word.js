// Makes the Word file on this device. The library is large, so it loads only when it is needed.

let ready;
export function loadDocx() {
  return (ready ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'vendor/docx-9.5.1.js';
    s.onload = () => ok(window.docx);
    s.onerror = () => {
      ready = null; // can be tried again
      s.remove();
      no(new Error('docx did not load'));
    };
    document.head.append(s);
  }));
}

export async function makeWord(blocks, language) {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await loadDocx();
  const font = 'Calibri';
  const blob = await Packer.toBlob(
    new Document({
      title: 'Prevod',
      creator: 'Prevajalnik',
      styles: {
        default: {
          document: {
            run: { font, size: 22, language: { value: language } },
            paragraph: { spacing: { after: 160, line: 276 } },
          },
          heading1: { run: { font, size: 30, bold: true }, paragraph: { spacing: { before: 240, after: 120 } } },
        },
      },
      sections: [
        {
          // A4 with 2.5 cm margins
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { top: 1417, right: 1417, bottom: 1417, left: 1417 },
            },
          },
          children: blocks.map(
            ({ type, text }) =>
              new Paragraph({
                children: text.split('\n').map((t, i) => new TextRun({ text: t, break: i ? 1 : undefined })),
                heading: type === 'heading' ? HeadingLevel.HEADING_1 : undefined,
                bullet: type === 'bullet' ? { level: 0 } : undefined,
              }),
          ),
        },
      ],
    }),
  );
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const name = `prevod-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.docx`;
  return new File([blob], name, {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
