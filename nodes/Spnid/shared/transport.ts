import { randomUUID } from 'crypto';
import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	INode,
	IWebhookFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError, sleep } from 'n8n-workflow';

/** The Spnid API host. Every path below starts with /v1. */
export const SPNID_API_BASE_URL = 'https://api.spnid.com';

export const SPNID_CREDENTIAL_TYPE = 'spnidApi';

export type SpnidContext = IExecuteFunctions | IHookFunctions | IWebhookFunctions;

export interface SpnidRequestOptions {
	body?: IDataObject;
	qs?: IDataObject;
	headers?: IDataObject;
	itemIndex?: number;
}

export interface SpnidResponse {
	statusCode: number;
	headers: IDataObject;
	body: unknown;
}

export interface SpnidProblem {
	type?: string;
	title?: string;
	status?: number;
	detail?: string;
	request_id?: string;
	reason?: string;
	errors?: Array<{ field?: string; message?: string }>;
}

/** Shown when an ID that goes into a request path is not a Spnid ID. */
export const INVALID_ID_MESSAGE =
	'That ID is not valid. Copy it from Spnid: it looks like prd_… or ord_…';

/** The only characters an ID may have in a path: never `.`, `/` or `%`. */
const PATH_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * The one way a value enters a request path, for example a listing ID. It
 * accepts only letters, digits, `_` and `-` (after trimming), so `.` or `..`
 * can never change the path; anything else throws.
 */
export function pathSegment(node: INode, value: unknown, itemIndex?: number): string {
	const id = typeof value === 'string' ? value.trim() : '';
	if (!PATH_ID_PATTERN.test(id)) {
		throw new NodeOperationError(node, INVALID_ID_MESSAGE, { itemIndex });
	}
	return id;
}

/** The headers sent with every request. POST requests get a new Idempotency-Key. */
export function buildRequestHeaders(
	method: IHttpRequestMethods,
	extra: IDataObject = {},
	newKey: () => string = randomUUID,
): IDataObject {
	const headers: IDataObject = { Accept: 'application/json', ...extra };
	if (method === 'POST') {
		headers['Idempotency-Key'] = newKey();
	}
	return headers;
}

export function isSuccess(response: SpnidResponse): boolean {
	return response.statusCode >= 200 && response.statusCode < 300;
}

/** Reads a header case-insensitively. */
export function getHeader(response: SpnidResponse, name: string): string | undefined {
	const wanted = name.toLowerCase();
	for (const [key, value] of Object.entries(response.headers)) {
		if (key.toLowerCase() === wanted) {
			if (Array.isArray(value)) {
				return value.length > 0 ? String(value[0]) : undefined;
			}
			return value === undefined || value === null ? undefined : String(value);
		}
	}
	return undefined;
}

function asProblem(body: unknown): SpnidProblem {
	if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
		return body as SpnidProblem;
	}
	return {};
}

/**
 * The lines shown under the error message: one per refused field, then the
 * reason of a 409 and the request ID to quote to Spnid support.
 */
export function problemDescription(problem: SpnidProblem): string | undefined {
	const lines: string[] = [];
	if (Array.isArray(problem.errors)) {
		for (const entry of problem.errors) {
			if (entry && typeof entry.message === 'string') {
				lines.push(
					typeof entry.field === 'string' ? `${entry.field}: ${entry.message}` : entry.message,
				);
			}
		}
	}
	if (typeof problem.reason === 'string') {
		lines.push(`reason: ${problem.reason}`);
	}
	if (typeof problem.request_id === 'string') {
		lines.push(`request_id: ${problem.request_id}`);
	}
	return lines.length > 0 ? lines.join('\n') : undefined;
}

/**
 * Turns an error answer of the Spnid API (application/problem+json) into a
 * NodeApiError whose message is the problem `detail`.
 */
export function spnidApiError(
	node: INode,
	response: SpnidResponse,
	options: { itemIndex?: number; message?: string } = {},
): NodeApiError {
	const problem = asProblem(response.body);
	const detail = typeof problem.detail === 'string' ? problem.detail : undefined;
	const title = typeof problem.title === 'string' ? problem.title : undefined;
	const message = options.message ?? detail ?? title;
	const details = problemDescription(problem);
	const description =
		options.message !== undefined && detail !== undefined
			? [detail, details].filter((line) => line !== undefined).join('\n')
			: details;

	return new NodeApiError(node, problem as JsonObject, {
		message,
		description,
		httpCode: String(response.statusCode),
		itemIndex: options.itemIndex,
	});
}

/**
 * Only the message and code of a network error. The original error can carry
 * the request settings, with the Authorization header and the API key, so it
 * is never passed on.
 */
export function networkErrorSummary(error: unknown): JsonObject {
	const summary: JsonObject = {};
	if (error !== null && typeof error === 'object') {
		const { message, code } = error as { message?: unknown; code?: unknown };
		if (typeof message === 'string') {
			summary.message = message;
		}
		if (typeof code === 'string' || typeof code === 'number') {
			summary.code = code;
		}
	} else if (typeof error === 'string') {
		summary.message = error;
	}
	return summary;
}

