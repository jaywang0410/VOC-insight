'use client';

import { useRef } from 'react';
import { Send, Paperclip } from 'lucide-react';

interface ChatInputProps {
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onFileSelect: () => void;
  isStreaming: boolean;
  uploadingFile: boolean;
}

export function ChatInput({
  input,
  onInputChange,
  onSend,
  onFileSelect,
  isStreaming,
  uploadingFile,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="border-t border-white/[0.08] p-3">
      <div className="flex items-end gap-2 rounded-lg border border-white/[0.08] bg-[#08090a] p-2">
        <button
          type="button"
          title="附件"
          onClick={onFileSelect}
          disabled={isStreaming || uploadingFile}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8a8f98] hover:bg-white/[0.04] hover:text-[#d0d6e0] disabled:opacity-50"
        >
          {uploadingFile ? (
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Paperclip className="h-4 w-4" />
          )}
        </button>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder="你还有其他的想法可以在这里告诉我"
          rows={2}
          className="max-h-[140px] min-h-[44px] flex-1 resize-none bg-transparent py-2 text-[14px] text-[#f7f8f8] placeholder:text-[#62666d] focus:outline-none"
        />
        <button
          type="button"
          title="发送"
          onClick={onSend}
          disabled={!input.trim() || isStreaming}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-white hover:bg-[#828fff] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
