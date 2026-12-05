import { createHmac, timingSafeEqual } from 'crypto';

/** How far the webhook-timestamp may be from now, in seconds. */
export const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

const SECRET_PREFIX = 'whsec_';

export interface SignatureInput {
	/** The signing secret of the endpoint (whsec_…). */
	secret: string;
	/** The webhook-id header. */
	id: string | undefined;
	/** The webhook-timestamp header, in seconds since the Unix epoch. */
	timestamp: string | undefined;
	/** The webhook-signature header: one or more "v1,<base64>" separated by a space. */
	signature: string | undefined;
	/** The raw request body, exactly as it arrived. */
	body: unknown;
	/** The current time, in seconds since the Unix epoch. */
	nowSeconds: number;
	toleranceSeconds?: number;
}

/** The HMAC key: the base64-decoded part of the secret after "whsec_". */
export function signingKey(secret: string): Buffer | undefined {
	const encoded = secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret;
	if (encoded === '') {
		return undefined;
	}
	const key = Buffer.from(encoded, 'base64');
	return key.length > 0 ? key : undefined;
}

/** The base64 HMAC-SHA256 of "id.timestamp.body" (Standard Webhooks). */
export function computeSignature(
	secret: string,
	id: string,
	timestamp: string,
	body: Buffer | string,
): string | undefined {
	const key = signingKey(secret);
	if (key === undefined) {
		return undefined;
	}
	const hmac = createHmac('sha256', key);
	hmac.update(`${id}.${timestamp}.`);
	hmac.update(typeof body === 'string' ? Buffer.from(body, 'utf8') : body);
	return hmac.digest('base64');
}

function constantTimeEqual(a: string, b: string): boolean {
	const left = Buffer.from(a, 'utf8');
	const right = Buffer.from(b, 'utf8');
	if (left.length !== right.length) {
		return false;
	}
	return timingSafeEqual(left, right);
}

/**
 * Whether a notification really comes from Spnid: the timestamp is within the
 * tolerance and at least one v1 signature matches the raw body.
 */
export function verifyWebhookSignature(input: SignatureInput): boolean {
	const { secret, id, timestamp, signature, body, nowSeconds } = input;
	const tolerance = input.toleranceSeconds ?? SIGNATURE_TOLERANCE_SECONDS;

	if (!id || !timestamp || !signature) {
		return false;
	}
	if (!Buffer.isBuffer(body) && typeof body !== 'string') {
		return false;
	}
	if (!/^\d+$/.test(timestamp)) {
		return false;
	}
	const sentAt = Number(timestamp);
	if (!Number.isSafeInteger(sentAt) || Math.abs(nowSeconds - sentAt) > tolerance) {
		return false;
	}

	const expected = computeSignature(secret, id, timestamp, body);
	if (expected === undefined) {
		return false;
	}

	let matched = false;
	for (const part of signature.split(' ')) {
		const comma = part.indexOf(',');
		if (comma === -1) {
			continue;
		}
		const version = part.slice(0, comma);
		const value = part.slice(comma + 1);
		if (version === 'v1' && constantTimeEqual(value, expected)) {
			matched = true;
		}
	}
	return matched;
}
