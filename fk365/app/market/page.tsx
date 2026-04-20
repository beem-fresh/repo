'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Purchase } from '@/lib/types'
import Link from 'next/link'

const STAFF_OPTIONS = ['คุณจู', 'ตู', 'มิน', 'อองโซ', 'บาส', 'ฟ้า']
const UNITS = ['kg', 'g', 'box', 'pack', 'piece', 'bag', 'bottle']
const VENDORS = ['ตลาดไท', 'อ.ต.ก.', 'ตลาดทั่วไป', 'อื่นๆ']

export default function MarketPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [staff, setStaff] = useState(STAFF_OPTIONS[0])
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    product_name: '',
    quantity: '',
    unit: 'kg',
    unit_price: '',
    vendor: VENDORS[0],
    payment_method: 'cash' as 'cash' | 'transfer',
    notes: '',
  })

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadPurchases()
  }, [])

  async function loadPurchases() {
    setLoading(true)
    const { data } = await supabase
      .from('purchases')
      .select('*')
      .eq('purchase_date', today)
      .order('created_at', { ascending: false })
    setPurchases(data || [])
    setLoading(false)
  }

  async function savePurchase() {
    if (!form.product_name || !form.quantity) return
    setSaving(true)
    const qty = parseFloat(form.quantity)
    const price = form.unit_price ? parseFloat(form.unit_price) : undefined
    await supabase.from('purchases').insert({
      purchase_date: today,
      product_name: form.product_name,
      quantity: qty,
      unit: form.unit,
      unit_price: price,
      total_amount: price ? qty * price : undefined,
      vendor: form.vendor,
      payment_method: form.payment_method,
      purchased_by: staff,
      notes: form.notes,
    })
    setForm({ product_name: '', quantity: '', unit: 'kg', unit_price: '', vendor: VENDORS[0], payment_method: 'cash', notes: '' })
    setShowForm(false)
    await loadPurchases()
    setSaving(false)
  }

  async function deletePurchase(id: string) {
    await supabase.from('purchases').delete().eq('id', id)
    await loadPurchases()
  }

  const totalCash = purchases.filter(p => p.payment_method === 'cash').reduce((s, p) => s + (p.total_amount || 0), 0)
  const totalTransfer = purchases.filter(p => p.payment_method === 'transfer').reduce((s, p) => s + (p.total_amount || 0), 0)

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">กำลังโหลด...</div>

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-24">
      <div className="flex items-center gap-2 mb-4">
        <Link href="/" className="text-gray-400 hover:text-gray-600">←</Link>
        <h1 className="text-xl font-bold text-orange-700">ทีมตลาด — รายการซื้อ</h1>
      </div>

      <div className="flex gap-2 mb-4">
        <select
          value={staff}
          onChange={(e) => setStaff(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          {STAFF_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button
          onClick={() => setShowForm(true)}
          className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg px-4 py-2 text-sm font-medium"
        >
          + บันทึกซื้อสินค้า
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-center">
          <div className="text-xs text-yellow-700">จ่ายเงินสด</div>
          <div className="text-xl font-bold text-yellow-800">฿{totalCash.toLocaleString()}</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
          <div className="text-xs text-blue-700">โอนเงิน</div>
          <div className="text-xl font-bold text-blue-800">฿{totalTransfer.toLocaleString()}</div>
        </div>
      </div>

      {/* Purchase List */}
      <div className="space-y-2">
        {purchases.length === 0 && (
          <div className="text-center text-gray-400 py-10">ยังไม่มีรายการซื้อวันนี้</div>
        )}
        {purchases.map((p) => (
          <div key={p.id} className="bg-white border rounded-xl px-4 py-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="font-medium text-sm">{p.product_name}</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {p.quantity} {p.unit}
                  {p.unit_price ? ` × ฿${p.unit_price}` : ''}
                  {p.total_amount ? ` = ฿${p.total_amount.toLocaleString()}` : ''}
                </div>
                <div className="flex gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.payment_method === 'cash' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                    {p.payment_method === 'cash' ? 'เงินสด' : 'โอน'}
                  </span>
                  <span className="text-xs text-gray-400">{p.vendor}</span>
                  <span className="text-xs text-gray-400">โดย {p.purchased_by}</span>
                </div>
                {p.notes && <div className="text-xs text-gray-400 mt-1">{p.notes}</div>}
              </div>
              <button onClick={() => deletePurchase(p.id)} className="text-red-300 hover:text-red-500 ml-2 text-xl leading-none">×</button>
            </div>
          </div>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white w-full max-w-lg mx-auto rounded-t-2xl p-4 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-lg">บันทึกซื้อสินค้า</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 text-2xl">×</button>
            </div>

            <input
              type="text"
              placeholder="ชื่อสินค้า *"
              value={form.product_name}
              onChange={(e) => setForm((p) => ({ ...p, product_name: e.target.value }))}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="จำนวน *"
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm bg-white"
              >
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <input
              type="number"
              placeholder="ราคาต่อหน่วย (ถ้ามี)"
              value={form.unit_price}
              onChange={(e) => setForm((p) => ({ ...p, unit_price: e.target.value }))}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={form.vendor}
              onChange={(e) => setForm((p) => ({ ...p, vendor: e.target.value }))}
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
            >
              {VENDORS.map((v) => <option key={v}>{v}</option>)}
            </select>
            <div className="flex gap-2">
              <button
                onClick={() => setForm((p) => ({ ...p, payment_method: 'cash' }))}
                className={`flex-1 rounded-lg py-2 text-sm font-medium border ${form.payment_method === 'cash' ? 'bg-yellow-400 border-yellow-500 text-white' : 'bg-white border-gray-200 text-gray-600'}`}
              >
                เงินสด
              </button>
              <button
                onClick={() => setForm((p) => ({ ...p, payment_method: 'transfer' }))}
                className={`flex-1 rounded-lg py-2 text-sm font-medium border ${form.payment_method === 'transfer' ? 'bg-blue-500 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`}
              >
                โอนเงิน
              </button>
            </div>
            <input
              type="text"
              placeholder="หมายเหตุ"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={savePurchase}
              disabled={saving || !form.product_name || !form.quantity}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
