'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'

/**
 * Legacy URL: branch documents now live on /admin/branches/[id]
 */
export default function BranchDocumentsRedirectPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id

  useEffect(() => {
    if (id) router.replace(`/admin/branches/${id}`)
  }, [id, router])

  return (
    <div className="flex items-center justify-center min-h-[40vh] text-[13px] text-zinc-400">
      Redirecting…
    </div>
  )
}
