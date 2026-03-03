// components/ui/Badge.jsx

const styles = {
  active:     { bg: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' },
  trial:      { bg: 'bg-yellow-50 text-yellow-700 border-yellow-200', dot: 'bg-yellow-500' },
  suspended:  { bg: 'bg-red-50 text-red-600 border-red-200', dot: 'bg-red-500' },
  embedded:   { bg: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' },
  processing: { bg: 'bg-yellow-50 text-yellow-700 border-yellow-200', dot: 'bg-yellow-500' },
  error:      { bg: 'bg-red-50 text-red-600 border-red-200', dot: 'bg-red-500' },
}

export default function Badge({ status, label }) {
  const s = styles[status] || { bg: 'bg-gray-100 text-gray-600 border-gray-200', dot: 'bg-gray-400' }
  const text = label || status.charAt(0).toUpperCase() + status.slice(1)
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${s.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
      {text}
    </span>
  )
}
