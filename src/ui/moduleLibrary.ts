import { t, onLanguageChange } from '../i18n'
import { MODULES } from '../exercises'

type ModuleId = keyof typeof MODULES
const featured = [
  { id: 'eq', title: 'EQ', get description() { return t('Frekansları ayırt et') } },
  { id: 'drCompressor', get title() { return t('Kompresör') }, get description() { return t('Dinamikleri ayırt et') } },
  { id: 'reverbWizard', title: 'Reverb', get description() { return t('Mekânı ve yankının uzamasını ayırt et') } },
  { id: 'stereohead', title: 'Stereo', get description() { return t('Stereo genişliğini ayırt et') } },
] as const

function diagram(id: ModuleId) {
  const canvas = document.createElement('canvas')
  canvas.width = 600
  canvas.height = 152
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(2, 2)
  ctx.strokeStyle = '#c6c2be'
  ctx.lineWidth = 1
  ctx.beginPath()
  if (id !== 'stereohead') {
    ctx.moveTo(1, 4)
    ctx.lineTo(1, 73)
  }
  ctx.moveTo(1, 73)
  ctx.lineTo(299, 73)
  ctx.stroke()
  ctx.strokeStyle = '#1748cb'
  ctx.fillStyle = '#1748cb'
  ctx.lineWidth = 2
  ctx.beginPath()
  switch (id) {
    case 'eq':
      ctx.moveTo(2, 55)
      ctx.bezierCurveTo(89, 55, 101, 58, 136, 38)
      ctx.bezierCurveTo(158, 24, 163, 13, 180, 13)
      ctx.bezierCurveTo(198, 13, 206, 54, 257, 55)
      ctx.lineTo(299, 55)
      ctx.stroke()
      break
    case 'drCompressor':
      ctx.moveTo(2, 72)
      ctx.lineTo(153, 20)
      ctx.lineTo(299, 20)
      ctx.stroke()
      break
    case 'reverbWizard':
      for (let i = 0; i < 30; i++) {
        const height = 68 * Math.exp(-i / 6)
        ctx.fillRect(4 + i * 10, 73 - height, 4, height)
      }
      break
    case 'stereohead':
      ctx.strokeStyle = '#8d8985'
      for (const radius of [24, 47, 70]) {
        ctx.beginPath()
        ctx.ellipse(150, 73, radius * 1.55, radius, 0, Math.PI, 2 * Math.PI)
        ctx.stroke()
      }
      for (const x of [89, 211]) {
        ctx.beginPath()
        ctx.arc(x, 43, 4, 0, 2 * Math.PI)
        ctx.fill()
      }
      break
  }
  return canvas
}

export class ModuleLibrary {
  private readonly cards = new Map<string, HTMLButtonElement>()

  constructor(
    primary: HTMLElement,
    other: HTMLElement,
    private readonly extraSelection: HTMLElement,
    select: (id: ModuleId) => void,
  ) {
    for (const [id, module] of Object.entries(MODULES)) {
      const preview = featured.find(item => item.id === id)
      const card = document.createElement('button')
      card.type = 'button'
      card.className = 'module-card'
      card.dataset.module = id
      const title = document.createElement('strong')
      title.textContent = preview?.title ?? module.name
      const description = document.createElement('span')
      description.textContent = preview?.description ?? module.description
      onLanguageChange(() => {
        title.textContent = preview?.title ?? module.name
        description.textContent = preview?.description ?? module.description
      })
      card.append(title, description)
      if (preview) card.append(diagram(preview.id))
      card.onclick = () => select(id as ModuleId)
      this.cards.set(id, card)
      if (!preview) other.append(card)
    }
    for (const { id } of featured) primary.append(this.cards.get(id)!)
  }

  select(id: ModuleId) {
    for (const [key, card] of this.cards) card.setAttribute('aria-pressed', String(key === id))
    this.extraSelection.hidden = featured.some(item => item.id === id)
    this.extraSelection.textContent = MODULES[id].name
  }

  lock(disabled: boolean) {
    for (const card of this.cards.values()) card.disabled = disabled
  }
}
