import React,{useState,useRef} from 'react';
import {View,Text,Pressable,TextInput,StyleSheet} from 'react-native';
import {randomUUID} from 'expo-crypto';

const finishes={
  ocean:{label:'Oceán',base:'#13396b',foil:'#77aee6'},
  plum:{label:'Švestka',base:'#54234e',foil:'#d393bd'},
  graphite:{label:'Grafit',base:'#252931',foil:'#aab5c4'}
};
function Face({card,owner}){
  const finish=finishes[card.shade];
  return <View style={[s.face,{backgroundColor:finish.base}]}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>{Array.from({length:9},(_,i)=><View key={i} style={[s.arc,{right:-112+i*7,top:-90+i*4,borderColor:finish.foil}]}/>)}</View>
    <View style={s.line}><Text style={s.brand}>KORUNA</Text><Text style={s.micro}>LARP EDITION</Text></View>
    <View style={s.chip}><View style={s.contact}/><View style={s.contact}/></View>
    <Text adjustsFontSizeToFit numberOfLines={1} style={s.number}>••••  ••••  ••••  {card.id.slice(-4).toUpperCase()}</Text>
    <View style={s.line}><Text numberOfLines={1} style={s.holder}>@{owner.toUpperCase()}</Text>{card.scheme==='Visa'?<Text style={s.visa}>VISA</Text>:<View style={{alignItems:'center'}}><View style={{flexDirection:'row'}}><View style={[s.disc,{backgroundColor:'#eb4147'}]}/><View style={[s.disc,{backgroundColor:'#ffb53d',marginLeft:-10,opacity:0.94}]}/></View><Text style={s.micro}>mastercard</Text></View>}</View>
  </View>
}
function Choice({label,active,press,disabled}){
  return <Pressable disabled={disabled} accessibilityRole="radio" accessibilityState={{checked:active}} onPress={press} style={[s.choice,active&&s.chosen]}><Text>{label}</Text></Pressable>
}
export function Cards({account,action,onAdd,onPause,busy}){
  const original={id:account.card,title:'Moje karta',scheme:'Visa',shade:'graphite',frozen:account.frozen};
  const cards=[original,...Object.values(account.cards||{}).sort((a,b)=>a.created.localeCompare(b.created))];
  const [selected,select]=useState(account.card),[adding,showForm]=useState(false);
  const [scheme,setScheme]=useState('Visa'),[shade,setShade]=useState('ocean'),[title,setTitle]=useState('');
  const pending=useRef(null);
  const current=cards.find(c=>c.id===selected)||original;
  const draft={scheme,shade,title:title.trim(),id:'SIM-••••'};
  async function submit(){
    if(!draft.title)throw Error('Zadej název karty.');
    const key=JSON.stringify([scheme,shade,draft.title]);
    if(pending.current?.key!==key)pending.current={key,token:randomUUID()};
    const token=pending.current.token;
    await onAdd(draft,token);
    select('SIM-'+token);showForm(false);pending.current=null;setTitle('');
  }
  return <View style={s.stack}>
    {!adding&&cards.length>1&&<View style={s.options}>{cards.map(c=><Choice key={c.id} label={c.title+' · '+c.id.slice(-4)} disabled={busy} active={c.id===current.id} press={()=>select(c.id)}/>)}</View>}
    <Face card={adding?draft:current} owner={account.name}/>
    {adding?<View style={s.panel}>
      <Text style={s.heading}>Nová virtuální karta</Text>
      <Text>Název karty</Text><TextInput style={s.input} editable={!busy} accessibilityLabel="Název karty" maxLength={32} placeholder="Např. Na výlety" value={title} onChangeText={setTitle}/>
      <Text>Typ karty</Text><View style={s.options}>{['Visa','Mastercard'].map(value=><Choice key={value} label={value} active={scheme===value} disabled={busy} press={()=>setScheme(value)}/>)}</View>
      <Text>Barva karty</Text><View style={s.options}>{Object.entries(finishes).map(([id,f])=><Choice key={id} label={f.label} active={shade===id} disabled={busy} press={()=>setShade(id)}/>)}</View>
      {action('Vytvořit kartu',submit)}{action('Zpět',()=>showForm(false),true)}
    </View>:<><View style={s.panel}><View style={s.line}><Text style={[s.heading,{flex:1}]}>{current.title}</Text><Text>{current.frozen?'Pozastavená':'Aktivní'}</Text></View><Text selectable>{current.id}</Text>{action(current.frozen?'Aktivovat kartu':'Pozastavit kartu',()=>onPause(current),true)}</View>{action('+  Přidat kartu',()=>showForm(true))}</>}
  </View>
}
const s=StyleSheet.create({
 stack:{gap:14},face:{minHeight:193,padding:21,borderRadius:18,overflow:'hidden',justifyContent:'space-between',gap:12},
 arc:{position:'absolute',height:290,width:210,borderRadius:105,borderWidth:1,transform:[{rotate:'36deg'}],opacity:.28},
 line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},brand:{color:'white',fontWeight:'900',fontSize:20,letterSpacing:2},micro:{color:'white',fontSize:10,letterSpacing:1,fontWeight:'600'},
 chip:{width:39,height:29,backgroundColor:'#e9cd8d',borderRadius:7,borderWidth:1,borderColor:'#9d8550',justifyContent:'space-evenly'},contact:{height:1,backgroundColor:'#9d8550'},number:{fontFamily:'monospace',fontSize:22,color:'white'},holder:{flex:1,fontSize:13,color:'white',letterSpacing:1},visa:{color:'white',fontWeight:'900',fontStyle:'italic',fontSize:25},disc:{width:27,height:27,borderRadius:14},
 panel:{backgroundColor:'white',padding:18,gap:12,borderRadius:18},heading:{fontWeight:'700',fontSize:20},options:{flexDirection:'row',flexWrap:'wrap',gap:7},choice:{borderWidth:1,borderColor:'#d8d6ca',backgroundColor:'white',borderRadius:12,padding:11},chosen:{backgroundColor:'#fff19b',borderColor:'#b09a11'},input:{padding:12,borderRadius:12,borderWidth:1,borderColor:'#d8d6ca',color:'#242520'}
});
