import { WORKFORCE_AGENT_PROFILES } from '../../shared/workforce/index.ts';
import type {
  SharedWorkspaceState,
  SkillExecutionOutput,
  WorkforceAgentId,
} from '../../shared/workforce/index.ts';

/**
 * Server-side-only Gemini enhancement adapter.
 * - Secret API key lives strictly in `process.env.GEMINI_API_KEY` (never in frontend bundles).
 * - NEVER alters deterministic PricingEngine arithmetic or metrics; only adds an optional
 *   Arabic strategic nuance section when the server key is configured.
 */
export function isServerGeminiConfigured(): boolean {
  return Boolean((process.env.GEMINI_API_KEY || '').trim());
}

export async function maybeEnhanceSkillOutputWithGemini(input: {
  agentId: WorkforceAgentId;
  skillId: string;
  skillNameAr: string;
  state: SharedWorkspaceState;
  output: SkillExecutionOutput;
  enabled?: boolean;
}): Promise<SkillExecutionOutput> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || !input.enabled) {
    return input.output;
  }

  const profile = WORKFORCE_AGENT_PROFILES[input.agentId];
  const prompt = [
    `أنت ${profile.roleTitleAr} في متجر Red Power Egypt (redpowe.app) لشحن شدات ببجي موبايل في مصر.`,
    `تركيز المالك الحالي: ${input.state.ownerContext.currentFocusAr}.`,
    `المهارة المنفذة: ${input.skillNameAr}.`,
    `الملخص المحسوب بدقة من النظام (لا تغيّر أي أرقام أو أسعار): ${input.output.headlineAr} — ${input.output.summaryAr}`,
    'اكتب في 3 نقاط عملية مختصرة بالعربية المصرية الواضحة فقط: توصية تنفيذية إضافية فورية ترفع المبيعات أو تقلل التأخير، بدون أي حشو أو مقدمات وبدون اختراع أي أسعار جديدة.',
  ].join('\n');

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 280 },
        }),
      },
    );
    if (!res.ok) return input.output;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!aiText) return input.output;

    return {
      ...input.output,
      sections: [
        ...(input.output.sections ?? []),
        {
          titleAr: 'توصية استراتيجية إضافية (Gemini Server AI)',
          bodyAr: aiText,
        },
      ],
    };
  } catch {
    return input.output;
  }
}
