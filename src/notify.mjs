import { loadConfig } from './config.mjs';
import { sendWebhook } from './send-webhook.mjs';
import {
  formatStopCard,
  formatStopFailureCard,
  formatNotificationCard,
} from './format-card.mjs';

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  let input;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    process.stderr.write('ClaudeTether: invalid JSON on stdin, ignoring\n');
    process.exit(0);
  }

  let config;
  try {
    config = loadConfig();
  } catch (e) {
    process.stderr.write(e.message + '\n');
    process.exit(0);
  }

  const eventName = input.hook_event_name;
  let payload;

  switch (eventName) {
    case 'Stop':
      payload = formatStopCard(input);
      break;
    case 'StopFailure':
      payload = formatStopFailureCard(input);
      break;
    case 'Notification': {
      const type = input.notification_type;
      const enabled = config.notification_types?.[type] ?? true;
      if (!enabled) process.exit(0);
      payload = formatNotificationCard(input);
      break;
    }
    default:
      process.stderr.write(`ClaudeTether: unknown event ${eventName}, ignoring\n`);
      process.exit(0);
  }

  await sendWebhook(config.feishu.webhook_url, config.feishu.secret || '', payload);
}

main().catch((e) => {
  process.stderr.write(`ClaudeTether: ${e.message}\n`);
  process.exit(0);
});