/** How many times a request answered with 429 is sent again. */
export const RATE_LIMIT_MAX_RETRIES = 3;

/** The longest wait before one retry, in seconds. */
export const RATE_LIMIT_MAX_WAIT_SECONDS = 30;

/** The wait when Retry-After is missing or not a number, in seconds. */
export const RATE_LIMIT_DEFAULT_WAIT_SECONDS = 1;

/**
 * How the retry waits. Tests replace `wait` so that no test really sleeps.
 */
export const rateLimitRetry: { wait: (milliseconds: number) => Promise<void> } = {
	wait: async (milliseconds: number) => await sleep(milliseconds),
};

/** The seconds to wait before retrying a 429: Retry-After, at most 30, else 1. */
export function retryAfterSeconds(response: SpnidResponse): number {
	const value = getHeader(response, 'retry-after');
	const seconds = value === undefined || value.trim() === '' ? NaN : Number(value.trim());
	if (!Number.isFinite(seconds) || seconds < 0) {
		return RATE_LIMIT_DEFAULT_WAIT_SECONDS;
	}
	return Math.min(seconds, RATE_LIMIT_MAX_WAIT_SECONDS);
}

/**
 * Sends one request to the Spnid API and returns the status, headers and body.
 * A 429 answer is retried up to 3 times after the Retry-After wait; a POST is
 * retried with the same Idempotency-Key. If the last answer is still 429, it is
 * returned as it is.
 */
export async function spnidApiRawRequest(
	this: SpnidContext,
	method: IHttpRequestMethods,
	path: string,
	options: SpnidRequestOptions = {},
): Promise<SpnidResponse> {
	// Built once: every retry of a POST sends the same Idempotency-Key.
	const headers = buildRequestHeaders(method, options.headers);

	let attempt = 0;
	for (;;) {
		const request: IHttpRequestOptions = {
			method,
			url: `${SPNID_API_BASE_URL}${path}`,
			headers: { ...headers },
			json: true,
			returnFullResponse: true,
			ignoreHttpStatusErrors: true,
		};
		if (options.qs !== undefined && Object.keys(options.qs).length > 0) {
			request.qs = options.qs;
		}
		if (options.body !== undefined) {
			request.body = options.body;
		}

		let response: { statusCode?: number; headers?: IDataObject; body?: unknown };
		try {
			response = (await this.helpers.httpRequestWithAuthentication.call(
				this,
				SPNID_CREDENTIAL_TYPE,
				request,
			)) as { statusCode?: number; headers?: IDataObject; body?: unknown };
		} catch (error) {
			throw new NodeApiError(this.getNode(), networkErrorSummary(error), {
				itemIndex: options.itemIndex,
			});
		}

		const result: SpnidResponse = {
			statusCode: typeof response.statusCode === 'number' ? response.statusCode : 0,
			headers: response.headers ?? {},
			body: response.body,
		};

		if (result.statusCode !== 429 || attempt >= RATE_LIMIT_MAX_RETRIES) {
			return result;
		}
		attempt++;
		await rateLimitRetry.wait(retryAfterSeconds(result) * 1000);
	}
}

/** Sends one request and returns the body, or throws the API error. */
export async function spnidApiRequest(
	this: SpnidContext,
	method: IHttpRequestMethods,
	path: string,
	options: SpnidRequestOptions = {},
): Promise<IDataObject> {
	const response = await spnidApiRawRequest.call(this, method, path, options);
	if (!isSuccess(response)) {
		throw spnidApiError(this.getNode(), response, { itemIndex: options.itemIndex });
	}
	const body = response.body;
	if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
		return body as IDataObject;
	}
	return {};
}

/**
 * Reads a paginated list (`data` and `next_page_token`). With `limit` it stops
 * once it has that many items; without it, it reads every page.
 */
export async function spnidApiRequestAllItems(
	this: SpnidContext,
	path: string,
	qs: IDataObject,
	limit: number | undefined,
	itemIndex?: number,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let pageToken: string | undefined;

	do {
		const remaining = limit === undefined ? 100 : limit - items.length;
		const pageQs: IDataObject = { ...qs, limit: Math.max(1, Math.min(100, remaining)) };
		if (pageToken !== undefined) {
			pageQs.page_token = pageToken;
		}
		const page = await spnidApiRequest.call(this, 'GET', path, { qs: pageQs, itemIndex });
		const data = Array.isArray(page.data) ? (page.data as IDataObject[]) : [];
		items.push(...data);
		pageToken =
			typeof page.next_page_token === 'string' && page.next_page_token !== ''
				? page.next_page_token
				: undefined;
	} while (pageToken !== undefined && (limit === undefined || items.length < limit));

	return limit === undefined ? items : items.slice(0, limit);
}
