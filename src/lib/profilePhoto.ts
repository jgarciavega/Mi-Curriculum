import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { supabaseAdmin } from '@/lib/supabase'

export const profilePhotoBucket = 'profile-photo'
export const profilePhotoPath = 'profile'
export const maxProfilePhotoSize = 3 * 1024 * 1024

export async function readProfilePhoto(): Promise<Buffer | null> {
  const { data, error } = await supabaseAdmin().storage
    .from(profilePhotoBucket)
    .download(profilePhotoPath, {}, { cache: 'no-store' })

  if (data) return Buffer.from(await data.arrayBuffer())
  const photoNotFound = error?.status === 404 ||
    (error?.status === 400 && error.statusCode === '404' && error.message === 'Object not found')
  if (error && !photoNotFound) {
    console.error('No se pudo consultar la foto de perfil:', error)
  }

  try {
    return await readFile(join(process.cwd(), 'public', 'jorge-azul.png'))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}
