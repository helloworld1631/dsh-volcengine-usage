import { credentialRef } from '@deepseek-ai/dsh-credentials';

export const name = 'dsh-volcengine-usage';
export const inject = ['webServer', 'credentials'];

const COOKIE_REF = credentialRef('VOLCENGINE_COOKIE');
const WEB_ID_REF = credentialRef('VOLCENGINE_WEB_ID');
const USAGE_URL = 'https://console.volcengine.com/api/top/ark/cn-beijing/2024-01-01/GetCodingPlanUsage?';

function writeJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(value));
}

function isLoopback(req) {
  const address = req.socket?.remoteAddress ?? '';
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function extractCsrfToken(cookie) {
  return cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/)?.[1] ?? '';
}

function normalizeUsage(data) {
  const result = data?.Result ?? {};
  const usage = {
    status: result.Status ?? 'Unknown',
    updatedAt: Number(result.UpdateTimestamp) || 0,
    session: 0,
    weekly: 0,
    monthly: 0,
    sessionReset: 0,
    weeklyReset: 0,
    monthlyReset: 0,
  };
  for (const item of result.QuotaUsage ?? []) {
    const percent = Number(item.Percent) || 0;
    const reset = Number(item.ResetTimestamp) || 0;
    if (item.Level === 'session') {
      usage.session = percent;
      usage.sessionReset = reset;
    } else if (item.Level === 'weekly') {
      usage.weekly = percent;
      usage.weeklyReset = reset;
    } else if (item.Level === 'monthly') {
      usage.monthly = percent;
      usage.monthlyReset = reset;
    }
  }
  return usage;
}

async function fetchUsage(ctx) {
  const cookie = (await ctx.credentials.resolve(COOKIE_REF))?.value ?? '';
  const webId = (await ctx.credentials.resolve(WEB_ID_REF))?.value ?? '';
  if (!cookie || !webId) throw new Error('火山凭据尚未配置');
  const csrfToken = extractCsrfToken(cookie);
  if (!csrfToken) throw new Error('Cookie 中没有 csrfToken，请重新获取 Cookie');

  const response = await fetch(USAGE_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json, text/plain, */*',
      'content-type': 'application/json',
      cookie,
      origin: 'https://console.volcengine.com',
      referer: 'https://console.volcengine.com/ark/region:cn-beijing/subscription/coding-plan',
      'x-csrf-token': csrfToken,
      'x-web-id': webId,
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36',
    },
    body: '{}',
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`火山接口返回 HTTP ${response.status}`);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('火山接口返回了无法解析的数据');
  }
  return normalizeUsage(data);
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-volcengine-usage/v1/usage',
    handler: async (req, res) => {
      if (!isLoopback(req)) return writeJson(res, 403, { ok: false, error: 'forbidden' });
      if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'method not allowed' });
      try {
        writeJson(res, 200, { ok: true, usage: await fetchUsage(ctx), fetchedAt: Date.now() });
      } catch (error) {
        writeJson(res, 502, { ok: false, error: error instanceof Error ? error.message : '获取用量失败' });
      }
    },
  }), 'dsh-volcengine-usage: usage route');
}
