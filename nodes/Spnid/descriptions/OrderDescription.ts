import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({
	show: {
		resource: ['order'],
		operation,
	},
});

export const orderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['order'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get an order',
				action: 'Get order',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many orders',
				action: 'Get many orders',
			},
			{
				name: 'Mark as Shipped',
				value: 'markAsShipped',
				description: 'Mark an order as shipped',
				action: 'Mark order as shipped',
			},
		],
		default: 'get',
	},
];

export const orderFields: INodeProperties[] = [
	{
		displayName: 'Order ID',
		name: 'orderId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of an order: "ord_" followed by 24 characters',
		displayOptions: showFor(['get', 'markAsShipped']),
	},

	/* -------------------------------------------------------------------------- */
	/*                              order:markAsShipped                           */
	/* -------------------------------------------------------------------------- */
	{
		displayName: 'Tracking Number',
		name: 'trackingNumber',
		type: 'string',
		required: true,
		default: '',
		description: 'The tracking number of the shipment',
		displayOptions: showFor(['markAsShipped']),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor(['markAsShipped']),
		options: [
			{
				displayName: 'Carrier',
				name: 'carrier',
				type: 'string',
				default: '',
				description:
					'The carrier. When left out, Spnid recognizes it from the tracking number when it can.',
			},
		],
	},

	/* -------------------------------------------------------------------------- */
	/*                                 order:getAll                               */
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
				resource: ['order'],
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
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Shipped', value: 'shipped' },
					{ name: 'To Ship', value: 'to_ship' },
				],
				default: 'to_ship',
			},
		],
	},
];
