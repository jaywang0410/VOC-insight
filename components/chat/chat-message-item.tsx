import { Paperclip } from 'lucide-react';
import type { ChatMessage, SmartAction } from '@/types';

interface ChatMessageItemProps {
  message: ChatMessage;
  isStreaming: boolean;
  onActionClick: (action: SmartAction) => void;
}

export function ChatMessageItem({ message, isStreaming, onActionClick }: ChatMessageItemProps) {
  return (
    <div className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[90%] rounded-lg px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap ${
          message.role === 'user'
            ? 'bg-primary text-white'
            : 'border border-white/[0.08] bg-[#191a1b] text-[#d0d6e0]'
        }`}
      >
        {message.content}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {message.attachments.map((att, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded bg-white/20 px-2 py-0.5 text-[11px]"
              >
                <Paperclip className="h-3 w-3" />
                {att.name}
              </span>
            ))}
          </div>
        )}
      </div>
      {message.smartActions && message.smartActions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {message.smartActions.map((action) => (
            <button
              type="button"
              key={action.id}
              onClick={() => onActionClick(action)}
              disabled={isStreaming}
              className="rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] font-medium text-[#d0d6e0] transition-colors hover:bg-white/[0.05] hover:text-[#f7f8f8] disabled:opacity-50"
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
