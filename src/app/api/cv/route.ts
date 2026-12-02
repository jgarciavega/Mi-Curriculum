import { createClient } from '@supabase/supabase-js'
import PDFDocument from 'pdfkit'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaultContact, defaultEducation, defaultProjects, defaultSkills, defaultTimeline } from '@/lib/defaultData'
import { profileSummary } from '@/lib/profile'
import { readProfilePhoto } from '@/lib/profilePhoto'
import type { Contact, Education, Project, Skill, TimelineItem } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function getCvData() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const [projects, skills, timeline, education, contact] = await Promise.all([
    supabase.from('projects').select('*').order('order'),
    supabase.from('skills').select('*'),
    supabase.from('timeline').select('*').order('order'),
    supabase.from('education').select('*'),
    supabase.from('contact').select('*').limit(1).maybeSingle(),
  ])
  const errors = [projects.error, skills.error, timeline.error, education.error, contact.error].filter(Boolean)
  if (errors.length) console.error('No se pudieron consultar todos los datos del CV:', errors)

  const projectData: Project[] = projects.data?.length ? projects.data : defaultProjects
  const skillData: Skill[] = skills.data?.length ? skills.data : defaultSkills
  const timelineData: TimelineItem[] = timeline.data?.length ? timeline.data : defaultTimeline
  const educationData: Education[] = education.data?.length ? education.data : defaultEducation
  const contactData: Contact = contact.data ?? defaultContact

  return {
    projects: projectData.filter(project => !defaultProjects.some(example =>
      example.title === project.title && example.description === project.description
    )),
    skills: skillData,
    timeline: timelineData,
    education: educationData.filter(item => !(
      item.title === defaultEducation[1].title && item.description === defaultEducation[1].description
    )),
    contact: contactData,
    dataUnavailable: errors.length > 0,
  }
}

type CvData = Awaited<ReturnType<typeof getCvData>>

