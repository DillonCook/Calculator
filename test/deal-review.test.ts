import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock('@/lib/supabaseServer', () => ({ getSupabaseAdminClient: () => ({ from: () => ({ insert }) }) }));

const payload = (request: Record<string, unknown> = {}) => ({
  contact: { email: 'reviewer@example.test' },
  request: { reviewFocus: 'Other', notes: 'Review the closing timeline.', consentAccepted: true, representedByAgent: true, ...request },
  deal: { dealName: 'Fictional deal', snapshot: { marker: 'synthetic' } },
  context: { userId: 'f717a36a-f404-4690-ab0d-c1ded307ab5f' },
});
const post = (body: unknown) => new Request('https://dealcooker.test/api/deal-review', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://dealcooker.test' },
  body: JSON.stringify(body),
});

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('DEAL_REVIEW_SUBMISSIONS_ENABLED', '1');
  vi.stubEnv('RESEND_API_KEY', 'synthetic-key');
  vi.stubEnv('DEAL_REVIEW_TO_EMAIL', 'review-inbox@example.test');
  vi.stubEnv('DEAL_REVIEW_FROM_EMAIL', 'DealCooker <review-sender@example.test>');
  insert.mockReset().mockResolvedValue({ error: null });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ id: 'synthetic-email-id' })));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('free deal review API', () => {
  it('reports availability without sending or storing data', async () => {
    const { GET } = await import('@/app/api/deal-review/route');
    const response = await GET();
    expect(await response.json()).toEqual({ enabled: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(fetch).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 'synthetic-key', 'review-inbox@example.test'],
    ['1', '', 'review-inbox@example.test'],
    ['1', 'synthetic-key', ''],
  ])('fails closed with incomplete configuration (flag %s, key %s, recipient %s)', async (flag, key, recipient) => {
    vi.stubEnv('DEAL_REVIEW_SUBMISSIONS_ENABLED', flag);
    vi.stubEnv('RESEND_API_KEY', key);
    vi.stubEnv('DEAL_REVIEW_TO_EMAIL', recipient);
    const { GET, POST } = await import('@/app/api/deal-review/route');
    expect(await (await GET()).json()).toEqual({ enabled: false });
    expect((await POST(post(payload()))).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([true, false])('includes representation %s in both the reviewer email and stored request', async (representedByAgent) => {
    const { POST } = await import('@/app/api/deal-review/route');
    const response = await POST(post(payload({ representedByAgent })));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ ok: true, stored: true });
    expect(fetch).toHaveBeenCalledExactlyOnceWith('https://api.resend.com/emails', expect.objectContaining({ method: 'POST' }));
    const email = JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string);
    expect(email).toMatchObject({
      from: 'DealCooker <review-sender@example.test>',
      to: ['review-inbox@example.test'],
      reply_to: 'reviewer@example.test',
    });
    expect(email.text).toContain(`Represented by a real estate agent: ${representedByAgent ? 'Yes' : 'No'}`);
    expect(email.text).toContain('Notes: Review the closing timeline.');
    expect(email.text).not.toContain('f717a36a-f404-4690-ab0d-c1ded307ab5f');
    expect(insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      user_id: null,
      review_focus: 'Other',
      notes: 'Review the closing timeline.',
      context: expect.objectContaining({ representedByAgent }),
      payload_snapshot: { marker: 'synthetic' },
    }));
  });

  it('reports mail rejection without claiming the request was stored', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ message: 'provider failure' }, { status: 403 }));
    const { POST } = await import('@/app/api/deal-review/route');
    const response = await POST(post(payload()));
    expect(response.status).toBe(502);
    expect((await response.json()).ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    { representedByAgent: undefined },
    { representedByAgent: 'false' },
    { reviewFocus: 'General review' },
    { consentAccepted: false },
  ])('rejects incomplete or unsupported answers before side effects: %o', async (invalid) => {
    const { POST } = await import('@/app/api/deal-review/route');
    expect((await POST(post(payload(invalid)))).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });
});
