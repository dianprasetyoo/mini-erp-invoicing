// the gateway verifies the JWT, then passes who the user is to the services in these headers
export const GatewayHeader = {
  USER_ID: 'x-user-id',
  // services reject any request without it, so they can't be called around the gateway
  SECRET: 'x-gateway-secret',
} as const;

export type GatewayHeader = (typeof GatewayHeader)[keyof typeof GatewayHeader];
