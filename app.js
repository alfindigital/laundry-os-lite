const $=id=>document.getElementById(id)
const key='laundry-lite-v1'
const steps=['Masuk','Dicuci','Dikeringkan','Disetrika','Dikemas','Siap diambil','Diambil']
const rp=n=>'Rp'+n.toLocaleString('id-ID')
const amount=o=>Math.round(Math.round(o.qty*100)*o.rate/100)
const due=o=>amount(o)-o.paid
const code=i=>'L-'+String(i+1).padStart(4,'0')
const fields=['customer','service','unit','qty','rate','paid','status']
const now=()=>new Date().toISOString()
const sample=()=>[['Rani',3.5,8000,10000,1],['Dika',2,15000,30000,5],['Sari',4,8000,0,0]].map(([customer,qty,rate,paid,status],i)=>({customer,qty,rate,paid,status,date:now(),service:i===1?'Selimut':'Cuci setrika',unit:i===1?'pcs':'kg'}))
function valid(o){
 const str=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\r\n]/.test(s)
 return o&&Object.keys(o).length===8&&str(o.customer,42)&&str(o.service,45)&&
 ['kg','pcs'].includes(o.unit)&&Number.isFinite(o.qty)&&o.qty>0&&o.qty<=9999&&
 Math.round(o.qty*100)/100===o.qty&&(o.unit==='kg'||Number.isInteger(o.qty))&&
 Number.isInteger(o.rate)&&o.rate>0&&o.rate<=1e7&&amount(o)>0&&
 Number.isInteger(o.paid)&&o.paid>=0&&due(o)>=0&&
 Number.isInteger(o.status)&&o.status>=0&&o.status<steps.length&&
 str(o.date,30)&&Number.isFinite(Date.parse(o.date))
}
let orders=[],demo=true,index,version
function check(data){return Array.isArray(data)&&data.length<=10000&&data.every(valid)}
function save(data){
 if(!check(data)){alert('Periksa jumlah, tarif dan pembayaran. Pembayaran tidak boleh melebihi total.');return false}
 try{
  if(!demo){
   if(localStorage.getItem(key)!==version)throw Error()
   const raw=JSON.stringify(data)
   localStorage.setItem(key,raw);version=raw
  }
 }catch{alert('Gagal menyimpan. Periksa ruang penyimpanan atau muat ulang jika tab lain mengubah data.');return false}
 orders=data;resetView();return true
}
function enter(isDemo){
 try{
  const raw=isDemo?null:localStorage.getItem(key)
  const data=isDemo?sample():JSON.parse(raw??'[]')
  if(!check(data))throw Error()
  orders=data;demo=isDemo;version=raw;resetView()
 }catch{alert('Data pribadi tidak dapat dibuka.')}
}
function node(parent,tag,text){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
}
function resetView(){
 $('search').value='';$('filter').selectedIndex=0;render()
}
function render(){
 $('demo').hidden=!demo
 $('mode').textContent=demo?'Mulai data pribadi':'Lihat demo'
 const stats=$('stats'),main=document.querySelector('main')
 stats.replaceChildren();main.replaceChildren()
 for(const [name,n] of [['Belum diambil',orders.filter(o=>o.status<6).length],['Siap diambil',orders.filter(o=>o.status===5).length],['Sisa tagihan',rp(orders.reduce((a,o)=>a+due(o),0))]])
  node(node(stats,'div',name),'b',n)
 const f=$('filter').selectedIndex
 for(let i=orders.length-1;i>=0;i--){
  const o=orders[i]
  if(f===1&&!due(o)||f>=2&&o.status!==f-2)continue
  if(!(code(i)+' '+o.customer).toLowerCase().includes($('search').value.trim().toLowerCase()))continue
  const row=node(main,'article',''),info=node(row,'div','')
  node(info,'small',code(i)+' · '+new Date(o.date).toLocaleDateString('id-ID'))
  node(info,'strong',o.customer)
  node(info,'small',o.service+' · '+o.qty+' '+o.unit)
  const balance=node(row,'div',steps[o.status])
  node(balance,'small',due(o)?'Sisa '+rp(due(o)):'Lunas')
  node(row,'b',rp(amount(o)))
  node(row,'button','Ubah').onclick=()=>edit(i)
  node(row,'button','Nota & WA').onclick=()=>receipt(i)
 }
 if(!main.children.length)node(main,'p',orders.length?'Tidak ada pesanan yang cocok.':'Mulai dengan pesanan pertama.')
}
function read(){
 return Object.fromEntries(fields.map(k=>[k,['qty','rate','paid','status'].includes(k)?Number($(k).value):$(k).value.trim()]))
}
function update(){
 $('qty').step=$('unit').value==='kg'?'0.01':'1'
 const o=read()
 $('total').textContent='Total '+rp(amount(o))+' · '+(due(o)<0?'Kelebihan bayar':'Sisa '+rp(due(o)))
}
function edit(i){
 index=i;$('form').reset()
 if(orders[i])for(const k of fields)$(k).value=orders[i][k]
 $('title').textContent=(orders[i]?'Ubah ':'Baru ')+code(i)
 update();$('editor').showModal()
}
$('form').oninput=update
$('form').onsubmit=e=>{
 e.preventDefault()
 const data=orders.slice()
 data[index]={...read(),date:orders[index]?.date??now()}
 if(save(data))$('editor').close()
}
function receipt(i){
 const o=orders[i]
 const note=['Laundry OS Lite · '+code(i),new Date(o.date).toLocaleString('id-ID'),o.customer,o.service,o.qty+' '+o.unit+' × '+rp(o.rate),'Total '+rp(amount(o)),'Dibayar '+rp(o.paid),'Sisa '+rp(due(o)),steps[o.status]].join('\n')
 document.querySelector('pre').textContent=note
 $('message').value='Halo '+o.customer+', berikut kabar cucian Anda.\n\n'+note+'\n\nTerima kasih.'
 $('message').oninput=()=>$('wa').href='https://wa.me/?text='+encodeURIComponent($('message').value)
 $('message').oninput();$('receipt').showModal()
}
steps.forEach((s,i)=>{$('status').add(new Option(s,i));$('filter').add(new Option(s))})
$('new').onclick=()=>edit(orders.length)
$('search').oninput=$('filter').onchange=render
$('mode').onclick=()=>enter(!demo)
$('backup').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(orders)],{type:'application/json'}))
 a.download=(demo?'demo-':'')+'laundry-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0],before=orders;e.target.value=''
 if(!file)return
 try{
  if(file.size>10000000)throw Error()
  const data=JSON.parse(await file.text())
  if(!check(data)||before!==orders)throw Error()
  if(confirm('Ganti seluruh data '+(demo?'demo':'pribadi')+' dengan '+data.length+' pesanan?'))save(data)
 }catch{alert('Cadangan tidak valid atau data berubah.')}
}
enter(true)
try{if(!location.search.includes('demo')&&localStorage.getItem(key)!==null)enter(false)}catch{}
