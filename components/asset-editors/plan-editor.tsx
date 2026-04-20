'use client';

import { useEffect, useState } from 'react';

interface PlanEditorProps {
  content: string;
  onChange: (value: string) => void;
}

export function PlanEditor({ content, onChange }: PlanEditorProps) {
  const [value, setValue] = useState(content);

  useEffect(() => {
    setValue(content);
  }, [content]);

  return (
    <textarea
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onChange(value)}
      className="h-full w-full resize-none bg-transparent p-4 text-[14px] leading-relaxed text-[#d0d6e0] placeholder:text-[#62666d] focus:outline-none"
      placeholder="在此编辑调研方案..."
      spellCheck={false}
    />
  );
}
