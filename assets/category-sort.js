let dragging = false

// Leave the DOM order to React. Preview insertion with transforms until drop.
export function categoryDrag(event, save, card = event.currentTarget) {
  if (dragging || !event.isPrimary || event.button !== 0 || event.target.closest('.icons')) return
  const list = card.parentElement
  const cards = [...list.querySelectorAll(card.matches('.kit-group') ? ':scope > .kit-group' : ':scope > .category-card')]
  if (cards.length < 2) return
  const from = cards.indexOf(card)
  const boxes = cards.map(el => el.getBoundingClientRect())
  const gap = boxes[1].top - boxes[0].bottom
  const step = boxes[from].height + gap
  const panel = card.closest('.editor section')
  const scrollY = () => window.scrollY + (panel?.scrollTop || 0)
  const start = event.clientY + scrollY()
  const id = event.pointerId
  let y = event.clientY, target = from, frame, active = false
  const events = new AbortController()
  const on = (el, type, handler) => el.addEventListener(type, handler, {signal: events.signal})
  dragging = true
  card.setPointerCapture(id)

  function render() {
    const dy = y + scrollY() - start
    if (!active && Math.abs(dy) < 4) return
    active = true
    list.classList.add('sorting')
    card.classList.add('lifted')
    const origin = boxes[from]
    const offset = Math.max(boxes[0].top - origin.top, Math.min(dy, boxes.at(-1).bottom - origin.bottom))
    target = from
    boxes.forEach((box, i) => {
      if (i === from) return
      const mid = box.top + box.height / 2
      let shift = 0
      if (i < from && origin.top + offset < mid) {
        target = Math.min(i, target)
        shift = step
      } else if (i > from && origin.bottom + offset > mid) {
        target = i
        shift = -step
      }
      cards[i].style.transform = 'translateY(' + shift + 'px)'
    })
    card.style.transform = 'translateY(' + offset + 'px)'
  }
  function tick() {
    if (!card.isConnected) return finish(false)
    if (active) {
      const scroller = panel && panel.scrollHeight > panel.clientHeight ? panel : window
      const bounds = scroller === window ? {top:0,bottom:innerHeight} : panel.getBoundingClientRect()
      const speed = y < Math.max(bounds.top + 44, 76) ? -10 : y > Math.min(bounds.bottom - 44, innerHeight - 90) ? 10 : 0
      if (speed) scroller.scrollBy(0, speed)
      render()
    }
    frame = requestAnimationFrame(tick)
  }
  function finish(commit) {
    events.abort()
    cancelAnimationFrame(frame)
    dragging = false
    if (card.hasPointerCapture(id)) card.releasePointerCapture(id)
    list.classList.remove('sorting')
    card.classList.remove('lifted')
    cards.forEach(el => el.style.removeProperty('transform'))
    if (commit && target !== from) save(from, target)
  }
  on(card, 'pointermove', e => {
    if (e.pointerId !== id) return
    y = e.clientY
    render()
  })
  on(card, 'pointerup', e => {
    if (e.pointerId === id) finish(true)
  })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    on(card, type, e => { if (e.pointerId === id) finish(false) })
  }
  on(window, 'blur', () => finish(false))
  on(window, 'resize', () => finish(false))
  on(window, 'keydown', e => { if (e.key === 'Escape') finish(false) })
  tick()
}

export function categoryGrip(jsx, name, index, count, save, onPointerDown) {
  return jsx('button', {
    onPointerDown, className: 'category-grip', title: '拖动排序，或按 ↑ ↓ 移动',
    'aria-label': '调整' + name + '顺序', 'aria-keyshortcuts': 'ArrowUp ArrowDown',
    onKeyDown(e) {
      if (!['ArrowUp','ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const to = index + (e.key === 'ArrowUp' ? -1 : 1)
      if (!dragging && to >= 0 && to < count) save(index, to)
    },
    children: jsx('svg', {viewBox:'0 0 20 20', 'aria-hidden':true,
      children: jsx('path', {d:'M7 4h.01M13 4h.01M7 10h.01M13 10h.01M7 16h.01M13 16h.01',stroke:'currentColor',strokeWidth:3,strokeLinecap:'round'})})
  })
}
