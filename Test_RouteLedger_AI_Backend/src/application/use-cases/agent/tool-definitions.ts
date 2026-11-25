import { ToolDefinition } from '../../ports/outbound/llm-provider.port';

export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: 'getMerchantBilling',
    description:
      'Get report for a merchant including: count of completed deliveries, count of failed deliveries, ' +
      'total cost, and cost breakdown (base, distance, night surcharge). ' +
      'Use this for questions about how many deliveries a merchant has (completed, failed), ' +
      'revenue, billing, invoicing, or cost totals. Requires a merchantId and date range.',
    parameters: {
      type: 'object',
      properties: {
        merchantId: {
          type: 'string',
          description: 'UUID of the merchant',
        },
        from: {
          type: 'string',
          description: 'Start date in ISO 8601 format (inclusive)',
        },
        to: {
          type: 'string',
          description: 'End date in ISO 8601 format (inclusive)',
        },
      },
      required: ['merchantId', 'from', 'to'],
    },
  },
  {
    name: 'getCourierDeliveryStats',
    description:
      'Get delivery statistics for a specific courier: count of deliveries grouped by status ' +
      '(CREADA, ASIGNADA, RECOGIDA, EN_RUTA, ENTREGADA, FALLIDA). ' +
      'Use this ONLY when the user asks about a specific courier by name or ID. ' +
      'Requires a courierId — use searchDeliveries first to find courier IDs if needed.',
    parameters: {
      type: 'object',
      properties: {
        courierId: {
          type: 'string',
          description: 'UUID of the courier',
        },
        from: {
          type: 'string',
          description: 'Start date in ISO 8601 format (inclusive)',
        },
        to: {
          type: 'string',
          description: 'End date in ISO 8601 format (inclusive)',
        },
      },
      required: ['courierId', 'from', 'to'],
    },
  },
  {
    name: 'searchDeliveries',
    description:
      'Search deliveries by merchant name, courier name, or tracking number. ' +
      'Returns delivery details including tracking number, status, merchant, courier, and cost. ' +
      'Use this to find specific deliveries, list deliveries, or look up courier/merchant info.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search term (min 2 characters)',
        },
        page: {
          type: 'number',
          description: 'Page number (default 1)',
        },
        limit: {
          type: 'number',
          description: 'Results per page (max 50, default 10)',
        },
      },
      required: ['query'],
    },
  },
];
