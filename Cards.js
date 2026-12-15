import {KorunaLogo} from './Brand';
import React,{useState,useRef} from 'react';
import {View,Text,Pressable,TextInput,StyleSheet} from 'react-native';
import {randomUUID} from 'expo-crypto';

import {usePalette} from './theme';
import {CardRemovalReview} from './TransferReview';
import {cardNumber,maskedCardNumber,demoDetails} from './cardNumber.mjs';

const finishes={
  ocean:{label:'Oceán',base:'#283f88',foil:'#aabaff'},
  plum:{label:'Švestka',base:'#54234e',foil:'#d393bd'},
  graphite:{label:'Grafit',base:'#262f52',foil:'#aab5d9'}
};
function Face({card,owner,revealed}){
  const finish=finishes[card.shade];
  return <View style={[s.face,{backgroundColor:finish.base}]}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>{Array.from({length:9},(_,i)=><View key={i} style={[s.arc,{right:-112+i*7,top:-90+i*4,borderColor:finish.foil}]}/>)}</View>
    <View style={s.line}><View style={{flexDirection:'row',alignItems:'center',gap:5}}><KorunaLogo size={34} plain/><Text style={s.brand}>KORUNA</Text></View><Text style={s.micro}>VIRTUÁLNÍ</Text></View>
    <View style={s.chip}><View style={s.contact}/><View style={s.contact}/></View>
    <Text adjustsFontSizeToFit numberOfLines={1} style={s.number}>{revealed?cardNumber(card):maskedCardNumber(card)}</Text>
    <View style={s.line}><Text numberOfLines={1} style={s.holder}>@{owner.toUpperCase()}</Text>{card.scheme==='Visa'?<Text style={s.visa}>VISA</Text>:card.scheme==='American Express'?<Text style={[s.micro,{fontWeight:'900',textAlign:'right',fontSize:14}]}>AMERICAN{'\n'}EXPRESS</Text>:<View style={{alignItems:'center'}}><View style={{flexDirection:'row'}}><View style={[s.disc,{backgroundColor:'#eb4147'}]}/><View style={[s.disc,{backgroundColor:'#ffb53d',marginLeft:-10,opacity:0.94}]}/></View><Text style={s.micro}>mastercard</Text></View>}</View>
  </View>
}
function Choice({label,active,press,disabled}){
  const p=usePalette();
  return <Pressable disabled={disabled} accessibilityRole="radio" accessibilityState={{checked:active}} onPress={press}
    style={[s.choice,{backgroundColor:active?p.accent:p.raised,borderColor:p.line}]}>
    <Text style={{color:active?p.onAccent:p.ink}}>{label}</Text>
  </Pressable>;
}
export function accountCards(account,issued){
  const extras=Object.values(account.cards||{}).sort((a,b)=>(a.created||'').localeCompare(b.created||''));
  if(!account.card||account.primary_card_removed)return extras;
  const original={id:account.card,created:issued,title:'Moje karta',scheme:'Visa',shade:'graphite',frozen:account.frozen};
  return [original,...extras];
}

