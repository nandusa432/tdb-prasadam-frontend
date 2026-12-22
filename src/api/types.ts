export type ApiErrorCode = 'NETWORK_ERROR' | 'NOT_FOUND' | 'VALIDATION_ERROR'

export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export interface Temple {
  id: string
  name: string
  location: string
  description: string
}

export interface PrasadamItem {
  id: string
  templeId: string
  name: string
  description: string
  /** Price in INR (₹) */
  price: number
  dailyLimit: number
  isActive: boolean
}

export interface Counter {
  id: string
  templeId: string
  name: string
  timings: string
}

export type OrderStatus = 'confirmed' | 'collected' | 'cancelled'

export interface OrderItemInput {
  itemId: string
  quantity: number
}

export interface OrderItem {
  itemId: string
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface CreateOrderRequest {
  requestId: string
  templeId: string
  counterId: string
  devoteeName: string
  devoteePhone: string
  /** Local date formatted as YYYY-MM-DD */
  collectionDate: string
  items: OrderItemInput[]
}

export interface Order {
  id: string
  tokenNumber: string
  requestId: string
  templeId: string
  counterId: string
  devoteeName: string
  devoteePhone: string
  collectionDate: string
  items: OrderItem[]
  totalAmount: number
  status: OrderStatus
  createdAt: string
}

export interface GetOrdersQuery {
  templeId?: string
  status?: OrderStatus
  collectionDate?: string
  phone?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface GetOrdersResult {
  orders: Order[]
  total: number
  page: number
  pageSize: number
}

export interface MockApiConfig {
  minDelayMs: number
  maxDelayMs: number
  failRate: number
}
