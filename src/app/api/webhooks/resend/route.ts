import type { DomainUpdatedEvent, WebhookEventPayload } from 'resend';

import { resend } from '@/lib/email';
import { logger } from '@/lib/logger';

const FAILED_DOMAIN_STATUSES = ['failed', 'partially_failed'];
const BROKEN_RECORD_STATUSES = ['failed', 'temporary_failure'];

function reportDomainHealth({ name, status, records = [] }: DomainUpdatedEvent['data']): void {
  const brokenRecords = records
    .filter((record) => BROKEN_RECORD_STATUSES.includes(record.status))
    .map((record) => `${record.record} ${record.type} ${record.name}: ${record.status}`);
  const context = { source: 'resend-webhook', domain: name, status, brokenRecords };

  if (FAILED_DOMAIN_STATUSES.includes(status)) {
    logger.error(`email-domain: ${name} failed verification, emails may be rejected`, context);
  } else if (status === 'temporary_failure' || brokenRecords.length > 0) {
    logger.warning(`email-domain: ${name} has DNS records Resend cannot verify`, context);
  }
}

export async function POST(request: Request): Promise<Response> {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('resend-webhook: RESEND_WEBHOOK_SECRET is not set');
    return new Response(null, { status: 503 });
  }

  const payload = await request.text();
  let event: WebhookEventPayload;
  try {
    event = resend().webhooks.verify({
      payload,
      headers: {
        id: request.headers.get('svix-id') ?? '',
        timestamp: request.headers.get('svix-timestamp') ?? '',
        signature: request.headers.get('svix-signature') ?? '',
      },
      webhookSecret,
    });
  } catch {
    return new Response(null, { status: 400 });
  }

  if (event.type === 'domain.updated') reportDomainHealth(event.data);

  return new Response(null, { status: 200 });
}
