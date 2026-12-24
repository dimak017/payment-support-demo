const MAX_BYTES = 1.5 * 1024 * 1024

export async function readUpload(file: File): Promise<{
  name: string
  type: string
  size: number
  previewDataUrl?: string
  uploadedAt: string
}> {
  if (file.size > MAX_BYTES) {
    throw new Error('too-large')
  }

  const uploadedAt = new Date().toISOString()
  if (!file.type.startsWith('image/')) {
    return { name: file.name, type: file.type || 'application/octet-stream', size: file.size, uploadedAt }
  }

  const previewDataUrl = await compressImage(file)
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    previewDataUrl,
    uploadedAt,
  }
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read-failed'))
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const max = 720
        const scale = Math.min(1, max / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('canvas'))
          return
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      image.onerror = () => reject(new Error('image'))
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
