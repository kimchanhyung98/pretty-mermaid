// Compare rotated commit backgrounds and branch names in the same coordinate system.
function bounds(rect, matrix = new DOMMatrix()) {
  const { x, y, width, height } = rect.getBBox()
  const points = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]
    .map(([x, y]) => new DOMPoint(x, y).matrixTransform(matrix))
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

function intersects(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

function move(el, x, y) {
  el.setAttribute('transform', `translate(${x},${y}) ${el.getAttribute('transform') ?? ''}`)
}

// Check both ends for a vertical segment that reaches the 20px label offset beyond the commit circle.
function separateStems(root, labels, matrix) {
  const stems = []
  for (const path of root.querySelectorAll('.commit-arrows .arrow')) {
    const length = path.getTotalLength()
    for (const end of [0, length]) {
      const tip = path.getPointAtLength(end)
      const point = path.getPointAtLength(end === 0 ? 20 : length - 20)
      if (point.y > tip.y && Math.abs(point.x - tip.x) < .01) stems.push(point)
    }
  }
  if (!stems.length) return
  const moves = []
  for (const rect of labels) {
    const transform = matrix(rect), box = bounds(rect, transform)
    const stem = stems.find(p => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y < box.top + 20 &&
      rect.isPointInFill(p.matrixTransform(transform.inverse())))
    if (stem) moves.push([rect.parentNode, stem.x - box.right - 6])
  }
  for (const [group, dx] of moves) move(group, dx, 0)
}

export function styleGitGraph({ root, db }) {
  const direction = db.getDirection()
  const labels = [...root.querySelectorAll('rect.commit-label-bkg')]
  if (!labels.length || direction === 'TB') return
  const inverse = root.getCTM().inverse()
  const matrix = el => inverse.multiply(el.getCTM())
  if (direction === 'LR' && db.getConfig().rotateCommitLabel) separateStems(root, labels, matrix)

  // Also check the rotated axes because axis-aligned boxes can overlap even when the text is clear.
  const branches = [...root.querySelectorAll('rect.branchLabelBkg')].map(rect => ({ rect, box: bounds(rect, matrix(rect)) }))
  if (!branches.length) return
  let shift = 0
  for (const rect of labels) {
    const transform = matrix(rect), box = bounds(rect, transform)
    for (const branch of branches) {
      if (!intersects(box, branch.box)) continue
      const relative = transform.inverse().multiply(matrix(branch.rect))
      if (!intersects(bounds(rect), bounds(branch.rect, relative))) continue
      shift = Math.max(shift, direction === 'LR' ? branch.box.right - box.left + 8 : box.bottom - branch.box.top + 8)
    }
  }
  if (shift) for (const el of root.querySelectorAll('.branchLabelBkg, .branchLabel')) {
    move(el, direction === 'LR' ? -shift : 0, direction === 'BT' ? shift : 0)
  }
}
