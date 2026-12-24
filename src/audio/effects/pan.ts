import type { Effect } from './types'

export function panorama(pan: number): Effect {
  return {
    mono: true,
    dry: ctx => [new StereoPannerNode(ctx)],
    wet: ctx => [new StereoPannerNode(ctx, { pan })],
  }
}

export function stereoPair(left: number, right: number): Effect {
  const first = panorama(left)
  const second = panorama(right)
  return {
    ...first,
    secondary: { dry: second.dry!, wet: second.wet },
    // Two peak-normalized sources share the output headroom.
    trim: () => 0.5,
  }
}
