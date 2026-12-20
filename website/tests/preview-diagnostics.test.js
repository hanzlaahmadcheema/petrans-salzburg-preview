const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('Preview diagnostics are owner-protected, redacted and unavailable outside Preview', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'petrans-preview-diagnostics-'));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    VERCEL_ENV: 'preview',
    PETRANS_DATA_DIR: dataDir,
    PETRANS_BOOKING_STORE: 'supabase',
    SUPABASE_URL: 'https://wfzvevqoqjhcuqabzfae.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_diagnostic_fixture_not_real',
    OWNER_API_TOKEN: 'fixture-owner-token-with-at-least-32-chars',
    PETRANS_LIVE_MODE: 'false',
    STRIPE_SECRET_KEY: 'sk_test_diagnostic_fixture',
    STRIPE_PUBLISHABLE_KEY: 'pk_test_diagnostic_fixture',
    STRIPE_WEBHOOK_SECRET: 'whsec_diagnostic_fixture',
    NOTIFICATIONS_ENABLED: 'true',
    NOTIFICATIONS_CONTROLLED_TEST: 'true',
    BREVO_SANDBOX_MODE: 'false',
    BREVO_API_KEY: 'fixture-brevo-secret',
    AGENT_INBOX_ENABLED: 'true',
    AGENT_INBOX_URL: 'https://inbox.example',
    AGENT_INBOX_API_KEY: 'fixture-agent-inbox-key-with-32-chars'
  });

  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => {
    server.close();
    fs.rmSync(dataDir, {recursive: true, force: true});
  });
  const base = `http://127.0.0.1:${server.address().port}/api/owner/preview-diagnostics`;

  const unauthorized = await fetch(base);
  assert.equal(unauthorized.status, 403);

  const response = await fetch(base, {headers: {authorization: 'Bearer ' + process.env.OWNER_API_TOKEN}});
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.environment, 'preview');
  assert.equal(body.bookingStore, 'supabase');
  assert.equal(body.databaseProjectRef, 'wfzvevqoqjhcuqabzfae');
  assert.equal(body.stripeMode, 'test');
  assert.equal(body.stripeWebhookConfigured, true);
  assert.equal(body.notifications.deliveryEnabled, true);
  assert.equal(body.notifications.customerTestRecipientAllowlist, 'enforced');
  assert.equal(body.notifications.ownerEmailRecipient, 'hello@hanzlaahmad.com');
  assert.equal(body.notifications.ownerEmailRecipientInControlledAllowlist, true);
  assert.equal(body.agentInbox.enabled, true);
  assert.equal(body.agentInbox.transportConfigured, true);
  assert.equal(body.agentInbox.recipientVerified, false);
  assert.doesNotMatch(JSON.stringify(body), /fixture-owner-token|fixture-brevo-secret|diagnostic_fixture|fixture-agent-inbox-key|sb_secret_/);

  process.env.VERCEL_ENV = 'production';
  const notifications = require('../notifications');
  assert.equal(notifications.getOwnerEmailRecipient({recipientEmail:'info@petranstaxisalzburg.com'}),
    'info@petranstaxisalzburg.com');
  const hidden = await fetch(base, {headers: {authorization: 'Bearer ' + process.env.OWNER_API_TOKEN}});
  assert.equal(hidden.status, 404);
});
