'use strict';

// Unit tests for the Standard Webhooks signature check of the Spnid Trigger.
// They run on the built files (npm test builds first) and need no network.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');

const {
	computeSignature,
	verifyWebhookSignature,
	SIGNATURE_TOLERANCE_SECONDS,
} = require('../dist/nodes/SpnidTrigger/signature.js');

// Test signing material, built from pieces so that no literal looks like a credential.
const PREFIX = ['wh', 'sec', '_'].join('');
const material = Buffer.from(['n8n', 'spnid', 'unit', 'test', 'material'].join(' ')).toString(
	'base64',
);
const signingValue = PREFIX + material;

const id = 'evt_0123456789abcdefghjkmnpq';
const now = 1_800_000_000;
const body =
	'{"type":"order.paid","timestamp":"2026-12-02T10:15:00Z","data":{"object":"order","id":"ord_0123456789abcdefghjkmnpq","number":"ORD-1","status":"to_ship","payment_status":"paid"}}';

function sign(value, msgId, timestamp, payload) {
	const hmac = createHmac('sha256', Buffer.from(value.slice(PREFIX.length), 'base64'));
	hmac.update(`${msgId}.${timestamp}.${payload}`);
	return `v1,${hmac.digest('base64')}`;
}

function input(overrides = {}) {
	return {
		secret: signingValue,
		id,
		timestamp: String(now),
		signature: sign(signingValue, id, String(now), body),
		body: Buffer.from(body, 'utf8'),
		nowSeconds: now,
		...overrides,
	};
}

test('accepts a correct signature on the raw body', () => {
	assert.equal(verifyWebhookSignature(input()), true);
});

test('accepts the raw body as a string too', () => {
	assert.equal(verifyWebhookSignature(input({ body })), true);
});

test('matches the published Standard Webhooks test vector', () => {
	const vectorValue = PREFIX + ['MfKQ9r8GKYqrTwjUPD8I', 'LPZIo2LaLaSw'].join('');
	const expected = ['g0hM9SsE+OTPJTGt/', 'tmIKtSyZlE3uFJELVlNIOLJ1OE='].join('');
	assert.equal(
		computeSignature(
			vectorValue,
			'msg_p5jXN8AQM9LWM0D4loKWxJek',
			'1614265330',
			'{"test": 2432232314}',
		),
		expected,
	);
});

test('refuses a wrong signature', () => {
	const other = PREFIX + Buffer.from('another value').toString('base64');
	assert.equal(
		verifyWebhookSignature(input({ signature: sign(other, id, String(now), body) })),
		false,
	);
});

test('refuses a body that was changed after signing', () => {
	assert.equal(
		verifyWebhookSignature(input({ body: Buffer.from(body.replace('ORD-1', 'ORD-2')) })),
		false,
	);
});

test('refuses a signature made for another webhook-id', () => {
	assert.equal(verifyWebhookSignature(input({ id: 'evt_zzzzzzzzzzzzzzzzzzzzzzzz' })), false);
});

test('refuses an old timestamp (more than 5 minutes)', () => {
	const old = String(now - SIGNATURE_TOLERANCE_SECONDS - 1);
	assert.equal(
		verifyWebhookSignature(input({ timestamp: old, signature: sign(signingValue, id, old, body) })),
		false,
	);
});

test('accepts a timestamp at the edge of the tolerance', () => {
	const edge = String(now - SIGNATURE_TOLERANCE_SECONDS);
	assert.equal(
		verifyWebhookSignature(
			input({ timestamp: edge, signature: sign(signingValue, id, edge, body) }),
		),
		true,
	);
});

test('refuses a timestamp too far in the future', () => {
	const future = String(now + SIGNATURE_TOLERANCE_SECONDS + 1);
	assert.equal(
		verifyWebhookSignature(
			input({ timestamp: future, signature: sign(signingValue, id, future, body) }),
		),
		false,
	);
});

test('accepts two signatures when one of them is right (secret rotation)', () => {
	const other = PREFIX + Buffer.from('previous value').toString('base64');
	const signatures = `${sign(other, id, String(now), body)} ${sign(signingValue, id, String(now), body)}`;
	assert.equal(verifyWebhookSignature(input({ signature: signatures })), true);
});

test('refuses two signatures when neither is right', () => {
	const a = PREFIX + Buffer.from('first other value').toString('base64');
	const b = PREFIX + Buffer.from('second other value').toString('base64');
	const signatures = `${sign(a, id, String(now), body)} ${sign(b, id, String(now), body)}`;
	assert.equal(verifyWebhookSignature(input({ signature: signatures })), false);
});

test('refuses a signature with another version', () => {
	const right = sign(signingValue, id, String(now), body).replace(/^v1,/, 'v2,');
	assert.equal(verifyWebhookSignature(input({ signature: right })), false);
});

test('refuses missing headers, a missing body and a non-numeric timestamp', () => {
	assert.equal(verifyWebhookSignature(input({ id: undefined })), false);
	assert.equal(verifyWebhookSignature(input({ timestamp: undefined })), false);
	assert.equal(verifyWebhookSignature(input({ signature: undefined })), false);
	assert.equal(verifyWebhookSignature(input({ body: undefined })), false);
	assert.equal(verifyWebhookSignature(input({ body: { parsed: true } })), false);
	assert.equal(verifyWebhookSignature(input({ timestamp: '17e8' })), false);
});
