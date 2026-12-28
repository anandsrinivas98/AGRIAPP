import { geminiService } from '../src/services/geminiService';

describe('GeminiService generateResponseWithMeta failover contract', () => {
  const origGemini = process.env.GEMINI_API_KEY;
  const origOpenRouter = process.env.OPENROUTER_API_KEY;

  afterEach(() => {
    process.env.GEMINI_API_KEY = origGemini;
    process.env.OPENROUTER_API_KEY = origOpenRouter;
    jest.restoreAllMocks();
  });

  it('throws clear error listing provider failures when Gemini fails and no OpenRouter key exists', async () => {
    // Force Gemini path to fail cleanly without external network wait
    const chatStub = {
      sendMessage: jest.fn().mockRejectedValueOnce(new Error('429 quota exceeded')),
    };
    jest.spyOn((geminiService as any).geminiModel, 'startChat').mockReturnValueOnce(chatStub);
    process.env.GEMINI_API_KEY = 'test-key';

    // Temporarily mock global fetch to reject immediately if OpenRouter key is configured at module load
    const fetchSpy = jest.spyOn(global as any, 'fetch').mockRejectedValueOnce(new Error('OpenRouter down'));

    await expect(
      geminiService.generateResponseWithMeta('Hello rice farmer', '')
    ).rejects.toThrow(/All AI providers failed/i);

    fetchSpy.mockRestore();
  });

  it('returns source=gemini and active configured Gemini model when Gemini succeeds', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const chatStub = {
      sendMessage: jest.fn().mockResolvedValueOnce({
        response: { text: () => 'Apply split urea doses.' },
      }),
    };
    jest.spyOn((geminiService as any).geminiModel, 'startChat').mockReturnValueOnce(chatStub);

    const res = await geminiService.generateResponseWithMeta('Urea schedule?', '');
    expect(res.source).toBe('gemini');
    expect(res.model).toBe(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
    expect(res.text).toBe('Apply split urea doses.');
    expect(res.latencyMs).toBeGreaterThanOrEqual(0);
  });
});
