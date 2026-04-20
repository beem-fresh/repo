'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Customer, Order, OrderCheck } from '@/lib/types'
import Link from 'next/link'

export default function CheckPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orders, setOrders] = useState<Record<string, Order>>({})
  const [checks, setChecks] = useState<Record<string, OrderCheck>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'has' | 'none'>('all')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [orderItems, setOrderItems] = useState<Array<{ id: string; product_name: string; quantity: number; unit: string; notes?: string }>>([])

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [custRes, ordRes, checkRes] = await Promise.all([
      supabase.from('customers').select('*').eq('is_active', true).order('code'),
      supabase.from('orders').select('*').eq('order_date', today),
      supabase.from('order_checks').select('*').eq('check_date', today),
    ])
    if (custRes.data) setCustomers(custRes.data)
    if (ordRes.data) {
      const map: Record<string, Order> = {}
      ordRes.data.forEach((o) => { map[o.customer_id] = o })
      setOrders(map)
    }
    if (checkRes.data) {
      const map: Record<string, OrderCheck> = {}
      checkRes.data.forEach((c) => { map[c.customer_id] = c })
      setChecks(map)
    }
    setLoading(false)
  }

  async function openOrderDetail(order: Order) {
    setSelectedOrder(order)
    const { data } = await supabase.from('order_items').select('*').eq('order_id', order.id)
    setOrderItems(data || [])
  }

  async function confirmCheck(customerId: string, orderId: string) {
    await supabase.from('orders').update({
      checked_by: 'คุณอรุน',
      checked_at: new Date().toISOString(),
      status: 'confirmed',
    }).eq('id', orderId)
    await loadData()
    setSelectedOrder(null)
  }

  const filtered = customers.filter((c) => {
    const matchSearch = c.code.toLowerCase().includes(search.toLowerCase()) || c.name_th.includes(search)
    const order = orders[c.id]
    const hasOrder = order && order.status !== 'cancelled'
    if (filter === 'has') return matchSearch && hasOrder
    if (filter === 'none') return matchSearch && !hasOrder
    return matchSearch
  })

  const hasOrderCount = customers.filter(c => orders[c.id] && orders[c.id].status !== 'cancelled').length
  const checkedCount = customers.filter(c => orders[c.id]?.checked_at).length

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">กำลังโหลด...</div>

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-20">
      <div className="flex items-center gap-2 mb-4">
        <Link href="/" className="text-gray-400 hover:text-gray-600">←</Link>
        <h1 className="text-xl font-bold text-purple-700">ตรวจสอบออเดอร์ — คุณอรุน</h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 text-center">
          <div className="text-xs text-purple-600">ทั้งหมด</div>
          <div className="text-xl font-bold text-purple-800">{customers.length}</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-2 text-center">
          <div className="text-xs text-green-600">มีออเดอร์</div>
          <div className="text-xl font-bold text-green-700">{hasOrderCount}</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-2 text-center">
          <div className="text-xs text-blue-600">ตรวจแล้ว</div>
          <div className="text-xl font-bold text-blue-700">{checkedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          placeholder="ค้นหาร้าน..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border rounded-lg px-3 py-2 text-sm"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | 'has' | 'none')}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="all">ทั้งหมด</option>
          <option value="has">มีออเดอร์</option>
          <option value="none">ไม่มีออเดอร์</option>
        </select>
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.map((c) => {
          const order = orders[c.id]
          const hasOrder = order && order.status !== 'cancelled'
          const isChecked = !!order?.checked_at
          return (
            <div
              key={c.id}
              className={`rounded-xl border px-4 py-3 flex items-center justify-between ${hasOrder ? isChecked ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}
            >
              <div>
                <div className="font-medium text-sm">{c.code}</div>
                <div className="text-xs text-gray-500">{c.name_th}</div>
                {order?.notes && <div className="text-xs text-gray-400 mt-0.5">📝 {order.notes}</div>}
              </div>
              <div className="flex items-center gap-2">
                {hasOrder ? (
                  <>
                    <span className="text-lg">{isChecked ? '✅' : '✓'}</span>
                    <button
                      onClick={() => openOrderDetail(order)}
                      className="text-xs bg-purple-100 text-purple-700 hover:bg-purple-200 px-2 py-1 rounded-lg"
                    >
                      ดู
                    </button>
                  </>
                ) : (
                  <span className="text-lg">❌</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white w-full max-w-lg mx-auto rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-bold text-lg">
                  {customers.find(c => c.id === selectedOrder.customer_id)?.code}
                </div>
                <div className="text-sm text-gray-500">
                  สถานะ: <span className={`font-medium ${selectedOrder.status === 'confirmed' ? 'text-green-600' : 'text-yellow-600'}`}>{selectedOrder.status}</span>
                </div>
                {selectedOrder.created_by && <div className="text-xs text-gray-400">รับออเดอร์โดย {selectedOrder.created_by}</div>}
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 text-2xl">×</button>
            </div>

            {selectedOrder.notes && (
              <div className="bg-yellow-50 rounded-lg px-3 py-2 mb-3 text-sm text-yellow-800">📝 {selectedOrder.notes}</div>
            )}

            <div className="space-y-2 mb-4">
              {orderItems.length === 0 && <div className="text-gray-400 text-sm text-center py-4">ไม่มีรายการสินค้า</div>}
              {orderItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg px-3 py-2 text-sm">
                  <span className="font-medium">{item.product_name}</span>
                  <span className="text-gray-500 ml-2">{item.quantity} {item.unit}</span>
                  {item.notes && <span className="text-gray-400 ml-1">({item.notes})</span>}
                </div>
              ))}
            </div>

            {!selectedOrder.checked_at && (
              <button
                onClick={() => confirmCheck(selectedOrder.customer_id, selectedOrder.id)}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-3 font-semibold"
              >
                ✅ ยืนยันตรวจแล้ว
              </button>
            )}
            {selectedOrder.checked_at && (
              <div className="text-center text-sm text-blue-600">
                ✅ ตรวจแล้วโดย {selectedOrder.checked_by}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