async function createPdf(data: CvData, photo: Buffer | null): Promise<Buffer> {
  const fontDirectory = join(process.cwd(), 'node_modules', '@fontsource', 'noto-sans', 'files')
  const regularFont = join(fontDirectory, 'noto-sans-latin-400-normal.woff')
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 48, bottom: 48, left: 158, right: 48 },
    info: { Title: 'Currículum - Ing. Jorge Ignacio Garcia Vega' },
    font: regularFont,
  })
  const chunks: Buffer[] = []
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })

  doc.registerFont('regular', readFileSync(regularFont))
  doc.registerFont('bold', readFileSync(join(fontDirectory, 'noto-sans-latin-700-normal.woff')))
  const left = doc.page.margins.left
  const width = doc.page.width - left - doc.page.margins.right

  function ensureSpace(height: number) {
    if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage()
  }

  let sectionNumber = 0
  function section(title: string) {
    ensureSpace(130)
    const y = doc.y + 15
    sectionNumber += 1
    doc.font('bold').fontSize(8).fillColor('#2563eb')
      .text(String(sectionNumber).padStart(2, '0'), 48, y, { lineBreak: false })
    doc.font('bold').fontSize(8).fillColor('#172554')
      .text(title.toUpperCase(), 48, y + 15, { width: 90, lineBreak: false, characterSpacing: 0.3 })
    doc.save().strokeColor('#dbe4f0').lineWidth(0.7)
      .moveTo(left, y + 4).lineTo(left + width, y + 4).stroke().restore()
    doc.x = left
    doc.y = y + 16
  }

  function entry(title: string, detail: string, description?: string) {
    const titleHeight = doc.font('bold').fontSize(11).heightOfString(title, { width })
    const detailHeight = detail ? doc.font('regular').fontSize(9).heightOfString(detail, { width }) : 0
    const descriptionHeight = description
      ? doc.font('regular').fontSize(9).heightOfString(description, { width, lineGap: 3 })
      : 0
    ensureSpace(Math.min(titleHeight + detailHeight + descriptionHeight + 20, 90))
    doc.font('bold').fontSize(11).fillColor('#10233f').text(title, left, doc.y, { width })
    if (detail) {
      doc.font('regular').fontSize(9).fillColor('#2563eb').text(detail, left, doc.y + 2, { width })
    }
    if (description) {
      doc.font('regular').fontSize(9).fillColor('#475569')
        .text(description, left, doc.y + 4, { width, lineGap: 3 })
    }
    doc.y += 14
  }

  doc.on('pageAdded', () => {
    doc.save().rect(0, 0, doc.page.width, 4).fill('#2563eb').restore()
  })

  doc.save().rect(0, 0, doc.page.width, 176).fill('#10233f')
    .rect(0, 0, 6, 176).fill('#d4a64a').restore()
  doc.font('bold').fontSize(8).fillColor('#7dd3fc')
    .text('CURRÍCULUM PROFESIONAL', 48, 36, { width: 340, characterSpacing: 1 })
  doc.font('bold').fontSize(25).fillColor('#ffffff')
    .text('Ing. Jorge Ignacio\nGarcia Vega', 48, 58, { width: 340, lineGap: 1 })
  doc.font('regular').fontSize(10).fillColor('#cbd5e1')
    .text('Desarrollador web · Diseño de interfaces', 48, 136, { width: 340 })

  const avatarX = doc.page.width - 102
  const avatarRadius = 54
  if (photo) {
    doc.save().circle(avatarX, 90, avatarRadius - 2).clip()
      .image(photo, avatarX - 47, 43, { fit: [94, 94], align: 'center', valign: 'center' }).restore()
  } else {
    doc.save().circle(avatarX, 90, avatarRadius).fill('#1e3a5f').restore()
    doc.font('bold').fontSize(21).fillColor('#ffffff')
      .text('JG', avatarX - avatarRadius, 79, { width: avatarRadius * 2, align: 'center', lineBreak: false })
  }
  doc.save().circle(avatarX, 90, avatarRadius).lineWidth(2).stroke('#d4a64a').restore()
  doc.x = left
  doc.y = 191

  section('Perfil')
  doc.font('regular').fontSize(9).fillColor('#475569')
    .text(profileSummary, left, doc.y, { width, lineGap: 3 })

  const contacts = [
    data.contact.email !== defaultContact.email ? data.contact.email : '',
    data.contact.linkedin_url !== '#' ? data.contact.linkedin_url : '',
    data.contact.github_url !== '#' ? data.contact.github_url : '',
  ].filter(Boolean)

  if (data.timeline.length) {
    section('Experiencia')
    data.timeline.forEach(item => entry(item.company, [item.role, item.period].filter(Boolean).join(' · '), item.description))
  }

  if (data.projects.length) {
    section('Proyectos')
    data.projects.forEach(project => entry(project.title, project.tags.join(' · '), project.description))
  }

  if (data.education.length) {
    section('Educación')
    data.education.forEach(item => entry(item.title, '', item.description))
  }

  if (data.skills.length) {
    section('Habilidades')
    doc.font('regular').fontSize(9).fillColor('#334155')
      .text(data.skills.map(skill => skill.name).join('  ·  '), left, doc.y, { width, lineGap: 3 })
  }

  if (contacts.length) {
    section('Contacto')
    doc.font('regular').fontSize(9).fillColor('#475569')
      .text(contacts.join('  |  '), left, doc.y, { width, lineGap: 3 })
  }

  doc.end()
  return finished
}

export async function GET() {
  try {
    const [data, photo] = await Promise.all([getCvData(), readProfilePhoto()])
    const pdf = await createPdf(data, photo)
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="CV-Jorge-Garcia.pdf"',
        'Cache-Control': 'no-store',
        'X-CV-Data-Status': data.dataUnavailable ? 'fallback' : 'current',
      },
    })
  } catch (error) {
    console.error('No se pudo generar el CV:', error)
    return new Response('No se pudo generar el CV. Inténtalo de nuevo más tarde.', { status: 500 })
  }
}
