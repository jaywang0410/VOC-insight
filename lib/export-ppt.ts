import PptxGenJS from 'pptxgenjs';
import type { QuestionnaireData, Question } from '@/components/asset-editors/questionnaire-editor';

export function exportReportPPT(title: string, markdown: string) {
  const pptx = new PptxGenJS();
  pptx.title = title;
  pptx.layout = 'LAYOUT_16x9';

  // Title slide
  const titleSlide = pptx.addSlide();
  titleSlide.addText(title, { x: 1, y: 2.5, w: '80%', fontSize: 32, bold: true, color: '2F5496', align: 'center' });

  // Parse markdown into slides
  const lines = markdown.split('\n');
  let currentSlide = pptx.addSlide();
  let currentBullets: string[] = [];
  let currentTitle = '';

  function flushSlide() {
    if (currentTitle || currentBullets.length > 0) {
      if (currentTitle) {
        currentSlide.addText(currentTitle, { x: 0.5, y: 0.5, w: '90%', fontSize: 24, bold: true, color: '2F5496' });
      }
      if (currentBullets.length > 0) {
        currentSlide.addText(
          currentBullets.map((b) => ({ text: b, options: { fontSize: 14, breakLine: true } })),
          { x: 0.5, y: 1.2, w: '90%', h: 5.5, bullet: true, color: '333333' }
        );
      }
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('# ')) {
      flushSlide();
      currentSlide = pptx.addSlide();
      currentTitle = line.replace('# ', '').trim();
      currentBullets = [];
    } else if (line.startsWith('## ')) {
      flushSlide();
      currentSlide = pptx.addSlide();
      currentTitle = line.replace('## ', '').trim();
      currentBullets = [];
    } else if (line.startsWith('### ')) {
      currentBullets.push(line.replace('### ', '').trim());
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      currentBullets.push(line.replace(/^[-*]\s+/, '').trim());
    } else if (/^\d+[.．]\s+/.test(line)) {
      currentBullets.push(line.replace(/^\d+[.．]\s+/, '').trim());
    } else {
      currentBullets.push(line);
    }
  }

  flushSlide();
  pptx.writeFile({ fileName: `${title}.pptx` });
}

export function exportAnalysisPPT(
  title: string,
  questionnaire: QuestionnaireData,
  responses: Record<string, any>[]
) {
  const pptx = new PptxGenJS();
  pptx.title = title;
  pptx.layout = 'LAYOUT_16x9';

  const titleSlide = pptx.addSlide();
  titleSlide.addText(title, { x: 1, y: 2.5, w: '80%', fontSize: 32, bold: true, color: '2F5496', align: 'center' });
  titleSlide.addText(`共收集 ${responses.length} 份有效数据`, { x: 1, y: 3.5, w: '80%', fontSize: 16, color: '666666', align: 'center' });

  questionnaire.questions.forEach((q) => {
    const slide = pptx.addSlide();
    slide.addText(q.title, { x: 0.5, y: 0.5, w: '90%', fontSize: 20, bold: true, color: '2F5496' });

    const bullets = buildQuestionSummary(q, responses);
    slide.addText(
      bullets.map((b) => ({ text: b, options: { fontSize: 14, breakLine: true } })),
      { x: 0.5, y: 1.2, w: '90%', h: 5.5, bullet: true, color: '333333' }
    );
  });

  pptx.writeFile({ fileName: `${title} - 数据分析.pptx` });
}

function buildQuestionSummary(q: Question, responses: Record<string, any>[]): string[] {
  const validCount = responses.filter((r) => r[q.id] != null).length;
  const bullets: string[] = [];
  bullets.push(`有效回答数：${validCount}`);

  if (q.type === 'single_choice') {
    const counts: Record<string, number> = {};
    responses.forEach((r) => {
      const v = r[q.id];
      if (v == null) return;
      counts[String(v)] = (counts[String(v)] || 0) + 1;
    });
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([name, value]) => {
        const pct = ((value / total) * 100).toFixed(1);
        bullets.push(`${name}：${value} 人（${pct}%）`);
      });
  } else if (q.type === 'multi_choice') {
    const counts: Record<string, number> = {};
    responses.forEach((r) => {
      const arr = Array.isArray(r[q.id]) ? r[q.id] : [];
      arr.forEach((v: string) => {
        counts[String(v)] = (counts[String(v)] || 0) + 1;
      });
    });
    const total = validCount || 1;
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([name, value]) => {
        const pct = ((value / total) * 100).toFixed(1);
        bullets.push(`${name}：${value} 次选择（${pct}%）`);
      });
  } else if (q.type === 'nps') {
    const values = responses
      .map((r) => Number(r[q.id]))
      .filter((v) => !isNaN(v));
    if (values.length > 0) {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      bullets.push(`平均分：${avg.toFixed(1)}`);
      const promoters = values.filter((v) => v >= 9).length;
      const passives = values.filter((v) => v >= 7 && v <= 8).length;
      const detractors = values.filter((v) => v <= 6).length;
      const total = values.length;
      bullets.push(`推荐者（9-10分）：${promoters} 人（${((promoters / total) * 100).toFixed(1)}%）`);
      bullets.push(`被动者（7-8分）：${passives} 人（${((passives / total) * 100).toFixed(1)}%）`);
      bullets.push(`贬损者（0-6分）：${detractors} 人（${((detractors / total) * 100).toFixed(1)}%）`);
    }
  } else if (q.type === 'text') {
    const texts = responses
      .map((r) => String(r[q.id] || '').trim())
      .filter((t) => t.length > 0);
    const wordCounts: Record<string, number> = {};
    texts.forEach((t) => {
      const words = t.split(/[\s,，.。!！?？;；:：""''（）()\[\]【】]+/).filter((w) => w.length >= 2);
      words.forEach((w) => {
        wordCounts[w] = (wordCounts[w] || 0) + 1;
      });
    });
    const sorted = Object.entries(wordCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (sorted.length > 0) {
      bullets.push('高频关键词：' + sorted.map(([w, c]) => `${w}（${c} 次）`).join('、'));
    }
  }

  return bullets;
}
