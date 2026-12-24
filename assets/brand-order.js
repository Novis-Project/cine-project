const pinyin = new Intl.Collator('zh-CN-u-co-pinyin', {numeric:true,sensitivity:'base'})

const initials = 'ABCDEFGHJKLMNOPQRSTWXYZ'
const starts = [...'阿八嚓哒妸发旮哈击喀垃妈拿哦啪七呥撒他挖夕压匝']

function initial(name) {
  if (!name) return 28
  const first = [...name.normalize('NFKD').toUpperCase()][0]
  if (/^[A-Z]$/.test(first)) return first.charCodeAt(0)-65
  if (!/\p{Script=Han}/u.test(first)) return 27
  // Compare against the first syllable of each Mandarin initial.
  let i = starts.length-1
  while (i > 0 && pinyin.compare(first, starts[i]) < 0) i--
  return initials.charCodeAt(i)-65
}

// Group the visible result only. Keep original records and category order intact.
export function brandRows(jsx, items, renderRow) {
  const groups = new Map()
  for (const item of items) {
    const name = (item.brand || '').trim().replace(/\s+/g,' ')
    const key = name.normalize('NFKC').toLowerCase()
    if (!groups.has(key)) groups.set(key,{name,rank:initial(name),key,rows:[]})
    const group = groups.get(key)
    if (name < group.name) group.name = name
    group.rows.push(item)
  }
  return [...groups.values()].sort((a,b)=>a.rank-b.rank ||
    pinyin.compare(a.name,b.name)
  ).map(({key,name,rows})=>jsx.jsxs(jsx.Fragment,{children:[
    jsx.jsxs('h3',{className:'row brand-heading',children:[
      jsx.jsx('span',{className:'grow',children:name || '未填写品牌'}),
      jsx.jsx('small',{children:rows.length+' 款'})
    ]}),
    rows.map(renderRow)
  ]},'brand:'+key))
}
