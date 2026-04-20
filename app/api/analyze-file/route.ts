import { NextRequest } from 'next/server';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { PDFParse } from 'pdf-parse';
import { APIError } from '@/lib/errors';

const MAX_SIZE_MB = 10;
const ALLOWED_EXTS = ['txt', 'md', 'csv', 'json', 'docx', 'xlsx', 'xls', 'pdf'];

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      throw new APIError('未上传文件', 400, 'NO_FILE');
    }

    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > MAX_SIZE_MB) {
      throw new APIError(`文件过大，最大支持 ${MAX_SIZE_MB}MB`, 413, 'FILE_TOO_LARGE');
    }

    const fileName = file.name;
    const ext = fileName.split('.').pop()?.toLowerCase() || '';

    if (!ALLOWED_EXTS.includes(ext)) {
      throw new APIError(`不支持的文件类型: .${ext}`, 415, 'UNSUPPORTED_FILE_TYPE');
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractedText = '';

    switch (ext) {
      case 'txt':
      case 'md':
      case 'csv':
      case 'json':
        extractedText = buffer.toString('utf-8');
        break;

      case 'docx': {
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value;
        break;
      }

      case 'xlsx':
      case 'xls': {
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const sheets = workbook.SheetNames.map((name) => {
          const sheet = workbook.Sheets[name];
          const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          return `--- Sheet: ${name} ---\n${JSON.stringify(json, null, 2)}`;
        });
        extractedText = sheets.join('\n\n');
        break;
      }

      case 'pdf': {
        const parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        extractedText = result.text;
        break;
      }

      default:
        throw new APIError(`不支持的文件类型: .${ext}`, 415, 'UNSUPPORTED_FILE_TYPE');
    }

    return new Response(
      JSON.stringify({
        fileName,
        fileType: ext,
        extractedText: extractedText.slice(0, 50_000),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    const status = err instanceof APIError ? err.status : 500;
    const code = err instanceof APIError ? err.code : 'EXTRACTION_FAILED';
    const retryable = err instanceof APIError ? err.retryable : false;

    return new Response(
      JSON.stringify({
        error: err.message || '文件解析失败',
        code,
        retryable,
      }),
      {
        status,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
