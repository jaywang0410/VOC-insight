import type { AIProvider } from './provider';
import type { ChatMessage } from '@/types';

export class MoonshotProvider implements AIProvider {
  name = 'moonshot';
  private apiKey: string;
  private baseUrl = 'https://api.moonshot.cn/v1/chat/completions';
  private model = 'moonshot-v1-32k';

  constructor() {
    const key = process.env.MOONSHOT_API_KEY;
    if (!key) throw new Error('MOONSHOT_API_KEY is not set');
    this.apiKey = key;
  }

  async sendChatStream({
    messages,
    temperature = 0.7,
  }: {
    messages: ChatMessage[];
    temperature?: number;
  }): Promise<ReadableStream> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature,
        max_tokens: 16000,
        stream: true,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Moonshot API error: ${response.status} ${text}`);
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder('utf-8');

    return new ReadableStream({
      start(controller) {
        function pump() {
          reader
            .read()
            .then(({ done, value }) => {
              if (done) {
                try {
                  controller.close();
                } catch {}
                return;
              }
              const chunk = decoder.decode(value, { stream: true });
              try {
                controller.enqueue(chunk);
              } catch {}
              pump();
            })
            .catch((err) => {
              try {
                controller.error(err);
              } catch {}
            });
        }
        pump();
      },
      cancel() {
        reader.cancel();
      },
    });
  }
}
