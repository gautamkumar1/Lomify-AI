'use client'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export default function ApiKeyCard({ label, maskedValue, fullValue }) {
  const { t } = useTranslation()
  const [revealed, setRevealed] = useState(false)

  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-100 last:border-0 gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-800">{label}</p>
        <p className="text-xs text-gray-400 font-mono mt-0.5 truncate">
          {revealed ? fullValue : maskedValue}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setRevealed((r) => !r)}
        className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors flex-shrink-0"
      >
        {revealed ? t('hide') : t('reveal')}
      </button>
    </div>
  )
}
