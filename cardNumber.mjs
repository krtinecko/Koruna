// Stable fictional display number. The database continues to use the original card ID.
export function cardNumber(card){
  const hex=card.id.replace(/^SIM-/,'').replace(/-/g,'');
  const digits=Array.from(hex,c=>parseInt(c,16).toString().padStart(2,'0')).join('');
  const length=card.scheme==='American Express'?15:16;
  const number='00'+digits.padStart(length-2,'0').slice(-(length-2));
  if(length===15)return [number.slice(0,4),number.slice(4,10),number.slice(10)].join(' ');
  return number.match(/.{4}/g).join(' ');
}

export function maskedCardNumber(card){
  let index=0;
  return cardNumber(card).replace(/\d/g,digit=>index++<12?'•':digit);
}

export function demoDetails(card){
  let hash=2166136261;
  for(const char of card.id)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  const length=card.scheme==='American Express'?4:3;
  const code=String(hash%(10**length)).padStart(length,'0');
  const issue=new Date(card.created);
  const month=Number.isFinite(issue.getTime())?issue.getUTCMonth()+1:1+hash%12;
  const year=Number.isFinite(issue.getTime())?issue.getUTCFullYear()+3:2029;
  return {code,expiry:String(month).padStart(2,'0')+'/'+String(year).slice(-2)};
}
