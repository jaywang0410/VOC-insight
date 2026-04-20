/**
 * 全局统一的 ID 生成器
 * 格式: `{timestamp}-{random}`，与 UUID 不同，但足够唯一且可排序
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
