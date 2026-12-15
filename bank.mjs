export const money = n => new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK'}).format(n/100);
export function setDemoBalance(data,name,total,id) {
  if (!Number.isSafeInteger(total) || total < 0 || total > 9999999999) throw Error('Neplatný zůstatek.');
  const account=data.accounts.find(a=>a.name===name);
  if (!account) throw Error('Účet neexistuje.');
  const delta=total-account.balance;
  if (!delta || data.history.some(r=>r.id===id)) return data;
  const row={id,from:delta>0?'#sim':name,to:delta>0?name:'#sim',amount:Math.abs(delta),time:new Date().toISOString()};
  return {accounts:data.accounts.map(a=>a===account?{...a,balance:total}:a),history:[row,...data.history]};
}
export function cents(input) {
  const clean = input.trim().replace(',', '.');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(clean)) throw Error('Zadej kladnou částku s nejvýše dvěma desetinnými místy.');
  const [whole, fraction=''] = clean.split('.');
  const amount = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
  if (!amount) throw Error('Částka musí být větší než nula.');
  return amount;
}
export function initialDemo() {
  const time = new Date().toISOString();
  return {accounts:['alex','nina'].map((name,i)=>({name,balance:1000000,card:'SIM-00'+(11+i),frozen:false})),history:['alex','nina'].map(to=>({id:'start-'+to,from:'koruna',to,amount:1000000,time}))};
}
export function transfer(data,from,to,amount,id) {
  if (data.history.some(row=>row.id===id)) return data;
  if (!Number.isSafeInteger(amount)||amount<=0) throw Error('Neplatná částka.');
  const sender=data.accounts.find(a=>a.name===from);
  if (!sender || !data.accounts.some(a=>a.name===to)) throw Error('Účet neexistuje.');
  if (from===to) throw Error('Vyber jiný účet.');
  if (sender.balance<amount) throw Error('Na účtu chybí prostředky.');
  return {accounts:data.accounts.map(a=>({...a,balance:a.balance+(a.name===to?amount:a.name===from?-amount:0)})),history:[{id,from,to,amount,time:new Date().toISOString()},...data.history]};
}

export function simulatePayment(data,from,to,amount,id) {
  if (!Number.isSafeInteger(amount)||amount<1||amount>9999999999) throw Error('Neplatná částka.');
  const previous=data.history.find(row=>row.id===id);
  if(previous){
    if(previous.from===from&&previous.to===to&&previous.amount===amount)return data;
    throw Error('Neplatné potvrzení simulované platby.');
  }
  const account=data.accounts.find(entry=>entry.name===from);
  if(!account||account.balance<amount)throw Error('Nedostatek virtuálních prostředků.');
  return {
    ...data,
    accounts:data.accounts.map(entry=>entry===account?{...entry,balance:entry.balance-amount}:entry),
    history:[{id,from,to,amount,time:new Date().toISOString()},...data.history]
  };
}
