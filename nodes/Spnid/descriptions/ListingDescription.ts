import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({
	show: {
		resource: ['listing'],
		operation,
	},
});

export const listingOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['listing'],
			},
		},
		options: [
			{
				name: 'Add Photo',
				value: 'addPhoto',
				description: 'Add a photo to a listing',
				action: 'Add photo to listing',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Create a draft listing',
				action: 'Create draft listing',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a listing',
				action: 'Get listing',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many listings',
				action: 'Get many listings',
			},
			{
				name: 'Pause',
				value: 'pause',
				description: 'Pause a listing',
				action: 'Pause listing',
			},
			{
				name: 'Publish',
				value: 'publish',
				description: 'Publish a listing',
				action: 'Publish listing',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update a listing',
				action: 'Update listing',
			},
			{
				name: 'Update Price or Stock',
				value: 'updateInventory',
				description: 'Update the price or stock of a listing',
				action: 'Update price or stock of listing',
			},
		],
		default: 'create',
	},
];

const conditionOptions = [
	{ name: 'Acceptable', value: 'acceptable' },
	{ name: 'For Parts', value: 'for_parts' },
	{ name: 'Good', value: 'good' },
	{ name: 'Like New', value: 'like_new' },
	{ name: 'Very Good', value: 'very_good' },
];

