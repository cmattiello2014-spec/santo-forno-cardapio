// Only aggregate data is returned; no names, addresses or order contents.
export function monthRange(month){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||Number(month.slice(0,4))<2000||Number(month.slice(0,4))>2099)return null;
  const [year,m]=month.split('-').map(Number),next=m===12?[year+1,1]:[year,m+1];
  return {start:month+'-01',end:next[0]+'-'+String(next[1]).padStart(2,'0')+'-01',days:new Date(Date.UTC(year,m,0)).getUTCDate()};
}
export function aggregateMonth(rows,month,mode,basis){
  const range=monthRange(month);
  const days=Array.from({length:range.days},(_,i)=>({day:month+'-'+String(i+1).padStart(2,'0'),cents:0,orders:0,unpriced:0}));
  const totals={cents:0,orders:0,unpriced:0,cancelled:0};
  for(const r of rows){
    if(mode==='delivery'&&r.mode!=='delivery'||mode==='local'&&r.mode==='delivery')continue;
    if(r.status==='cancelled'){totals.cancelled++;continue}
    if(basis==='completed'&&r.status!=='completed'||basis==='paid'&&!r.paid)continue;
    const day=days[Number(r.day.slice(-2))-1];if(!day||day.day!==r.day)continue;
    const cents=r.unpriced?0:JSON.parse(r.items_json).reduce((n,i)=>n+i.qty*i.cents,0)+r.fee;
    for(const target of [day,totals]){target.orders++;target.cents+=cents;if(r.unpriced)target.unpriced++}
  }
  return {month,mode,basis,days,totals};
}
