'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Customer, Order, OrderItem } from '@/lib/types'
import Link from 'next/link'

const STAFF_OPTIONS = ['เฟิร์ส', 'อุย']

export default function SalePage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orders, setOrders] = useState<Record<string, Order>>({})
  const [loading, setLoading] = useState(true)
  const [staff, setStaff] = useState(STAFF_OPTIONS[0])
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [newItem, setNewItem] = useState({ product_name: '', quantity: '', unit: 'kg', notes: '' })
  const [saving, setSaving] = useState(false)
  const [orderNotes, setOrderNotes] = useState('')

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [custRes, ordRes] = await Promise.all([
      supabase.from('customers').select('*').eq('is_active', true).order('code'),
      supabase.from('orders').select('*').eq('order_date', today),
    ])
    if (custRes.data) setCustomers(custRes.data)
    if (ordRes.data) {
      const map: Record<string, Order> = {}
      ordRes.data.forEach((o) => { map[o.customer_id] = o })
      setOrders(map)
    }
    setLoading(false)
  }

  async function openOrder(customer: Customer) {
    setSelectedCustomer(customer)
    setNewItem({ product_name: '', quantity: '', unit: 'kg', notes: '' })
    const existing = orders[customer.id]
    if (existing) {
      setOrderNotes(existing.notes || '')
      const { data } = await supabase.from('order_items').select('*').eq('order_id', existing.id)
      setOrderItems(data || [])
    } else {
      setOrderNotes('')
      setOrderItems([])
    }
  }

  async function saveOrder() {
    if (!selectedCustomer) return
    setSaving(true)
    try {
      let orderId = orders[selectedCustomer.id]?.id

      if (!orderId) {
        const { data, error } = await supabase.from('orders').insert({
          order_date: today,
          customer_id: selectedCustomer.id,
          status: 'confirmed',
          notes: orderNotes,
          created_by: staff,
        }).select().single()
        if (error) throw error
        orderId = data.id
        await supabase.from('order_checks').upsert({
          check_date: today,
          customer_id: selectedCustomer.id,
          has_order: true,
          order_id: orderId,
        }, { onConflict: 'check_date,customer_id' })
      } else {
        await supabase.from('orders').update({ notes: orderNotes }).eq('id', orderId)
      }

      if (orderItems.length > 0) {
        await supabase.from('order_items').delete().eq('order_id', orderId)
        await supabase.from('order_items').insert(
          orderItems.map((item) => ({ ...item, order_id: orderId, id: undefined }))
        )
      }

      await loadData()
      setSelectedCustomer(null)
    } finally {
      setSaving(false)
    }
  }

  async function cancelOrder(customer: Customer) {
    const existing = orders[customer.id]
    if (!existing) return
    await supabase.from('orders').update({ status: 'cancelled' }).eq('id', existing.id)
    await supabase.from('order_checks').upsert({
      check_date: today,
      customer_id: customer.id,
      has_order: false,
    }, { onConflict: 'check_date,customer_id' })
    await loadData()
  }

  function addItem() {
    if (!newItem.product_name || !newItem.quantity) return
    setOrderItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        order_id: '',
        product_name: newItem.product_name,
        quantity: parseFloat(newItem.quantity),
        unit: newItem.unit,
        notes: newItem.notes,
      },
    ])
    setNewItem({ product_name: '', quantity: '', unit: 'kg', notes: '' })
  }

  function removeItem(id: string) {
    setOrderItems((prev) => prev.filter((i) => i.id !== id))
  }

  const filtered = customers.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name_th.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">กำลังโหลด...</div>

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-20">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Link href="/" className="text-gray-400 hover:text-gray-600">←</Link>
        <h1 className="text-xl font-bold text-blue-700">Sale Admin — รับออเดอร์</h1>
      </div>

      <div className="flex gap-2 mb-4">
        <select
          value={staff}
          onChange={(e) => setStaff(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          {STAFF_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input
          type="text"
          placeholder="ค้นหาร้าน..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div className="text-sm text-gray-500 mb-3">
        มีออเดอร์แล้ว: <strong className="text-blue-600">{Object.values(orders).filter(o => o.status !== 'cancelled').length}</strong> / {customers.length} ร้าน
      </div>

      {/* Customer List */}
      <div className="space-y-2">
        {filtered.map((c) => {
          const order = orders[c.id]
          const hasOrder = order && order.status !== 'cancelled'
          return (
            <div
              key={c.id}
              className={`rounded-xl border px-4 py-3 flex items-center justify-between ${hasOrder ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}
            >
              <div>
                <div className="font-medium text-sm">{c.code}</div>
                <div className="text-xs text-gray-500">{c.name_th}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openOrder(c)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${hasOrder ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
                >
                  {hasOrder ? '✓ แก้ไข' : 'เพิ่ม'}
                </button>
                {hasOrder && (
                  <button
                    onClick={() => cancelOrder(c)}
                    className="px-3 py-1.5 rounded-lg text-sm bg-red-100 text-red-600 hover:bg-red-200"
                  >
                    ❌
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Order Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white w-full max-w-lg mx-auto rounded-t-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-4 pt-4 pb-2 border-b sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-lg">{selectedCustomer.code}</div>
                  <div className="text-sm text-gray-500">{selectedCustomer.name_th}</div>
                </div>
                <button onClick={() => setSelectedCustomer(null)} className="text-gray-400 text-2xl">×</button>
              </div>
            </div>

            <div className="px-4 py-3 space-y-3">
              <textarea
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="หมายเหตุออเดอร์..."
                rows={2}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />

              {/* Items */}
              {orderItems.length > 0 && (
                <div className="space-y-2">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                      <div className="flex-1 text-sm">
                        <span className="font-medium">{item.product_name}</span>
                        <span className="text-gray-500 ml-2">{item.quantity} {item.unit}</span>
                        {item.notes && <span className="text-gray-400 ml-1">({item.notes})</span>}
                      </div>
                      <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600 text-lg">×</button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Item */}
              <div className="border rounded-xl p-3 space-y-2">
                <div className="text-sm font-medium text-gray-600">เพิ่มสินค้า</div>
                <input
                  type="text"
                  placeholder="ชื่อสินค้า"
                  value={newItem.product_name}
                  onChange={(e) => setNewItem((p) => ({ ...p, product_name: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="จำนวน"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem((p) => ({ ...p, quantity: e.target.value }))}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm"
                  />
                  <select
                    value={newItem.unit}
                    onChange={(e) => setNewItem((p) => ({ ...p, unit: e.target.value }))}
                    className="border rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {['kg', 'g', 'box', 'pack', 'piece', 'bag', 'bottle'].map((u) => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="หมายเหตุ (ถ้ามี)"
                  value={newItem.notes}
                  onChange={(e) => setNewItem((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
                <button
                  onClick={addItem}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium"
                >
                  + เพิ่มสินค้า
                </button>
              </div>

              <button
                onClick={saveOrder}
                disabled={saving}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold text-base disabled:opacity-50"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกออเดอร์'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