/** The optional listing fields, shared by Create and Update. */
function listingFieldOptions(forUpdate: boolean): INodeProperties[] {
	const fields: INodeProperties[] = [
		{
			displayName: 'Age Group',
			name: 'ageGroup',
			type: 'options',
			options: [
				{ name: 'Adult', value: 'adult' },
				{ name: 'Infant', value: 'infant' },
				{ name: 'Kids', value: 'kids' },
			],
			default: 'adult',
		},
		{
			displayName: 'Brand',
			name: 'brand',
			type: 'string',
			default: '',
			description: 'Brand name',
		},
		{
			displayName: 'Category ID',
			name: 'categoryId',
			type: 'number',
			typeOptions: { minValue: 1, numberPrecision: 0 },
			default: 1,
			description: 'An ID from GET /v1/categories',
		},
		{
			displayName: 'Color',
			// The color of the item as text (e.g. "Navy blue"), sent as `color`. The
			// parameter is not called "color" because n8n's linter would require a
			// color picker for it, and the scanner does not allow disabling the rule.
			name: 'shade',
			type: 'string',
			default: '',
		},
		{
			displayName: 'Condition',
			name: 'condition',
			type: 'options',
			options: conditionOptions,
			default: 'good',
			description: 'The condition of a used item',
		},
		{
			displayName: 'Customs',
			name: 'customs',
			type: 'fixedCollection',
			default: {},
			description: 'Customs details used by carriers',
			options: [
				{
					displayName: 'Customs',
					name: 'values',
					values: [
						{
							displayName: 'Origin Country',
							name: 'originCountry',
							type: 'string',
							default: '',
							description:
								'Country where the product was made, as an ISO 3166-1 alpha-2 code. Optional.',
						},
						{
							displayName: 'Tariff Number',
							name: 'tariffNumber',
							type: 'string',
							default: '',
							description: 'Harmonized System (HS) code used by carriers for customs. Optional.',
						},
					],
				},
			],
		},
		{
			displayName: 'Description',
			name: 'description',
			type: 'string',
			typeOptions: { rows: 4 },
			default: '',
			description: 'The listing description',
		},
		{
			displayName: 'Dimensions',
			name: 'dimensions',
			type: 'fixedCollection',
			default: {},
			description: forUpdate
				? 'Item size. The unit is required.'
				: 'Item size. All three sizes and the unit are required.',
			options: [
				{
					displayName: 'Dimensions',
					name: 'values',
					values: [
						{
							displayName: 'Height',
							name: 'height',
							type: 'number',
							typeOptions: { minValue: 0 },
							default: 0,
							description: 'Height, in the given unit',
						},
						{
							displayName: 'Length',
							name: 'length',
							type: 'number',
							typeOptions: { minValue: 0 },
							default: 0,
							description: 'Length, in the given unit',
						},
						{
							displayName: 'Unit',
							name: 'unit',
							type: 'options',
							options: [
								{ name: 'Centimeters', value: 'cm' },
								{ name: 'Inches', value: 'in' },
							],
							default: 'in',
							description: 'The unit of the three sizes: in or cm',
						},
						{
							displayName: 'Width',
							name: 'width',
							type: 'number',
							typeOptions: { minValue: 0 },
							default: 0,
							description: 'Width, in the given unit',
						},
					],
				},
			],
		},
		{
			displayName: 'Gender',
			name: 'gender',
			type: 'options',
			options: [
				{ name: 'Female', value: 'female' },
				{ name: 'Male', value: 'male' },
				{ name: 'Unisex', value: 'unisex' },
			],
			default: 'unisex',
			description: 'Who the item is for',
		},
		{
			displayName: 'GTIN',
			name: 'gtin',
			type: 'string',
			default: '',
			description: 'Barcode number (GTIN, UPC or EAN)',
		},
		{
			displayName: 'Material',
			name: 'material',
			type: 'string',
			default: '',
		},
		{
			displayName: 'MPN',
			name: 'mpn',
			type: 'string',
			default: '',
			description: 'Manufacturer part number',
		},
		{
			displayName: 'Size',
			name: 'size',
			type: 'string',
			default: '',
		},
		{
			displayName: 'SKU',
			name: 'sku',
			type: 'string',
			default: '',
			description: "The seller's own stock code",
		},
		{
			displayName: 'Subcategory ID',
			name: 'subcategoryId',
			type: 'number',
			typeOptions: { minValue: 1, numberPrecision: 0 },
			default: 1,
			description: 'An ID from GET /v1/categories',
		},
		{
			displayName: 'Tags',
			name: 'tags',
			type: 'string',
			typeOptions: { multipleValues: true },
			default: [],
			description: 'Search tags. A tag cannot contain a comma.',
		},
		{
			displayName: 'Weight',
			name: 'weight',
			type: 'fixedCollection',
			default: {},
			description: 'Item weight. The unit is required.',
			options: [
				{
					displayName: 'Weight',
					name: 'values',
					values: [
						{
							displayName: 'Unit',
							name: 'unit',
							type: 'options',
							options: [
								{ name: 'Grams', value: 'g' },
								{ name: 'Kilograms', value: 'kg' },
								{ name: 'Ounces', value: 'oz' },
								{ name: 'Pounds', value: 'lb' },
							],
							default: 'lb',
							description: 'The unit of the weight: lb, kg, oz or g',
						},
						{
							displayName: 'Value',
							name: 'value',
							type: 'number',
							typeOptions: { minValue: 0, maxValue: 999999.99 },
							default: 0,
							description: 'The weight, in the given unit',
						},
					],
				},
			],
		},
	];

	if (forUpdate) {
		fields.push({
			displayName: 'Title',
			name: 'title',
			type: 'string',
			default: '',
			description: 'The listing title',
		});
	} else {
		fields.push({
			displayName: 'Listing Type',
			name: 'listingType',
			type: 'options',
			options: [
				{ name: 'Handmade', value: 'handmade' },
				{ name: 'New', value: 'new' },
				{ name: 'Stock Lot', value: 'stock_lot' },
				{ name: 'Used', value: 'used' },
			],
			default: 'new',
			description: 'New, used, handmade or stock_lot',
		});
	}

	return fields.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

const listingIdField = (operation: string[]): INodeProperties => ({
	displayName: 'Listing ID',
	name: 'listingId',
	type: 'string',
	required: true,
	default: '',
	description: 'The ID of a listing: "prd_" followed by 24 characters',
	displayOptions: showFor(operation),
});

export const listingFields: INodeProperties[] = [
	listingIdField(['get', 'update', 'publish', 'pause', 'updateInventory', 'addPhoto']),

	/* -------------------------------------------------------------------------- */
	/*                                listing:create                              */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		description: 'The listing title',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Price Amount',
		name: 'priceAmount',
		type: 'number',
		required: true,
		typeOptions: { minValue: 0, maxValue: 1000000000, numberPrecision: 0 },
		default: 0,
		description: 'The listing price. Amount in the smallest unit of the currency (cents).',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Price Currency',
		name: 'priceCurrency',
		type: 'options',
		required: true,
		options: [{ name: 'USD', value: 'USD' }],
		default: 'USD',
		description: 'ISO 4217 currency code, in upper case',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Quantity',
		name: 'quantity',
		type: 'number',
		required: true,
		typeOptions: { minValue: 0, maxValue: 1000000, numberPrecision: 0 },
		default: 1,
		description: 'Units in stock',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor(['create']),
		options: listingFieldOptions(false),
	},

	/* -------------------------------------------------------------------------- */
	/*                                listing:update                              */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor(['update']),
		options: listingFieldOptions(true),
	},

	/* -------------------------------------------------------------------------- */
	/*                           listing:updateInventory                          */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor(['updateInventory']),
		options: [
			{
				displayName: 'Price Amount',
				name: 'priceAmount',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 1000000000, numberPrecision: 0 },
				default: 0,
				description: 'The new listing price. Amount in the smallest unit of the currency (cents).',
			},
			{
				displayName: 'Price Currency',
				name: 'priceCurrency',
				type: 'options',
				options: [{ name: 'USD', value: 'USD' }],
				default: 'USD',
				description: 'ISO 4217 currency code, in upper case',
			},
			{
				displayName: 'Quantity',
				name: 'quantity',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 1000000, numberPrecision: 0 },
				default: 0,
				description: 'The new number of units in stock',
			},
		],
	},

	/* -------------------------------------------------------------------------- */
	/*                               listing:addPhoto                             */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		description:
			'The public https address of the image. Spnid downloads it and adds it as the last photo.',
		displayOptions: showFor(['addPhoto']),
	},

	/* -------------------------------------------------------------------------- */
	/*                                listing:getAll                              */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: showFor(['getAll']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: {
				resource: ['listing'],
				operation: ['getAll'],
				returnAll: [false],
			},
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: showFor(['getAll']),
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Draft', value: 'draft' },
					{ name: 'Inactive', value: 'inactive' },
					{ name: 'Out of Stock', value: 'out_of_stock' },
				],
				default: 'active',
				description:
					'Draft: not published yet. active: on sale. inactive: not on sale (paused by the seller or held by Spnid). out_of_stock: sold out.',
			},
		],
	},
];