export function Cards({account,issued,action,onAdd,onPause,onRemove,busy,run,error,clearError}){
  const cards=accountCards(account,issued);
  const [selected,select]=useState(account.card),[adding,showForm]=useState(false);
  const [scheme,setScheme]=useState('Visa'),[shade,setShade]=useState('ocean'),[title,setTitle]=useState('');
  const p=usePalette();
  const surface={backgroundColor:p.surface};
  const ink={color:p.ink};
  const [revealedId,setRevealedId]=useState(null);
  const [review,setReview]=useState(null);
  const pending=useRef(null);
  const current=cards.find(c=>c.id===selected)||cards[0];
  const revealed=Boolean(current&&revealedId===current.id);
  const details=current?demoDetails(current):null;
  const draft={scheme,shade,title:title.trim(),id:'SIM-'+(pending.current||'0000')};

  function openForm(){
    setRevealedId(null);
    pending.current=randomUUID();
    showForm(true);
  }
  async function submit(){
    if(!draft.title)throw Error('Zadej název karty.');
    const token=pending.current;
    await onAdd(draft,token);
    select('SIM-'+token);showForm(false);pending.current=null;setTitle('');
  }
  function reviewRemoval(){
    if(!current||busy)return;
    clearError();
    setRevealedId(null);
    setReview({card:current,completed:false});
  }
  function closeReview(){
    if(busy)return;
    setReview(null);clearError();
  }
  function confirmRemoval(){
    if(!review||review.completed||busy)return;
    return run(async()=>{
      await onRemove(review.card);
      select(null);
      setReview({...review,completed:true});
    });
  }

  return <View style={s.stack}>
    {!adding&&cards.length>1&&<View style={s.options}>{cards.map(c=><Choice key={c.id} label={c.title+' · '+maskedCardNumber(c).split(' ').pop().replace(/•/g,'')} disabled={busy} active={c.id===current?.id} press={()=>{setRevealedId(null);select(c.id)}}/>)}</View>}
    {(adding||current)&&<Face card={adding?draft:current} owner={account.name} revealed={revealed&&!adding}/>}
    {adding?<View style={[s.panel,surface]}>
      <Text style={[s.heading,ink]}>Nová virtuální karta</Text>
      <Text style={ink}>Název karty</Text><TextInput placeholderTextColor={p.muted} style={[s.input,surface,ink,{borderColor:p.line}]} editable={!busy} accessibilityLabel="Název karty" maxLength={32} placeholder="Např. Na výlety" value={title} onChangeText={setTitle}/>
      <Text style={ink}>Typ karty</Text><View style={s.options}>{['Visa','Mastercard','American Express'].map(value=><Choice key={value} label={value} active={scheme===value} disabled={busy} press={()=>setScheme(value)}/>)}</View>
      <Text style={ink}>Barva karty</Text><View style={s.options}>{Object.entries(finishes).map(([id,f])=><Choice key={id} label={f.label} active={shade===id} disabled={busy} press={()=>setShade(id)}/>)}</View>
      {action('Vytvořit kartu',submit)}{action('Zpět',()=>showForm(false),true)}
    </View>:<>
      {current?<View style={[s.panel,surface]}>
        <View style={s.line}><Text style={[s.heading,ink,{flex:1}]}>{current.title}</Text><Text style={ink}>{current.frozen?'Pozastavená':'Aktivní'}</Text></View>
        <View style={s.line}><Text style={ink}>Platnost do</Text><Text style={ink}>{details.expiry}</Text></View>
        <View style={s.line}><Text style={ink}>CVV</Text><Text style={ink}>{revealed?details.code:'•'.repeat(details.code.length)}</Text></View>
        {action(revealed?'Skrýt údaje karty':'Ukázat číslo karty a CVV',()=>setRevealedId(revealed?null:current.id),true)}
        {action(current.frozen?'Aktivovat kartu':'Pozastavit kartu',()=>onPause(current),true)}
        {action('Odebrat kartu',reviewRemoval,true)}
      </View>:<View style={[s.panel,surface]}>
        <Text style={[s.heading,ink]}>Zatím nemáš žádnou kartu</Text>
        <Text style={ink}>Vytvoř si vlastní virtuální kartu.</Text>
      </View>}
      {action('+  Přidat kartu',openForm)}
    </>}
    {review&&<CardRemovalReview review={review} busy={busy} error={error}
      onConfirm={confirmRemoval} onClose={closeReview}/>}
  </View>
}
const s=StyleSheet.create({
 stack:{gap:14},face:{minHeight:193,padding:21,borderRadius:24,overflow:'hidden',justifyContent:'space-between',gap:12},
 arc:{position:'absolute',height:290,width:210,borderRadius:105,borderWidth:1,transform:[{rotate:'36deg'}],opacity:.28},
 line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},brand:{color:'white',fontWeight:'900',fontSize:20,letterSpacing:2},micro:{color:'white',fontSize:10,letterSpacing:1,fontWeight:'600'},
 chip:{width:39,height:29,backgroundColor:'#b9caec',borderRadius:7,borderWidth:1,borderColor:'#778bad',justifyContent:'space-evenly'},contact:{height:1,backgroundColor:'#778bad'},number:{fontFamily:'monospace',fontSize:22,color:'white'},holder:{flex:1,fontSize:13,color:'white',letterSpacing:1},visa:{color:'white',fontWeight:'900',fontStyle:'italic',fontSize:25},disc:{width:27,height:27,borderRadius:14},
 panel:{padding:18,gap:12,borderRadius:20},heading:{fontWeight:'700',fontSize:20},options:{flexDirection:'row',flexWrap:'wrap',gap:7},choice:{borderWidth:1,borderRadius:12,padding:11},input:{padding:12,borderRadius:12,borderWidth:1}
});
