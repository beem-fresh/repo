'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Customer, Order } from '@/lib/types'
import Link from 'next/link'

const DRIVERS = ['คนขับ 1', 'คนขับ 2', 'คนขับ 3']

export default function DeliveryPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orders, setOrders] = useState<Record<string, Order>>({})
  const [loading, setLoading] = useState(true)
  const [driver, setDriver] = useState(DRIVERS[0])
  const [saving, setSaving] = useState<string | null>(null)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [custRes, ordRes] = await Promise.all([
      supabase.from('customers').select('*').eq('is_active', true).order('delivery_zone').order('code'),
      supabase.from('orders').select('*').eq('order_date', today).neq('status', 'cancelled'),
    ])
    if (custRes.data) setCustomers(custRes.data)
    if (ordRes.data) {
      const map: Record<string, Order> = {}
      ordRes.data.forEach((o) => { map[o.customer_id] = o })
      setOrders(map)
    }
    setLoading(false)
  }

  async function confirmDelivery(customerId: string, orderId: string, delivered: boolean) {
    setSaving(orderId)
    await supabase.from('orders').update({
      delivery_confirmed: delivered,
      delivery_confirmed_at: delivered ? new Date().toISOString() : null,
      status: delivered ? 'delivered' : 'confirmed',
    }).eq('id', orderId)

    await supabase.from('delivery_routes').insert({
      delivery_date: today,
      driver_name: driver,
      order_id: orderId,
      customer_id: customerId,
      status: delivered ? 'delivered' : 'failed',
      delivered_at: delivered ? new Date().toISOString() : null,
    })

    await loadData()
    setSaving(null)
  }

  const orderedCustomers = customers.filter(c => orders[c.id])
  const deliveredCount = orderedCustomers.filter(c => orders[c.id]?.delivery_confirmed).length

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">กำลังโหลด...</div>

  const zones = [...new Set(orderedCustomers.map(c => c.delivery_zone || 'ทั่วไป'))]

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-20">
      <div className="flex items-center gap-2 mb-4">
        <Link href="/" className="text-gray-400 hover:text-gray-600">←</Link>
        <h1 className="text-xl font-bold text-green-700">สายส่ง — ยืนยันการส่ง</h1>
      </div>

      <div className="flex gap-2 mb-4">
        <select
          value={driver}
          onChange={(e) => setDriver(e.target.value)}
          className="flex-1 border rounded-lg px-3 py-2 text-sm bg-white"
        >
          {DRIVERS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-gray-100 rounded-xl p-2 text-center">
          <div className="text-xs text-gray-600">ออเดอร์วันนี้</div>
          <div className="text-xl font-bold text-gray-800">{orderedCustomers.length}</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-2 text-center">
          <div className="text-xs text-green-600">ส่งแล้ว</div>
          <div className="text-xl font-bold text-green-700">{deliveredCount}</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-2 text-center">
          <div className="text-xs text-yellow-600">รอส่ง</div>
          <div className="text-xl font-bold text-yellow-700">{orderedCustomers.length - deliveredCount}</div>
        </div>
      </div>

      {/* By Zone */}
      {zones.map((zone) => {
        const zoneCusts = orderedCustomers.filter(c => (c.delivery_zone || 'ทั่วไป') === zone)
        return (
          <div key={zone} className="mb-4">
            <div className="text-xs font-semibold text-gray-400 uppercase mb-2 px-1">📍 {zone}</div>
            <div className="space-y-2">
              {zoneCusts.map((c) => {
                const order = orders[c.id]
                const delivered = order?.delivery_confirmed
                const isSaving = saving === order.id
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border px-4 py-3 flex items-center justify-between transition-colors ${delivered ? 'bg-green-50 border-green-300' : 'bg-white border-gray-200'}`}
                  >
                    <div>
                      <div className="font-medium text-sm">{c.code}</div>
                      <div className="text-xs text-gray-500">{c.name_th}</div>
                      {order.notes && <div className="text-xs text-gray-400">📝 {order.notes}</div>}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => confirmDelivery(c.id, order.id, true)}
                        disabled={isSaving}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${delivered ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-700'}`}
                      >
                        {isSaving ? '...' : '✓'}
                      </button>
                      <button
                        onClick={() => confirmDelivery(c.id, order.id, false)}
                        disabled={isSaving}
                        className="px-3 py-1.5 rounded-lg text-sm bg-red-50 text-red-500 hover:bg-red-100"
                      >
                        ❌
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {orderedCustomers.length === 0 && (
        <div className="text-center text-gray-400 py-16">
          ยังไม่มีออเดอร์วันนี้
        </div>
      )}
    </div>
  )
}
