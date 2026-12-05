'use strict';

// Unit tests for the request bodies: fields left empty are never sent.

const test = require('node:test');
const assert = require('node:assert/strict');

const {
	buildInventoryBody,
	buildListingCreateBody,
	buildListingUpdateBody,
	buildShipmentBody,
	compact,
} = require('../dist/nodes/Spnid/shared/bodies.js');

test('create: only the required fields when nothing else is filled in', () => {
	assert.deepEqual(buildListingCreateBody('Hand-thrown ceramic mug', 2500, 'USD', 10, {}), {
		title: 'Hand-thrown ceramic mug',
		price: { amount: 2500, currency: 'USD' },
		quantity: 10,
	});
});

test('create: empty strings, empty tags and empty groups are not sent', () => {
	const body = buildListingCreateBody('Mug', 2500, 'USD', 0, {
		description: '',
		brand: '   ',
		tags: [],
		weight: {},
		dimensions: { values: {} },
		customs: { values: { originCountry: '', tariffNumber: '' } },
	});
	assert.deepEqual(body, {
		title: 'Mug',
		price: { amount: 2500, currency: 'USD' },
		quantity: 0,
	});
});

test('create: filled fields are mapped to the API names', () => {
	const body = buildListingCreateBody('Mug', 2500, 'USD', 10, {
		description: 'Stoneware mug, 12 oz, dishwasher safe.',
		listingType: 'handmade',
		condition: 'like_new',
		categoryId: 12,
		subcategoryId: 34,
		brand: 'Acme',
		sku: 'MUG-BLUE-12',
		gtin: '0123456789012',
		mpn: 'M-1',
		shade: 'Blue',
		size: '12 oz',
		material: 'Stoneware',
		gender: 'unisex',
		ageGroup: 'adult',
		tags: ['mug', '', 'ceramic'],
		weight: { values: { value: 0.8, unit: 'lb' } },
		dimensions: { values: { length: 4, width: 3, height: 5, unit: 'in' } },
		customs: { values: { originCountry: 'US', tariffNumber: '6912.00' } },
	});
	assert.deepEqual(body, {
		title: 'Mug',
		description: 'Stoneware mug, 12 oz, dishwasher safe.',
		listing_type: 'handmade',
		condition: 'like_new',
		category_id: 12,
		subcategory_id: 34,
		brand: 'Acme',
		sku: 'MUG-BLUE-12',
		gtin: '0123456789012',
		mpn: 'M-1',
		color: 'Blue',
		size: '12 oz',
		material: 'Stoneware',
		gender: 'unisex',
		age_group: 'adult',
		tags: ['mug', 'ceramic'],
		weight: { value: 0.8, unit: 'lb' },
		dimensions: { length: 4, width: 3, height: 5, unit: 'in' },
		customs: { origin_country: 'US', tariff_number: '6912.00' },
		price: { amount: 2500, currency: 'USD' },
		quantity: 10,
	});
});

test('update: only the fields that were filled in (JSON Merge Patch)', () => {
	assert.deepEqual(buildListingUpdateBody({}), {});
	assert.deepEqual(buildListingUpdateBody({ title: 'New title', description: '', sku: '' }), {
		title: 'New title',
	});
	assert.deepEqual(buildListingUpdateBody({ weight: { values: { unit: 'kg' } } }), {
		weight: { unit: 'kg' },
	});
});

test('inventory: price, quantity or both; zero is a real value', () => {
	assert.deepEqual(buildInventoryBody({}), {});
	assert.deepEqual(buildInventoryBody({ quantity: 0 }), { quantity: 0 });
	assert.deepEqual(buildInventoryBody({ priceAmount: 1999 }), {
		price: { amount: 1999, currency: 'USD' },
	});
	assert.deepEqual(buildInventoryBody({ priceAmount: 1999, priceCurrency: 'USD', quantity: 8 }), {
		price: { amount: 1999, currency: 'USD' },
		quantity: 8,
	});
});

test('shipment: the carrier is sent only when filled in', () => {
	assert.deepEqual(buildShipmentBody('1Z999AA10123456784', {}), {
		tracking_number: '1Z999AA10123456784',
	});
	assert.deepEqual(buildShipmentBody('1Z999AA10123456784', { carrier: '' }), {
		tracking_number: '1Z999AA10123456784',
	});
	assert.deepEqual(buildShipmentBody('1Z999AA10123456784', { carrier: 'UPS' }), {
		tracking_number: '1Z999AA10123456784',
		carrier: 'UPS',
	});
});

test('compact keeps false and 0, drops null, undefined and empty values', () => {
	assert.deepEqual(compact({ a: 0, b: false, c: null, d: undefined, e: '', f: [], g: {} }), {
		a: 0,
		b: false,
	});
});
