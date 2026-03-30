'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Upload, FileText, Music, Image, File,
  Lock, Users, CloudUpload, Trash2,
} from 'lucide-react'

/* ── helpers ─────────────────────────────────────────── */
function formatBytes(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024)            return bytes + ' B'
  if (bytes < 1024 * 1024)     return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function FileIcon({ mime }) {
  if (!mime) return <File className="w-4 h-4" strokeWidth={1.6} />
  if (mime.startsWith('image/'))  return <Image  className="w-4 h-4" strokeWidth={1.6} />
  if (mime.startsWith('audio/'))  return <Music  className="w-4 h-4" strokeWidth={1.6} />
  if (mime.includes('pdf') || mime.includes('word') || mime.includes('text'))
    return <FileText className="w-4 h-4" strokeWidth={1.6} />
  return <File className="w-4 h-4" strokeWidth={1.6} />
}

function extColor(mime = '') {
  if (mime.startsWith('image/')) return 'bg-violet-500/10 text-violet-400 border-violet-500/20'
  if (mime.startsWith('audio/')) return 'bg-sky-500/10 text-sky-400 border-sky-500/20'
  if (mime.includes('pdf'))      return 'bg-red-500/10 text-red-400 border-red-500/20'
  return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
}

/* ── UploadModal ─────────────────────────────────────── */
/**
 * @param {object} props
 * @param {boolean}   props.open
 * @param {() => void} props.onClose
 * @param {(files: FileList|File[], scope: string) => Promise<void>} props.onUpload
 * @param {'document'|'audio'} props.type
 * @param {string}  props.title
 * @param {string}  props.subtitle
 * @param {string}  props.accept  - file input accept string
 * @param {boolean} props.uploading - external loading state
 */
export default function UploadModal({
  open,
  onClose,
  onUpload,
  type = 'document',
  title,
  subtitle,
  accept,
  uploading = false,
}) {
  const { t } = useTranslation()
  const [files,     setFiles]     = useState([])
  const [scope,     setScope]     = useState('private')
  const [dragging,  setDragging]  = useState(false)
  const inputRef = useRef(null)

  /* reset on open */
  useEffect(() => {
    if (open) { setFiles([]); setScope('private') }
  }, [open])

  /* close on Escape */
  useEffect(() => {
    if (!open) return
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])

  const addFiles = useCallback((incoming) => {
    const arr = Array.from(incoming)
    setFiles(prev => {
      const existing = new Set(prev.map(f => f.name + f.size))
      return [...prev, ...arr.filter(f => !existing.has(f.name + f.size))]
    })
  }, [])

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx))

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
  }

  const handleSubmit = async () => {
    if (!files.length || uploading) return
    await onUpload(files, scope)
    onClose()
  }

  const scopeOptions = [
    { value: 'private', label: t('privateShort'), sub: t('uploadScopeOnlyYou'), Icon: Lock },
    { value: 'tenant', label: t('sharedWithCompanyShort'), sub: t('uploadScopeOrgWide'), Icon: Users },
  ]

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111115] border border-zinc-200/80 dark:border-white/8 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Top accent */}
            <div className="h-px w-full bg-gradient-to-r from-orange-400/80 via-orange-300/50 to-transparent" />

            {/* Header */}
            <div className="flex items-start justify-between px-5 pt-5 pb-4">
              <div>
                <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-zinc-400 dark:text-zinc-500 mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-all"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            <div className="px-5 pb-5 space-y-4 overflow-y-auto max-h-[70vh]">

              {/* ── Dropzone ── */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`
                  relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200
                  flex flex-col items-center justify-center gap-2 py-8
                  ${dragging
                    ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/20 scale-[1.01]'
                    : 'border-zinc-200 dark:border-zinc-700/70 bg-zinc-50/50 dark:bg-white/[0.02] hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-100/50 dark:hover:bg-white/[0.04]'
                  }
                `}
              >
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept={accept}
                  className="hidden"
                  onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
                />
                <motion.div
                  animate={dragging ? { scale: 1.12, rotate: -4 } : { scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    dragging ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-500' : 'bg-zinc-100 dark:bg-white/8 text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  <CloudUpload className="w-5 h-5" strokeWidth={1.6} />
                </motion.div>
                <div className="text-center">
                  <p className="text-[13px] font-semibold text-zinc-700 dark:text-zinc-300">
                    {dragging ? 'Drop to add' : 'Click or drag files here'}
                  </p>
                  <p className="text-[11.5px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                    {accept?.split(',').join(' · ')}
                  </p>
                </div>
              </div>

              {/* ── File list ── */}
              <AnimatePresence initial={false}>
                {files.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-1.5">
                      {files.map((file, i) => (
                        <motion.div
                          key={file.name + i}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -8 }}
                          transition={{ duration: 0.16 }}
                          className={`
                            flex items-center gap-3 px-3 py-2.5 rounded-xl
                            border bg-white dark:bg-white/[0.03]
                            border-zinc-200/80 dark:border-white/[0.06]
                          `}
                        >
                          <div className={`
                            w-7 h-7 rounded-lg border flex items-center justify-center shrink-0
                            ${extColor(file.type)}
                          `}>
                            <FileIcon mime={file.type} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[12.5px] font-medium text-zinc-800 dark:text-zinc-200 truncate">
                              {file.name}
                            </p>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            className="w-6 h-6 rounded-md flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Visibility ── */}
              <div>
                <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                  {t('visibility')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {scopeOptions.map(({ value, label, sub, Icon }) => {
                    const active = scope === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setScope(value)}
                        className={`
                          relative flex items-start gap-3 p-3 rounded-xl border text-left
                          transition-all duration-150
                          ${active
                            ? 'border-orange-400/60 bg-orange-50 dark:bg-orange-950/20 shadow-sm'
                            : 'border-zinc-200 dark:border-zinc-700/70 bg-white dark:bg-white/[0.02] hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
                          }
                        `}
                      >
                        <div className={`
                          w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5
                          ${active ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-500' : 'bg-zinc-100 dark:bg-white/8 text-zinc-400'}
                        `}>
                          <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                        </div>
                        <div>
                          <p className={`text-[12.5px] font-semibold ${active ? 'text-orange-700 dark:text-orange-300' : 'text-zinc-800 dark:text-zinc-200'}`}>
                            {label}
                          </p>
                          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">{sub}</p>
                        </div>
                        {active && (
                          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-orange-400" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

            </div>

            {/* ── Footer ── */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-zinc-100 dark:border-white/[0.06]">
              <p className="text-[12px] text-zinc-400 dark:text-zinc-500">
                {files.length > 0
                  ? `${files.length} file${files.length > 1 ? 's' : ''} selected`
                  : 'No files selected'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-[13px] font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.10] transition-all"
                >
                  Cancel
                </button>
                <motion.button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!files.length || uploading}
                  whileHover={files.length && !uploading ? { scale: 1.02 } : {}}
                  whileTap={files.length && !uploading ? { scale: 0.97 } : {}}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold transition-all
                    ${files.length && !uploading
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-100 shadow-sm'
                      : 'bg-zinc-200 dark:bg-white/10 text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                    }
                  `}
                >
                  {uploading ? (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
                  )}
                  {uploading ? 'Uploading…' : 'Upload'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
