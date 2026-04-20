export interface Customer {
  id: string
  code: string
  name_th: string
  name_en?: string
  line_group?: string
  address?: string
  phone?: string
  delivery_zone?: string
  is_active: boolean
}

export interface Product {
  id: string
  code: string
  name_th: string
  name_mm?: string
  unit: string
  price_per_unit?: number
  vendor?: string
  category?: string
  is_active: boolean
}

export interface Order {
  id: string
  order_date: string
  customer_id: string
  status: 'pending' | 'confirmed' | 'delivered' | 'cancelled'
  notes?: string
  created_by?: string
  checked_by?: string
  checked_at?: string
  delivery_confirmed: boolean
  delivery_confirmed_at?: string
  created_at: string
  customers?: Customer
}

export interface OrderItem {
  id: string
  order_id: string
  product_id?: string
  product_name: string
  quantity: number
  unit: string
  unit_price?: number
  notes?: string
}

export interface OrderCheck {
  id: string
  check_date: string
  customer_id: string
  has_order: boolean
  order_id?: string
  notes?: string
  updated_by?: string
  customers?: Customer
}

export interface Purchase {
  id: string
  purchase_date: string
  product_id?: string
  product_name: string
  quantity: number
  unit: string
  unit_price?: number
  total_amount?: number
  vendor?: string
  payment_method: 'cash' | 'transfer'
  purchased_by?: string
  notes?: string
}

export interface DailyCash {
  id: string
  cash_date: string
  starting_balance: number
  spent_amount: number
  remaining_amount: number
  recorded_by: string
  notes?: string
}

export interface DeliveryRoute {
  id: string
  delivery_date: string
  driver_name: string
  order_id?: string
  customer_id?: string
  sequence_no?: number
  status: 'pending' | 'delivered' | 'failed'
  delivered_at?: string
  notes?: string
  customers?: Customer
  orders?: Order
}
