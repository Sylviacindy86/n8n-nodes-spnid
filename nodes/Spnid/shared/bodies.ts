import type { IDataObject } from 'n8n-workflow';

/** Whether a value counts as "not filled in" and must not be sent. */
export function isEmptyValue(value: unknown): boolean {
	if (value === undefined || value === null) {
		return true;
	}
	if (typeof value === 'string') {
		return value.trim() === '';
	}
	if (Array.isArray(value)) {
		return value.length === 0;
	}
	if (typeof value === 'object') {
		return Object.keys(value as object).length === 0;
	}
	return false;
}

/** Removes the fields that were left empty, also inside nested objects and lists. */
export function compact(input: IDataObject): IDataObject {
	const output: IDataObject = {};
	for (const [key, value] of Object.entries(input)) {
		let cleaned: unknown = value;
		if (Array.isArray(value)) {
			cleaned = value.filter((entry) => !isEmptyValue(entry));
		} else if (value !== null && typeof value === 'object') {
			cleaned = compact(value as IDataObject);
		}
		if (!isEmptyValue(cleaned)) {
			output[key] = cleaned as IDataObject[keyof IDataObject];
		}
	}
	return output;
}

/** The single values group of a fixed collection, for example `weight.values`. */
function fixedValues(group: unknown): IDataObject {
	if (group !== null && typeof group === 'object' && !Array.isArray(group)) {
		const values = (group as IDataObject).values;
		if (values !== null && typeof values === 'object' && !Array.isArray(values)) {
			return values as IDataObject;
		}
	}
	return {};
}

function positiveId(value: unknown): number | undefined {
	const id = typeof value === 'string' ? Number(value) : value;
	return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : undefined;
}

function tagList(value: unknown): string[] | undefined {
	if (value === undefined || value === null) {
		return undefined;
	}
	const tags = Array.isArray(value) ? value : [value];
	return tags.map((tag) => String(tag).trim()).filter((tag) => tag !== '');
}

/**
 * Maps the optional listing fields of the node (camelCase) to the API body
 * (snake_case). Empty fields are left out.
 */
export function buildListingFields(fields: IDataObject): IDataObject {
	const weight = fixedValues(fields.weight);
	const dimensions = fixedValues(fields.dimensions);
	const customs = fixedValues(fields.customs);

	return compact({
		title: fields.title,
		description: fields.description,
		listing_type: fields.listingType,
		condition: fields.condition,
		category_id: positiveId(fields.categoryId),
		subcategory_id: positiveId(fields.subcategoryId),
		brand: fields.brand,
		sku: fields.sku,
		gtin: fields.gtin,
		mpn: fields.mpn,
		color: fields.shade,
		size: fields.size,
		material: fields.material,
		gender: fields.gender,
		age_group: fields.ageGroup,
		tags: tagList(fields.tags),
		weight: compact({ value: weight.value, unit: weight.unit }),
		dimensions: compact({
			length: dimensions.length,
			width: dimensions.width,
			height: dimensions.height,
			unit: dimensions.unit,
		}),
		customs: compact({
			origin_country: customs.originCountry,
			tariff_number: customs.tariffNumber,
		}),
	});
}

function price(amount: unknown, currency: unknown): IDataObject | undefined {
	if (isEmptyValue(amount)) {
		return undefined;
	}
	return { amount: Number(amount), currency: isEmptyValue(currency) ? 'USD' : String(currency) };
}

/** The body of POST /v1/listings. */
export function buildListingCreateBody(
	title: string,
	priceAmount: number,
	priceCurrency: string,
	quantity: number,
	additionalFields: IDataObject,
): IDataObject {
	return compact({
		...buildListingFields(additionalFields),
		title,
		price: price(priceAmount, priceCurrency),
		quantity,
	});
}

/** The body of PATCH /v1/listings/{listing_id}: only the fields that were filled in. */
export function buildListingUpdateBody(fields: IDataObject): IDataObject {
	return buildListingFields(fields);
}

/** The body of PATCH /v1/listings/{listing_id}/inventory. */
export function buildInventoryBody(fields: IDataObject): IDataObject {
	return compact({
		price: price(fields.priceAmount, fields.priceCurrency),
		quantity: fields.quantity,
	});
}

/** The body of POST /v1/orders/{order_id}/shipment. */
export function buildShipmentBody(
	trackingNumber: string,
	additionalFields: IDataObject,
): IDataObject {
	return compact({
		tracking_number: trackingNumber,
		carrier: additionalFields.carrier,
	});
}
