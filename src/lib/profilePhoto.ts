import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function readProfilePhoto(): Promise<Buffer | null> {
  try {
    return await readFile(join(process.cwd(), 'public', 'jorge-azul.png'))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}
