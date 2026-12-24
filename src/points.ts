const storageKey = 'earlab.total-points'

function savedPoints() {
  try {
    const value = Number(localStorage.getItem(storageKey))
    return Number.isSafeInteger(value) && value >= 0 ? value : 0
  } catch {
    return 0
  }
}

let total = savedPoints()

export function totalPoints() {
  return Math.max(total, savedPoints())
}

export function addPoints(points: number) {
  total = totalPoints() + points
  try {
    localStorage.setItem(storageKey, String(total))
  } catch {
    // Depolama kapalıysa puanı açık oturumda tut.
  }
}
