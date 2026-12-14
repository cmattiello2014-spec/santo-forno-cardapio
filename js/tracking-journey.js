/* ClickFood: andamento ilustrativo, baseado nos estados do estabelecimento. */
(() => {
 const labels={new:'Recebido',preparing:'Em preparo',delivery:'Saiu para entrega',ready:'Pronto para retirada',completed:'Concluído',cancelled:'Cancelado'};
 const icon={new:'✓',preparing:'◷',delivery:'↗',ready:'✓',completed:'✓',cancelled:'×'};
 function state(order){
  const delivery=order.mode==='delivery';
  const status=Object.hasOwn(labels,order.status)?order.status:'new';
  const flow=status==='cancelled'?['new','cancelled']:order.mode==='table'||order.mode==='counter'?['new','preparing','completed']:['new','preparing',delivery?'delivery':'ready','completed'];
  const current=flow.indexOf(status);
  return {status,flow,current,delivery,label:status==='completed'&&delivery?'Entregue':labels[status]};
 }
 function render(order,{riderSrc='assets/clickfood-entregador.svg'}={}){
  const s=state(order);
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n};
  const root=make('div','cf-journey');
  const caption=make('p','cf-journey-status',s.label);
  root.append(caption);
  if(s.delivery&&s.status!=='cancelled'){
   const road=make('div','cf-journey-road');
   road.setAttribute('aria-hidden','true');
   const rider=make('img','cf-journey-rider');
   rider.src=riderSrc;rider.alt='';rider.dataset.stage=String(Math.max(0,s.current));
   road.append(rider);root.append(road,make('p','cf-journey-note','Ilustração das etapas · sem localização em tempo real'));
  }
  const steps=make('ol','cf-journey-steps');
  steps.setAttribute('aria-label','Etapas do pedido');
  steps.style.setProperty('--cf-step-count',s.flow.length);
  s.flow.forEach((stage,i)=>{
   const item=make('li',i===s.current?'is-current':i<s.current?'is-done':'is-next');
   if(i===s.current)item.setAttribute('aria-current','step');
   const badge=make('span','cf-journey-dot',icon[stage]);
   badge.setAttribute('aria-hidden','true');
   item.append(badge,make('span','cf-journey-label',stage==='completed'&&s.delivery?'Entregue':labels[stage]));
   steps.append(item);
  });
  root.append(steps);
  return root;
 }
 window.ClickFoodJourney=Object.freeze({state,render});
})();
