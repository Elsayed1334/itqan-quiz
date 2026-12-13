/* إتقان كويز — مولّد ملفات Word و Excel للدورات التدريبية
   يقرأ قاعدة الأسئلة من data/*.js ويخرج ملفات في sheets/ — أي إضافة أسئلة تتحدث تلقائياً. */
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { Document, Packer, Paragraph, TextRun, AlignmentType, PageBreak } from 'docx';
import ExcelJS from 'exceljs';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'sheets');
fs.mkdirSync(OUT, { recursive: true });

// ---- تحميل قاعدة الأسئلة ----
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter(f => f.endsWith('.js'))) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'), ctx);
}
const SESSIONS = ctx.window.EQ_SESSIONS || [];
const DISCLAIMER = 'هذا الملف من إعداد إتقان كويز (ITQAN QUIZ). كل الأسئلة من تأليفنا على نمط الامتحان، وليست أسئلة رسمية من ACCA أو الهيئة السعودية للمراجعين والمحاسبين (SOCPA) ولا منقولة من أوراق امتحانات أو كتب محمية.';

const R = (text, o = {}) => new Paragraph({
  bidirectional: true,
  alignment: AlignmentType.RIGHT,
  spacing: { after: o.after ?? 120 },
  children: [new TextRun({ text, rightToLeft: true, font: 'Arial', size: o.size ?? 24, bold: !!o.bold, italics: !!o.italics, color: o.color })]
});
const H = (text) => R(text, { size: 32, bold: true, after: 200 });
const L = () => R(' ', { size: 24 });

function docFor(s) {
  const kids = [];
  kids.push(R('إتقان كويز — ITQAN QUIZ', { size: 28, bold: true, color: '0A1733' }));
  kids.push(H(s.name));
  kids.push(R(`${s.track === 'ifrs' ? 'IFRS' : 'SOCPA'} · ${s.mcq.length} سؤال اختيار من متعدد · ${s.cases.length} مسألة طويلة`, { size: 24 }));
  kids.push(R(DISCLAIMER, { size: 18, italics: true, color: '6B7891', after: 240 }));
  kids.push(R('طريقة الاستخدام: حل الأسئلة على الورق، ثم راجع نموذج الإجابة في آخر الملف. ملف الإكسل المرفق يتحقق من حسابات المسائل تلقائياً.', { size: 20, color: '33415C' }));
  kids.push(new Paragraph({ children: [new PageBreak()] }));

  kids.push(H('القسم الأول — أسئلة الاختيار من متعدد'));
  s.mcq.forEach((q, i) => {
    kids.push(R(`${i + 1}) ${q.q}`, { bold: true, after: 80 }));
    q.o.forEach((o, k) => kids.push(R(`   ${['أ', 'ب', 'ج', 'د'][k]}) ${o}`, { after: 40, size: 22 })));
    if (q.en) {
      kids.push(new Paragraph({ bidirectional: false, alignment: AlignmentType.LEFT, spacing: { after: 60 }, children: [new TextRun({ text: q.en, font: 'Arial', size: 22, italics: true, color: '33415C' })] }));
      (q.oen || []).forEach((o, k) => kids.push(new Paragraph({ bidirectional: false, alignment: AlignmentType.LEFT, spacing: { after: 30 }, children: [new TextRun({ text: `   ${['A', 'B', 'C', 'D'][k]}) ${o}`, font: 'Arial', size: 20, color: '33415C' })] })));
    }
    kids.push(R('', { after: 60 }));
  });
  kids.push(new Paragraph({ children: [new PageBreak()] }));

  kids.push(H('القسم الثاني — المسائل والحالات العملية'));
  s.cases.forEach((c, i) => {
    kids.push(R(c.title, { bold: true, size: 28, after: 120 }));
    kids.push(R(c.scenario, { after: 120 }));
    if (c.en) kids.push(new Paragraph({ bidirectional: false, alignment: AlignmentType.LEFT, spacing: { after: 100 }, children: [new TextRun({ text: c.en.scenario, font: 'Arial', size: 20, italics: true, color: '33415C' })] }));
    kids.push(R('المطلوب:', { bold: true, after: 60 }));
    c.req.forEach((r, k) => kids.push(R(`   ${k + 1}. ${r}`, { after: 40 })));
    if (c.en) c.en.req.forEach((r, k) => kids.push(new Paragraph({ bidirectional: false, alignment: AlignmentType.LEFT, spacing: { after: 30 }, children: [new TextRun({ text: `   ${k + 1}. ${r}`, font: 'Arial', size: 20, color: '33415C' })] })));
    for (let l = 0; l < 6; l++) kids.push(L());
    if (i < s.cases.length - 1) kids.push(new Paragraph({ children: [new PageBreak()] }));
  });
  kids.push(new Paragraph({ children: [new PageBreak()] }));

  kids.push(H('نموذج الإجابة'));
  kids.push(R('أولاً: إجابات أسئلة الاختيار', { bold: true, after: 100 }));
  const answers = s.mcq.map((q, i) => `${i + 1}-${['أ', 'ب', 'ج', 'د'][q.c]}`).join('   ');
  kids.push(R(answers, { size: 22, after: 200 }));
  kids.push(R('ثانياً: حلول المسائل', { bold: true, after: 100 }));
  s.cases.forEach(c => {
    kids.push(R(c.title, { bold: true, size: 24, after: 60 }));
    kids.push(R(c.solution, { after: 160 }));
    if (c.en) kids.push(new Paragraph({ bidirectional: false, alignment: AlignmentType.LEFT, spacing: { after: 140 }, children: [new TextRun({ text: c.en.solution, font: 'Arial', size: 20, italics: true, color: '33415C' })] }));
  });
  kids.push(R(DISCLAIMER, { size: 16, italics: true, color: '6B7891' }));

  return new Document({
    styles: { default: { document: { run: { font: 'Arial', size: 24 } } } },
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } } }, children: kids }]
  });
}

