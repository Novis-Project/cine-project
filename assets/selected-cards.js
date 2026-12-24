import {categoryGrip, categoryDrag} from './category-sort.js'

// Use the editor's existing update callback. Read current rows at drop time
// so a quantity edit or a concurrent update isn't overwritten.
function move(rows, from, to, key) {
  const a = rows.findIndex(row => key(row) === key(from))
  const b = rows.findIndex(row => key(row) === key(to))
  if (a >= 0 && b >= 0 && a !== b) rows.splice(b, 0, ...rows.splice(a, 1))
}

export function selectedCards(k, items, groupByCategory, update, renderItem) {
  const groups = groupByCategory(items)
  const moveGroup = (from,to) => update(current => {
    const next = groupByCategory(current)
    move(next, groups[from], groups[to], group => group.c)
    return next.flatMap(group => group.rows)
  }, true)
  return groups.map(({c, rows}, index) => {
    const moveItem = (from,to) => update(current => {
      const within = current.filter(item => item.cat === c)
      move(within, rows[from], rows[to], item => item.id)
      let i = 0
      return current.map(item => item.cat === c ? within[i++] : item)
    }, true)
    return k.jsxs('div', {className:'kit-group', children:[
      k.jsxs('h3',{className:'kit-heading',children:[
        groups.length > 1 && categoryGrip(k.jsx,c+'分组',index,groups.length,moveGroup,
          e => categoryDrag(e,moveGroup,e.currentTarget.closest('.kit-group'))),
        k.jsx('span',{className:'grow',children:c}),
        k.jsx('small',{children:rows.length+' 种'})
      ]}),
      rows.map((row,i) => renderItem(row,i,rows,to => moveItem(i,to),
        rows.length > 1 ? categoryGrip(k.jsx,row.name,i,rows.length,moveItem,
          e => categoryDrag(e,moveItem,e.currentTarget.closest('.kit-item'))) : null))
    ]},c)
  })
}
