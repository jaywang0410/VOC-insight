import { NextRequest } from 'next/server';
import { getDefaultProvider } from '@/services/ai/provider';
import { AgentRouter } from '@/services/ai/agents/agent-router';
import { IntentionAgent } from '@/services/ai/agents/intention-agent';
import { KickoffAgent } from '@/services/ai/agents/kickoff-agent';
import { PlanAgent } from '@/services/ai/agents/plan-agent';
import { QuestionnaireAgent } from '@/services/ai/agents/questionnaire-agent';
import { InterviewAgent } from '@/services/ai/agents/interview-agent';
import { AnalysisAgent } from '@/services/ai/agents/analysis-agent';
import { ReportAgent } from '@/services/ai/agents/report-agent';
import { FileAnalysisAgent } from '@/services/ai/agents/file-analysis-agent';
import { ChatRequestSchema } from '@/lib/schemas';
import { APIError, isRetryableError } from '@/lib/errors';

const router = (() => {
  const r = new AgentRouter(getDefaultProvider());
  r.register(new IntentionAgent());
  r.register(new KickoffAgent());
  r.register(new PlanAgent());
  r.register(new QuestionnaireAgent());
  r.register(new InterviewAgent());
  r.register(new AnalysisAgent());
  r.register(new ReportAgent());
  r.register(new FileAnalysisAgent());
  return r;
})();

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      throw new APIError('请求体必须是合法的 JSON', 400, 'INVALID_JSON');
    }

    const parseResult = ChatRequestSchema.safeParse(body);
    if (!parseResult.success) {
      const issues = parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new APIError(`请求参数校验失败: ${issues}`, 400, 'VALIDATION_ERROR');
    }

    const { messages, intent = 'general', agent, projectId, depth, projectContext } = parseResult.data;
    const effectiveAgent = agent || intent;

    const stream = await router.route({
      messages,
      agent: effectiveAgent,
      intent,
      projectId,
      depth,
      projectContext,
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err: any) {
    const status = err instanceof APIError ? err.status : 500;
    const code = err instanceof APIError ? err.code : 'INTERNAL_ERROR';
    const retryable = err instanceof APIError ? err.retryable : isRetryableError(status);

    return new Response(
      JSON.stringify({
        error: err.message || 'Internal server error',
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
