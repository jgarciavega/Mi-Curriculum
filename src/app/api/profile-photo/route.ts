import { auth } from '@/lib/auth'
import { maxProfilePhotoSize, profilePhotoBucket, profilePhotoPath, readProfilePhoto } from '@/lib/profilePhoto'
import { supabaseAdmin } from '@/lib/supabase'
import sharp from 'sharp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function imageType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) return 'image/png'
  return null
}

export async function GET() {
  try {
    const photo = await readProfilePhoto()
    if (!photo) return new Response('No hay foto de perfil.', { status: 404 })
    const type = imageType(photo)
    if (!type) {
      console.error('La foto de perfil guardada no es JPEG ni PNG.')
      return new Response('No se pudo mostrar la foto de perfil.', { status: 500 })
    }
    return new Response(new Uint8Array(photo), {
      headers: { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch (error) {
    console.error('No se pudo mostrar la foto de perfil:', error)
    return new Response('No se pudo mostrar la foto de perfil.', { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.email) return Response.json({ error: 'Debes iniciar sesión.' }, { status: 401 })
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: 'Origen de solicitud no permitido.' }, { status: 403 })
  }

  const length = Number(request.headers.get('content-length'))
  if (length > maxProfilePhotoSize + 64 * 1024) {
    return Response.json({ error: 'La imagen debe pesar como máximo 3 MB.' }, { status: 413 })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: 'No se pudo leer la imagen enviada.' }, { status: 400 })
  }
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: 'Selecciona una imagen.' }, { status: 400 })
  }
  if (file.size > maxProfilePhotoSize) {
    return Response.json({ error: 'La imagen debe pesar como máximo 3 MB.' }, { status: 413 })
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = imageType(bytes)
  if (!type || file.type !== type) {
    return Response.json({ error: 'Selecciona una imagen JPEG o PNG válida.' }, { status: 400 })
  }

  let photo: Buffer
  try {
    photo = await sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' })
      .rotate()
      .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer()
  } catch (error) {
    console.error('La imagen de perfil no se pudo procesar:', error)
    return Response.json({ error: 'No se pudo leer la imagen. Selecciona un JPEG o PNG válido.' }, { status: 400 })
  }

  const { error } = await supabaseAdmin().storage.from(profilePhotoBucket).upload(profilePhotoPath, photo, {
    contentType: 'image/png',
    upsert: true,
    cacheControl: '0',
  })
  if (error) {
    console.error('No se pudo guardar la foto de perfil:', error)
    return Response.json({ error: 'No se pudo guardar la foto. Revisa la configuración de Storage.' }, { status: 500 })
  }
  return Response.json({ ok: true })
}
