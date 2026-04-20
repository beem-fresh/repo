'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { DailyCash, Purchase } from '@/lib/types'
import Link from 'next/link'

export default function CashPage() {
  const [cashRecord, setCashRecord] = useState<DailyCash | null>(null)
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [budget, setBudget] = useState('30000')
  const [saving, setSaving] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [cashRes, purchaseRes] = await Promise.all([
      supabase.from('daily_cash').select('*').eq('cash_date', today).single(),
      supabase.from('purchases').select('*').eq('purchase_date', today).eq('payment_method', 'cash'),
    ])
    if (cashRes.data) {
      setCashRecord(cashRes.data)
      setBudget(String(cashRes.data.starting_balance))
    }
    setPurchases(purchaseRes.data || [])
    setLoading(false)
  }

  async function saveBudget() {
    setSaving(true)
    const totalSpent = purchases.reduce((s, p) => s + (p.total_amount || 0), 0)
    const { data } = await supabase
      .from('daily_cash')
      .upsert({
        cash_date: today,
        starting_balance: parseFloat(budget),
        spent_amount: totalSpent,
        recorded_by: 'ตู',
      }, { onConflict: 'cash_date' })
      .select()
      .single()
    if (data) setCashRecord(data)
    setSaving(false)
  }

  async function syncFromPurchases() {
    setSaving(true)
    const totalSpent = purchases.reduce((s, p) => s + (p.total_amount || 0), 0)
    const { data } = await supabase
      .from('daily_cash')
      .upsert({
        cash_date: today,
        starting_balance: parseFloat(budget || '30000'),
        spent_amount: totalSpent,
        recorded_by: 'ตู',
      }, { onConflict: 'cash_date' })
      .select()
      .single()
    if (data) setCashRecord(data)
    await loadData()
    setSaving(false)
  }

  const totalSpent = purchases.reduce((s, p) => s + (p.total_amount || 0), 0)
  const startingBalance = parseFloat(budget || '30000')
  const remaining = startingBalance - totalSpent
  const usedPercent = Math.min(100, (totalSpent / startingBalance) * 100)

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">กำลังโหลด...</div>

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-20">
      <div className="flex items-center gap-2 mb-4">
        <Link href="/" className="text-gray-400 hover:text-gray-600">←</Link>
        <h1 className="text-xl font-bold text-yellow-700">บันทึกเงินสด — ตู</h1>
      </div>

      {/* Budget Card */}
      <div className="bg-white border rounded-2xl p-4 mb-4 shadow-sm">
        <div className="text-sm text-gray-500 mb-2">งบประมาณวันนี้</div>
        <div className="flex gap-2 items-center mb-3">
          <span className="text-gray-400 text-lg">฿</span>
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="text-2xl font-bold text-gray-800 border-b-2 border-yellow-400 outline-none w-36"
          />
          <button
            onClick={saveBudget}
            disabled={saving}
            className="ml-auto bg-yellow-400 hover:bg-yellow-500 text-white rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            บันทึก
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 rounded-full h-3 mb-2">
          <div
            className={`h-3 rounded-full transition-all ${usedPercent > 80 ? 'bg-red-500' : usedPercent > 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
            style={{ width: `${usedPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="bg-red-50 rounded-xl p-3 text-center">
            <div className="text-xs text-red-600">ใช้ไปแล้ว</div>
            <div className="text-xl font-bold text-red-700">฿{totalSpent.toLocaleString()}</div>
          </div>
          <div className={`rounded-xl p-3 text-center ${remaining < 0 ? 'bg-red-100' : 'bg-green-50'}`}>
            <div className={`text-xs ${remaining < 0 ? 'text-red-600' : 'text-green-600'}`}>เหลือ</div>
            <div className={`text-xl font-bold ${remaining < 0 ? 'text-red-700' : 'text-green-700'}`}>
              ฿{remaining.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          onClick={syncFromPurchases}
          disabled={saving}
          className="mt-3 w-full text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg py-2"
        >
          🔄 ซิงค์จากรายการซื้อ
        </button>
      </div>

      {/* Cash Purchases */}
      <div className="text-sm font-medium text-gray-600 mb-2">รายการเงินสดวันนี้ ({purchases.length} รายการ)</div>
      <div className="space-y-2">
        {purchases.length === 0 && (
          <div className="text-center text-gray-400 py-8 text-sm">
            ยังไม่มีรายการเงินสด<br />
            <span className="text-xs">เพิ่มจากหน้าทีมตลาด</span>
          </div>
        )}
        {purchases.map((p) => (
          <div key={p.id} className="bg-white border rounded-xl px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{p.product_name}</div>
                <div className="text-xs text-gray-500">
                  {p.quantity} {p.unit}
                  {p.unit_price ? ` × ฿${p.unit_price}` : ''}
                  {p.vendor ? ` • ${p.vendor}` : ''}
                </div>
                <div className="text-xs text-gray-400">โดย {p.purchased_by}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-yellow-700">฿{(p.total_amount || 0).toLocaleString()}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
