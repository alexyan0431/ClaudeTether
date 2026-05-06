import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadConfig() {
  const configPath = resolve(__dirname, '..', 'config.json');
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, 'utf-8'));
  } catch (e) {
    throw new Error(`ClaudeTether: failed to load config from ${configPath}: ${e.message}`);
  }

  config.feishu ??= {};

  if (process.env.CLAUDETETHER_FEISHU_WEBHOOK_URL) {
    config.feishu.webhook_url = process.env.CLAUDETETHER_FEISHU_WEBHOOK_URL;
  }
  if (process.env.CLAUDETETHER_FEISHU_SECRET) {
    config.feishu.secret = process.env.CLAUDETETHER_FEISHU_SECRET;
  }

  if (!config.feishu?.webhook_url) {
    throw new Error(
      'ClaudeTether: feishu.webhook_url is required in config.json or CLAUDETETHER_FEISHU_WEBHOOK_URL env var'
    );
  }

  return config;
}
