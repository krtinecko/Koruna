const cnbUrl='https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt';

export const currencies=['CZK','EUR','USD'];
const currencyFormats=Object.fromEntries(currencies.map(currency=>[
  currency,new Intl.NumberFormat('cs-CZ',{style:'currency',currency})
]));

export function availableCurrency(preference,rates){
  return currencies.includes(preference)&&preference!=='CZK'&&validRates(rates)?preference:'CZK';
}

export function displayMoney(amount,preference,rates){
  const currency=availableCurrency(preference,rates);
  const value=amount/100/(currency==='CZK'?1:rates[currency]);
  return currencyFormats[currency].format(value);
}

export function validRates(value){
  return Boolean(value&&/^\d{2}\.\d{2}\.\d{4}$/.test(value.date)&&
    Number.isFinite(value.EUR)&&value.EUR>0&&Number.isFinite(value.USD)&&value.USD>0);
}

export function parseCnbRates(text){
  const lines=text.trim().split(/\r?\n/);
  const date=lines[0]?.trim().match(/^\d{2}\.\d{2}\.\d{4}(?=\s|$)/)?.[0];
  const rates={date};
  for(const line of lines.slice(2)){
    const [, , quantity, code, rate]=line.split('|');
    if(code!=='EUR'&&code!=='USD')continue;
    const units=Number(quantity),quoted=Number(rate?.replace(',','.'));
    if(units>0&&quoted>0)rates[code]=quoted/units;
  }
  if(!validRates(rates))throw Error('Kurzy ČNB se nepodařilo načíst.');
  return rates;
}

export async function fetchCnbRates(){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),8000);
  try{
    const response=await fetch(cnbUrl,{signal:controller.signal});
    if(!response.ok)throw Error('Kurzy ČNB jsou nedostupné.');
    return parseCnbRates(await response.text());
  }finally{clearTimeout(timeout)}
}
