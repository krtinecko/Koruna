export const demoPeople = [
  ['anna','Anna Novotná','Brno','#c6bdff'],
  ['marek','Marek Dvořák','Praha','#9edff0'],
  ['tereza','Tereza Veselá','Olomouc','#f7bfd9'],
  ['jakub','Jakub Procházka','Plzeň','#b8ddd2'],
  ['eliska','Eliška Králová','Liberec','#c5ccfa'],
  ['adam','Adam Černý','Pardubice','#f7d1b3'],
  ['veronika','Veronika Horáková','Zlín','#e9c4f7'],
  ['lukas','Lukáš Němec','České Budějovice','#b5dded'],
  ['klara','Klára Pokorná','Hradec Králové','#f1c6cb'],
  ['ondrej','Ondřej Svoboda','Ostrava','#bedcba'],
  ['stepan','Štěpán Bartoš','Jihlava','#c1cced'],
  ['nikola','Nikola Růžičková','Karlovy Vary','#eec3dd']
].map(([id,name,city,color])=>({id,name,city,color,kind:'person'}));

export const normalizedText = value => String(value)
  .normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

export function demoDestination(recipient) {
  return `#demo:${recipient.kind}:${recipient.id}:${recipient.name}`;
}

export function readDemoDestination(value) {
  const match=/^#demo:(merchant|person):([a-z0-9-]+):(.+)$/.exec(value);
  return match?{kind:match[1],id:match[2],name:match[3]}:null;
}
