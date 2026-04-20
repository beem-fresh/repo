'use client'

import Link from 'next/link'

const roles = [
  {
    href: '/sale',
    label: 'Sale Admin',
    sublabel: 'เฟิร์ส / อุย — รับออเดอร์',
    color: 'bg-blue-500 hover:bg-blue-600',
    icon: '📋',
  },
  {
    href: '/market',
    label: 'ทีมตลาด',
    sublabel: 'คุณจู, ตู, มิน, อองโซ, บาส, ฟ้า',
    color: 'bg-orange-500 hover:bg-orange-600',
    icon: '🛒',
  },
  {
    href: '/cash',
    label: 'บันทึกเงินสด',
    sublabel: 'ตู — งบประมาณรายวัน',
    color: 'bg-yellow-500 hover:bg-yellow-600',
    icon: '💵',
  },
  {
    href: '/check',
    label: 'ตรวจสอบออเดอร์',
    sublabel: 'คุณอรุน — cross-check',
    color: 'bg-purple-500 hover:bg-purple-600',
    icon: '✅',
  },
  {
    href: '/delivery',
    label: 'สายส่ง',
    sublabel: 'ทีมขับรถ — ยืนยันการส่ง',
    color: 'bg-green-600 hover:bg-green-700',
    icon: '🚚',
  },
]

export default function HomePage() {
  const today = new Date().toLocaleDateString('th-TH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-green-700">FK365</h1>
          <p className="text-sm text-gray-500 mt-1">{today}</p>
          <p className="text-gray-600 mt-2 text-base">เลือกบทบาทของคุณ</p>
        </div>

        <div className="flex flex-col gap-3">
          {roles.map((role) => (
            <Link
              key={role.href}
              href={role.href}
              className={`${role.color} text-white rounded-2xl px-5 py-4 flex items-center gap-4 transition-colors shadow-sm active:scale-95`}
            >
              <span className="text-3xl">{role.icon}</span>
              <div>
                <div className="font-semibold text-lg leading-tight">{role.label}</div>
                <div className="text-sm opacity-90">{role.sublabel}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
