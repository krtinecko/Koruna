// Stable fictional display number. The database continues to use the original card ID.
export function cardNumber(card){
  const hex=card.id.replace(/^SIM-/,'').replace(/-/g,'');
  const digits=Array.from(hex,c=>parseInt(c,16).toString().padStart(2,'0')).join('');
  const length=card.scheme==='American Express'?15:16;
  const number='00'+digits.padStart(length-2,'0').slice(-(length-2));
  if(length===15)return [number.slice(0,4),number.slice(4,10),number.slice(10)].join(' ');
  return number.match(/.{4}/g).join(' ');
}
