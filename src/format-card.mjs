import { basename } from 'path';

const TRUNCATE_LEN = 500;

function truncate(text, maxLen = TRUNCATE_LEN) {
  if (!text) return '';
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

function now() {
  return new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
}

function shortSession(id) {
  return id ? id.slice(0, 8) : 'unknown';
}

function card(header, elements) {
  return {
    msg_type: 'interactive',
    card: {
      header: {
        title: { tag: 'plain_text', content: header.title },
        template: header.color,
      },
      elements,
    },
  };
}

function mdField(text) {
  return { tag: 'div', text: { tag: 'lark_md', content: text } };
}

function hr() {
  return { tag: 'hr' };
}

function noteField(text) {
  return { tag: 'note', elements: [{ tag: 'plain_text', content: text }] };
}

export function formatStopCard(input) {
  const summary = truncate(input.last_assistant_message);
  const elements = [];

  if (summary) {
    elements.push(mdField(summary));
  }

  elements.push(
    mdField(
      `**Session:** ${shortSession(input.session_id)}  **Dir:** ${basename(input.cwd || '')}`
    )
  );

  if (input.stop_hook_active) {
    elements.push(noteField('Stop hook is active — session may continue'));
  }

  elements.push(noteField(now()));
  return card({ title: 'Claude Code — Session Complete', color: 'green' }, elements);
}

export function formatStopFailureCard(input) {
  const detail = input.error_details || truncate(input.last_assistant_message) || 'Unknown error';
  const errorType = input.error || 'unknown';

  return card(
    { title: `Claude Code — Error: ${errorType}`, color: 'red' },
    [
      mdField(detail),
      mdField(
        `**Session:** ${shortSession(input.session_id)}  **Dir:** ${basename(input.cwd || '')}`
      ),
      noteField(now()),
    ]
  );
}

const NOTIFICATION_COLORS = {
  permission_prompt: 'orange',
  idle_prompt: 'yellow',
};

export function formatNotificationCard(input) {
  const color = NOTIFICATION_COLORS[input.notification_type] || 'blue';
  const title = input.title || input.notification_type || 'Notification';
  const message = truncate(input.message, 300);

  return card(
    { title: `Claude Code — ${title}`, color },
    [
      mdField(message || ''),
      mdField(
        `**Type:** ${input.notification_type || 'unknown'}  **Dir:** ${basename(input.cwd || '')}`
      ),
      noteField(now()),
    ]
  );
}
