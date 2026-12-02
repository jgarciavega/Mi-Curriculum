'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

const maxSize = 3 * 1024 * 1024

export default function PhotoClient() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function save() {
    if (!file) return
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const body = new FormData()
      body.append('photo', file)
      const response = await fetch('/api/profile-photo', { method: 'POST', body })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'No se pudo guardar la foto.')
        return
      }
      setFile(null)
      setPreview(null)
      if (inputRef.current) inputRef.current.value = ''
      setVersion(Date.now())
      setMessage('Foto guardada. Aparecerá en el portafolio y en el CV.')
    } catch (error) {
      console.error('No se pudo guardar la foto:', error)
      setError('Error de conexión. Inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Foto de perfil</h1>
      <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
        Cambia la imagen que aparece en tu portafolio y en tu CV.
      </p>
      <div className="mt-6 max-w-xl rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="w-40 h-40 rounded-full overflow-hidden flex items-center justify-center" style={{ background: '#10233f', border: '3px solid #d4a64a' }}>
          <Image src={preview || `/api/profile-photo?v=${version}`} alt="Vista previa de la foto de perfil" width={160} height={160} className="w-[86%] h-[86%] object-contain" unoptimized />
        </div>
        <label className="mt-6 inline-flex cursor-pointer items-center rounded-xl px-5 py-2.5 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2"
          style={{ border: '1px solid var(--accent)', color: 'var(--text)' }}>
          Elegir foto
          <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="sr-only" disabled={loading}
            onChange={event => {
              const selected = event.target.files?.[0] ?? null
              setError('')
              setMessage('')
              setPreview(null)
              if (selected && (!['image/jpeg', 'image/png'].includes(selected.type) || selected.size > maxSize)) {
                setFile(null)
                setError('Selecciona una imagen JPEG o PNG de máximo 3 MB.')
                event.target.value = ''
                return
              }
              setFile(selected)
            }} />
        </label>
        <p className="mt-2 break-all text-sm" style={{ color: 'var(--muted)' }}>
          {file ? file.name : 'Ninguna foto seleccionada'}
        </p>
        <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
          Elige una foto JPEG o PNG de máximo 3 MB y después pulsa Guardar foto.
        </p>
        <button type="button" onClick={save} disabled={!file || loading}
          className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: '#fff' }}>
          {loading ? 'Guardando...' : 'Guardar foto'}
        </button>
        {message && <p role="status" className="mt-4 text-sm" style={{ color: '#4ade80' }}>{message}</p>}
        {error && <p role="alert" className="mt-4 text-sm" style={{ color: '#f87171' }}>{error}</p>}
      </div>
    </div>
  )
}
