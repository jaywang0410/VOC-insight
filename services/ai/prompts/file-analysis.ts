import { FILE_ANALYSIS_METHODLOGY } from './insight-methodology';

export function buildFileAnalysisPrompt(
  fileName: string,
  fileContent: string,
  userGoal?: string
): string {
  return `用户上传了一个文件，文件名为：${fileName}。
${userGoal ? `用户说明的分析目标是：${userGoal}` : ''}

文件内容（前 5000 字符）：
${fileContent.slice(0, 5000)}

任务：
1. 识别这是什么类型的数据/文档。
2. 给出「识别结果 + 分析大纲」。
3. 列出 3-5 个可以从中挖掘的核心洞察方向。
4. 每个洞察方向必须标注证据来源（文件中的具体位置：页码/段落/表格名）。
5. 不要直接做完整分析，先给出大纲让用户确认。

${FILE_ANALYSIS_METHODLOGY}`;
}
