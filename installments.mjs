export function installments({principal,months,start},debt){
  const issued=new Date(start+'T00:00:00Z');
  const base=Math.floor(principal/months),extra=principal%months;
  let paid=principal-debt;
  return Array.from({length:months},(_,i)=>{
    const amount=base+(i<extra?1:0);
    const remaining=Math.max(0,amount-paid);
    paid=Math.max(0,paid-amount);
    const lastDay=new Date(Date.UTC(issued.getUTCFullYear(),issued.getUTCMonth()+i+2,0));
    lastDay.setUTCDate(Math.min(issued.getUTCDate(),lastDay.getUTCDate()));
    return {amount,remaining,date:lastDay.toLocaleDateString('cs-CZ',{timeZone:'UTC'})};
  });
}
