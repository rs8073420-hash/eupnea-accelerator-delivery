import zlib from 'node:zlib'
import type { ProgramWeek, WeekDownloadItem } from './types'

export interface PptxSlideContent {
  slideNumber: number
  title: string
  bullets: string[]
}

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    tbl[i] = c >>> 0
  }
  return tbl
})()

function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function xmlEsc(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD]/g, ' ')
}

function buildZip(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localChunks: Buffer[] = []
  const centralChunks: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8')
    const raw = entry.data
    const compressed = zlib.deflateRawSync(raw)
    const crc = crc32(raw)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4) // version needed
    local.writeUInt16LE(0x0800, 6) // UTF-8 filename flag
    local.writeUInt16LE(8, 8) // deflate
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)

    localChunks.push(local, nameBuf, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)

    centralChunks.push(central, nameBuf)
    offset += 30 + nameBuf.length + compressed.length
  }

  const centralBuf = Buffer.concat(centralChunks)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...localChunks, centralBuf, eocd])
}

function buildSlideXml(slide: PptxSlideContent, isCover: boolean): string {
  const bgColor = isCover ? '0A1628' : 'F8FAFC'
  const titleColor = isCover ? 'FFFFFF' : '0F172A'
  const bodyColor = isCover ? 'CBD5E1' : '334155'
  const accentColor = '0284C7'

  const bulletParagraphs = slide.bullets
    .map(
      (b) => `
      <a:p>
        <a:pPr marL="228600" indent="-228600" spaceBef="100000" spaceAft="80000">
          <a:buFont typeface="Arial"/>
          <a:buChar char="•"/>
        </a:pPr>
        <a:r>
          <a:rPr lang="en-GB" sz="1800" dirty="0">
            <a:solidFill><a:srgbClr val="${bodyColor}"/></a:solidFill>
          </a:rPr>
          <a:t>${xmlEsc(b)}</a:t>
        </a:r>
      </a:p>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgPr>
        <a:solidFill><a:srgbClr val="${bgColor}"/></a:solidFill>
        <a:effectLst/>
      </p:bgPr>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/><a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Accent Bar"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="0" y="0"/><a:ext cx="12192000" cy="114300"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          <a:solidFill><a:srgbClr val="${accentColor}"/></a:solidFill>
        </p:spPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="457200"/><a:ext cx="10820400" cy="1143000"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="en-GB" sz="2800" b="1" dirty="0">
                <a:solidFill><a:srgbClr val="${titleColor}"/></a:solidFill>
              </a:rPr>
              <a:t>${xmlEsc(slide.title)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="4" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="1752600"/><a:ext cx="10820400" cy="4343400"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          ${bulletParagraphs}
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="5" name="Footer"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="6324600"/><a:ext cx="10820400" cy="365760"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="en-GB" sz="1000" dirty="0">
                <a:solidFill><a:srgbClr val="64748B"/></a:solidFill>
              </a:rPr>
              <a:t>Eupnea Accelerator · Workshop Presentation · Slide ${slide.slideNumber}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`
}

export function buildWorkshopSlides(week: ProgramWeek, item: WeekDownloadItem): PptxSlideContent[] {
  return [
    {
      slideNumber: 1,
      title: `Week ${week.weekNumber}: ${week.title}`,
      bullets: [
        item.title,
        `Consulting Pillar: ${week.consultingPillar}`,
        week.briefDescription,
        `Workshop Lead: ${week.workshop.facilitator} (${week.workshop.timeLabel})`,
      ],
    },
    {
      slideNumber: 2,
      title: 'Session Agenda & Key Outcomes',
      bullets: [
        week.workshop.summary,
        ...week.learningOutcomes,
      ],
    },
    {
      slideNumber: 3,
      title: `Cohort Workshop Focus: ${week.workshop.title}`,
      bullets: [
        `Format: ${week.workshop.format}`,
        `Assignment Context: ${week.assignment.title}`,
        week.assignment.brief,
      ],
    },
    {
      slideNumber: 4,
      title: 'Preparation & Next Steps Checklist',
      bullets: [
        ...week.assignment.deliverables,
        'Upload pre-work inside the Eupnea workspace prior to your workshop session.',
        'Book optional Tue–Thu Strategic Advisor mentoring slots via Calendar.',
      ],
    },
  ]
}

export function generateWorkshopPptxBuffer(week: ProgramWeek, item: WeekDownloadItem): Buffer {
  const slides = buildWorkshopSlides(week, item)
  const slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`

  const slideOverrideTags = slides
    .map(
      (s) =>
        `  <Override PartName="/ppt/slides/slide${s.slideNumber}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('\n')

  const presRelsSlides = slides
    .map(
      (s) =>
        `  <Relationship Id="rId${s.slideNumber + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${s.slideNumber}.xml"/>`
    )
    .join('\n')

  const sldIdLst = slides
    .map((s) => `    <p:sldId id="${255 + s.slideNumber}" r:id="rId${s.slideNumber + 1}"/>`)
    .join('\n')

  const entries: Array<{ name: string; data: Buffer }> = [
    {
      name: '[Content_Types].xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
${slideOverrideTags}
</Types>`,
        'utf8'
      ),
    },
    {
      name: '_rels/.rels',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/presentation.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>
${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/_rels/presentation.xml.rels',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
${presRelsSlides}
</Relationships>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/slideMasters/slideMaster1.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/slideLayouts/slideLayout1.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`,
        'utf8'
      ),
    },
    {
      name: 'ppt/theme/theme1.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Eupnea">
  <a:themeElements>
    <a:clrScheme name="Eupnea">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1>
      <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="1E293B"/></a:dk2>
      <a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="0284C7"/></a:accent1>
      <a:accent2><a:srgbClr val="0F766E"/></a:accent2>
      <a:accent3><a:srgbClr val="6366F1"/></a:accent3>
      <a:accent4><a:srgbClr val="D97706"/></a:accent4>
      <a:accent5><a:srgbClr val="0EA5E9"/></a:accent5>
      <a:accent6><a:srgbClr val="10B981"/></a:accent6>
      <a:hlink><a:srgbClr val="0284C7"/></a:hlink>
      <a:folHlink><a:srgbClr val="6366F1"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Eupnea"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Eupnea"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`,
        'utf8'
      ),
    },
  ]

  for (const slide of slides) {
    entries.push({
      name: `ppt/slides/slide${slide.slideNumber}.xml`,
      data: Buffer.from(buildSlideXml(slide, slide.slideNumber === 1), 'utf8'),
    })
    entries.push({
      name: `ppt/slides/_rels/slide${slide.slideNumber}.xml.rels`,
      data: Buffer.from(slideRelsXml, 'utf8'),
    })
  }

  return buildZip(entries)
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}

/**
 * Extracts slide text cleanly from any OOXML .pptx ZIP buffer using ZIP Central Directory
 * (handles arbitrary deflate/stored entries from Microsoft PowerPoint, Keynote, or Google Slides).
 */
export function parsePptxSlides(zipBuf: Buffer): PptxSlideContent[] {
  const slidesMap = new Map<number, string>()
  // Locate End of Central Directory record (0x06054b50) scanning backward
  let eocdPos = -1
  for (let i = zipBuf.length - 22; i >= Math.max(0, zipBuf.length - 65557); i -= 1) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i
      break
    }
  }
  if (eocdPos < 0) return []

  const cdOffset = zipBuf.readUInt32LE(eocdPos + 16)
  const totalEntries = zipBuf.readUInt16LE(eocdPos + 10)
  let ptr = cdOffset

  for (let idx = 0; idx < totalEntries && ptr + 46 <= zipBuf.length; idx += 1) {
    if (zipBuf.readUInt32LE(ptr) !== 0x02014b50) break
    const method = zipBuf.readUInt16LE(ptr + 10)
    const compSize = zipBuf.readUInt32LE(ptr + 20)
    const nameLen = zipBuf.readUInt16LE(ptr + 28)
    const extraLen = zipBuf.readUInt16LE(ptr + 30)
    const commentLen = zipBuf.readUInt16LE(ptr + 32)
    const localHeaderOffset = zipBuf.readUInt32LE(ptr + 42)
    const entryName = zipBuf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8')
    ptr += 46 + nameLen + extraLen + commentLen

    const slideMatch = /^ppt\/slides\/slide(\d+)\.xml$/i.exec(entryName)
    if (!slideMatch) continue
    const slideNum = Number(slideMatch[1])
    if (localHeaderOffset + 30 > zipBuf.length) continue
    const lNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26)
    const lExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28)
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen
    const slice = zipBuf.subarray(dataStart, dataStart + compSize)
    try {
      const xmlBytes = method === 0 ? slice : method === 8 ? zlib.inflateRawSync(slice) : Buffer.alloc(0)
      if (xmlBytes.length > 0) {
        slidesMap.set(slideNum, xmlBytes.toString('utf8'))
      }
    } catch {
      // Skip malformed entry gracefully
    }
  }

  const orderedNums = Array.from(slidesMap.keys()).sort((a, b) => a - b)
  return orderedNums.map((num) => {
    const xml = slidesMap.get(num) || ''
    const paragraphs: string[] = []
    const pRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g
    let pMatch: RegExpExecArray | null
    while ((pMatch = pRegex.exec(xml)) !== null) {
      const tRegex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g
      let pText = ''
      let tMatch: RegExpExecArray | null
      while ((tMatch = tRegex.exec(pMatch[1])) !== null) {
        pText += decodeXmlEntities(tMatch[1])
      }
      const clean = pText.trim()
      if (clean && !/^Eupnea Accelerator · Workshop Presentation · Slide \d+$/.test(clean)) {
        paragraphs.push(clean)
      }
    }
    return {
      slideNumber: num,
      title: paragraphs[0] || `Slide ${num}`,
      bullets: paragraphs.slice(1),
    }
  })
}
