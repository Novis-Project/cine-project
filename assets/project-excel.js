const columns = ['序号','分类','品牌','器材名称','型号','规格参数','数量','单位','备注']
const widths = [10,18,19,34,21,29,12,10,36]
const fill = argb => ({type:'pattern',pattern:'solid',fgColor:{argb}})
function lines(value,width) {
  return String(value ?? '').split(/\r?\n/).reduce((n,line) =>
    n + Math.max(1,Math.ceil(line.replace(/[^\x00-\x7F]/g,'xx').length / (width-3))),0)
}

export async function exportProject(project, settings, version, date, groupItems, download) {
  const {e:{Workbook}} = await import('./exceljs.min-C_YOZxPA.js')
  const book = new Workbook()
  book.creator = 'Cine Project'
  const sheet = book.addWorksheet('器材清单',{
    views:[{showGridLines:false}],
    pageSetup:{orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,
      margins:{left:.3,right:.3,top:.45,bottom:.55,header:.2,footer:.25}},
    headerFooter:{oddFooter:'&LCine Project&R&P / &N'}
  })
  sheet.columns = widths.map(width => ({width}))
  function band(text,first,last,row,background,color,size,bold) {
    sheet.mergeCells(row,first,row,last)
    const cell=sheet.getCell(row,first)
    cell.value=text
    cell.fill=fill(background)
    cell.font={name:'Microsoft YaHei',size,bold,color:{argb:color}}
    cell.alignment={vertical:'middle',indent:1,wrapText:true}
    const lineCount=lines(text,widths.slice(first-1,last).reduce((a,b)=>a+b)*10/size)
    sheet.getRow(row).height=Math.min(409,Math.max(sheet.getRow(row).height||0,10+lineCount*(size+6)))
  }
  band(settings.title || '影视拍摄器材需求清单',1,9,1,'FF182532','FFFFFFFF',16,true)
  const info = [
    ['项目名称',project.name],['项目编号',project.code],['版本',version],['导出日期',date],
    ['拍摄日期',[project.start,project.end].filter(Boolean).join(' 至 ')],['拍摄地点',project.place],
    ['客户名称',project.client],['项目类型',project.type],['摄影指导',project.dp],
    ['执行导演',project.director],['制片',project.producer],['器材负责人',project.manager],
    ['项目状态',project.status],['公司',settings.company],['项目备注',project.note]
  ].filter(([,v])=>v)
  info.forEach(([label,value],i)=>{
    const row=2+Math.floor(i/2)
    band(label+'　'+value,i%2?6:1,i%2||i===info.length-1?9:5,row,'FFF0F4F7','FF23384A',10,false)
  })
  const header=sheet.addRow(columns)
  header.height=27
  header.eachCell(cell=>{
    cell.fill=fill('FF27576A')
    cell.font={name:'Microsoft YaHei',size:10,bold:true,color:{argb:'FFFFFFFF'}}
    cell.alignment={vertical:'middle',horizontal:'center'}
  })
  sheet.views=[{state:'frozen',ySplit:header.number,showGridLines:false}]
  sheet.pageSetup.printTitlesRow=header.number+':'+header.number
  let number=0
  for(const group of groupItems(project.items)){
    for(const item of group.rows){
      const values=[++number,group.c,item.brand,item.name,item.model,item.spec,item.qty,item.unit,item.note]
      const row=sheet.addRow(values)
      row.height=Math.min(409,10+16*Math.max(...values.map((v,i)=>lines(v,widths[i]))))
      row.eachCell((cell,col)=>{
        cell.font={name:'Microsoft YaHei',size:10,color:{argb:'FF192E3D'}}
        if(number%2===0) cell.fill=fill('FFF4F8FA')
        cell.alignment={horizontal:[1,7,8].includes(col)?'center':'left',vertical:'middle',wrapText:true}
      })
    }
  }
  if(number) sheet.autoFilter='A'+header.number+':I'+sheet.rowCount
  const data=await book.xlsx.writeBuffer()
  const safe=s=>Array.from(s.replace(/[\\/:*?"<>|\x00-\x1F]/g,'_')).slice(0,60).join('')
  download(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),
    safe(project.name)+'_器材清单_'+safe(version)+'_'+date+'.xlsx')
}

export function excelButton(k, readProject, settings, version, date, groupItems, download) {
  return k.jsx('button',{type:'button',children:'导出 Excel',onClick:async event=>{
    const button=event.currentTarget
    if(button.disabled)return
    button.disabled=true
    try {
      await exportProject(await readProject(),settings,version,date(),groupItems,download)
    } catch(error) {
      console.error(error)
      alert('Excel 导出失败，请重新打开项目后重试。')
    } finally {
      button.disabled=false
    }
  }})
}
