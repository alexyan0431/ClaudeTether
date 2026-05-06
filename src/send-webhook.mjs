import { createHmac } from 'crypto';

export async function sendWebhook(url, secret, bodyObj) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const headers = { 'Content-Type': 'application/json' };

  if (secret) {
    const stringToSign = `${timestamp}\n${secret}`;
    const sign = createHmac('sha256', secret).update(stringToSign).digest('base64');
    headers['X-Lark-Signature'] = sign;
    headers['X-Lark-Request-Timestamp'] = timestamp;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      process.stderr.write(`ClaudeTether: webhook returned ${resp.status}: ${text}\n`);
    }
  } catch (e) {
    process.stderr.write(`ClaudeTether: webhook send failed: ${e.message}\n`);
  } finally {
    clearTimeout(timer);
  }
}
