import type { Attachment } from '@/types';

const TEXT_EXTS = ['txt', 'md', 'csv', 'json'];

export function isTextFile(fileName: string): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return TEXT_EXTS.includes(ext);
}

export async function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsText(file);
  });
}

export async function extractFileContent(file: File): Promise<Attachment> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (isTextFile(file.name)) {
    const text = await readTextFile(file);
    return {
      name: file.name,
      type: file.type || `text/${ext}`,
      content: text,
    };
  }

  // 二进制文件：调用服务端解析
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/analyze-file', { method: 'POST', body: formData });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || '文件解析失败');
  }
  return {
    name: data.fileName || file.name,
    type: file.type || `application/${ext}`,
    content: data.extractedText,
  };
}