async function writeDocx(s) {
  const doc = docFor(s);
  const buf = await Packer.toBuffer(doc);
  const file = path.join(OUT, `${s.id}.docx`);
  fs.writeFileSync(file, buf);
  return file;
}

async function writeXlsx(s) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ITQAN QUIZ';
  const cover = wb.addWorksheet('الغلاف', { views: [{ rightToLeft: true }] });
  cover.columns = [{ width: 6 }, { width: 90 }];
  cover.addRow([]);
  cover.addRow(['', s.name]);
  cover.getRow(2).font = { size: 16, bold: true, color: { argb: 'FF0A1733' } };
  cover.addRow(['', `${s.track === 'ifrs' ? 'IFRS' : 'SOCPA'} · ${s.mcq.length} سؤال اختيار · ${s.cases.length} مسألة`]);
  cover.addRow(['', DISCLAIMER]);
  cover.getRow(4).alignment = { wrapText: true, vertical: 'top' };
  cover.addRow(['', 'خلايا الإدخال باللون الأزرق — عدّلها وستتحدث النتائج تلقائياً. خلية النتيجة تعرض «صحيح» عندما يطابق حسابك الحل.']);

  for (const c of s.cases) {
    const ws = wb.addWorksheet(c.excel.sheet || c.title, { views: [{ rightToLeft: true }] });
    ws.columns = [{ width: 46 }, { width: 20 }, { width: 16 }, { width: 18 }];
    ws.addRow([c.title]).font = { bold: true, size: 13 };
    ws.mergeCells('A1:C1');

    let row = 2;
    for (const r of c.excel.rows) {
      const isIn = r.t === 'in';
      const cell = ws.getCell(`B${row}`);
      cell.value = r.b;
      cell.numFmt = typeof r.b === 'number' && r.b < 1 ? '0.00%' : '#,##0.00';
      if (isIn) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F0FE' } };
        cell.font = { color: { argb: 'FF1A3E8C' }, bold: true };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF6F8FD' } };
      }
      ws.getCell(`A${row}`).value = r.a;
      ws.getCell(`C${row}`).value = isIn ? 'معطى (عدّله)' : (r.t === 'ans' ? 'النتيجة' : 'محسوب');
      if (r.t === 'ans') {
        ws.getCell(`A${row}`).font = { bold: true };
        cell.font = { bold: true, color: { argb: 'FF1F9D55' } };
        const check = ws.getCell(`D${row}`);
        check.value = `=IF(ABS(B${row}-${r.expect})<1,"صحيح","راجع الحل")`;
        check.font = { bold: true };
      }
      row++;
    }
    row++;
    ws.getCell(`A${row}`).value = 'المعطيات: ' + c.scenario;
    ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: 'top' };
    ws.mergeCells(`A${row}:C${row}`);
    ws.getRow(row).height = 60;
    row++;
    ws.getCell(`A${row}`).value = 'المطلوب:';
    ws.getCell(`A${row}`).font = { bold: true };
    c.req.forEach((q, i) => {
      row++;
      ws.getCell(`A${row}`).value = `${i + 1}. ${q}`;
      ws.getCell(`A${row}`).alignment = { wrapText: true };
    });
    row += 2;
    ws.getCell(`A${row}`).value = 'الحل:';
    ws.getCell(`A${row}`).font = { bold: true };
    row++;
    ws.getCell(`A${row}`).value = c.solution;
    ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: 'top' };
    ws.mergeCells(`A${row}:C${row}`);
    ws.getRow(row).height = 90;
  }

  const mcq = wb.addWorksheet('إجابات الاختيار', { views: [{ rightToLeft: true }] });
  mcq.columns = [{ width: 6 }, { width: 70 }, { width: 12 }];
  mcq.addRow(['م', 'السؤال', 'الإجابة']);
  mcq.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  mcq.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A1733' } };
  s.mcq.forEach((q, i) => mcq.addRow([i + 1, q.q, ['أ', 'ب', 'ج', 'د'][q.c]]));

  const file = path.join(OUT, `${s.id}.xlsx`);
  await wb.xlsx.writeFile(file);
  return file;
}

const manifest = [];
for (const s of SESSIONS) {
  const d = await writeDocx(s);
  const x = await writeXlsx(s);
  manifest.push({ id: s.id, track: s.track, name: s.name, mcq: s.mcq.length, cases: s.cases.length, docx: path.basename(d), xlsx: path.basename(x) });
  console.log('built', path.basename(d), path.basename(x));
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), sessions: manifest }, null, 2));
console.log('sessions:', manifest.length);
