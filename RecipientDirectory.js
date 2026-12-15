import React,{useState} from 'react';
import {Image,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {demoPeople,normalizedText} from './demoPayments.mjs';
import {usePalette} from './theme';

const merchants=[
  ['kaufland','Kaufland',require('./assets/merchants/kaufland.png')],
  ['lidl','Lidl',require('./assets/merchants/lidl.cz.png')],
  ['albert','Albert',require('./assets/merchants/albert.cz.png')],
  ['tesco','Tesco',require('./assets/merchants/itesco.cz.png')],
  ['penny','Penny',require('./assets/merchants/penny.de.png')],
  ['globus','Globus',require('./assets/merchants/globus.cz.png')],
  ['makro','Makro',require('./assets/merchants/makro.cz.png')],
  ['rohlik','Rohlík.cz',require('./assets/merchants/rohlik.cz.png')],
  ['kosik','Košík.cz',require('./assets/merchants/kosik.cz.png')],
  ['alza','Alza',require('./assets/merchants/www.alza.cz.png')],
  ['datart','Datart',require('./assets/merchants/datart.cz.png')],
  ['dm','dm drogerie',require('./assets/merchants/dm.cz.png')],
  ['rossmann','Rossmann',require('./assets/merchants/rossmann.cz.png')],
  ['ikea','IKEA',require('./assets/merchants/ikea.com.png')],
  ['decathlon','Decathlon',require('./assets/merchants/decathlon.cz.png')],
  ['mcdonalds','McDonald’s',require('./assets/merchants/mcdonalds.cz.png')],
  ['kfc','KFC',require('./assets/merchants/kfc.cz.png')],
  ['starbucks','Starbucks',require('./assets/merchants/starbucks.cz.png')],
  ['regiojet','RegioJet',require('./assets/merchants/regiojet.cz.png')],
  ['zasilkovna','Zásilkovna',require('./assets/merchants/zasilkovna.cz.png')],
  ['spotify','Spotify',require('./assets/merchants/spotify.com.png')],
  ['netflix','Netflix',require('./assets/merchants/netflix.com.png')]
].map(([id,name,icon])=>({id,name,icon,kind:'merchant'}));

export function RecipientMark({recipient,size=43}){
  const p=usePalette();
  const logo=recipient.kind==='merchant'&&merchants.find(item=>item.id===recipient.id)?.icon;
  const tint=recipient.kind==='person'&&demoPeople.find(person=>person.id===recipient.id)?.color;
  const initials=recipient.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
  return <View style={[s.mark,{width:size,height:size,borderRadius:size*.38,backgroundColor:logo?'#fff':tint||p.raised}]}>
    {logo?<Image source={logo} resizeMode="contain" style={{width:size*.66,height:size*.66}}/>
      :<Text style={[s.initials,{color:tint?'#202749':p.ink,fontSize:size*.32}]}>{initials}</Text>}
  </View>;
}

function Search({label,placeholder,value,onChangeText,maxLength}){
  const p=usePalette();
  return <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={p.muted} value={value}
    onChangeText={onChangeText} maxLength={maxLength} autoCorrect={false} style={[s.input,{color:p.ink,backgroundColor:p.surface,borderColor:p.line}]}/>;
}

export function Recipients({otherAccount,onSelect,onManual}){
  const p=usePalette(),[query,setQuery]=useState('');
  const filter=normalizedText(query);
  const results=demoPeople.filter(person=>normalizedText(person.name+' '+person.city).includes(filter));
  return <>
    <Text style={[s.hint,{color:p.muted}]}>Fiktivní příjemci z Česka</Text>
    {!filter&&<View style={s.grid}>{demoPeople.slice(0,6).map(person=><Pressable key={person.id}
      accessibilityRole="button" accessibilityLabel={'Vybrat '+person.name} onPress={()=>onSelect(person)}
      style={({pressed})=>[s.person,{backgroundColor:p.surface,borderColor:p.line},pressed&&s.pressed]}>
      <RecipientMark recipient={person} size={49}/>
      <Text numberOfLines={1} style={[s.name,{color:p.ink}]}>{person.name.split(' ')[0]}</Text>
      <Text numberOfLines={1} style={[s.hint,{color:p.muted}]}>{person.city}</Text>
    </Pressable>)}</View>}
    <Search label="Hledat příjemce" placeholder="Hledat jméno nebo město" value={query} onChangeText={setQuery}/>
    <View style={[s.list,{backgroundColor:p.surface,borderColor:p.line}]}>
      {results.map((person,index)=><Pressable key={person.id} accessibilityRole="button" onPress={()=>onSelect(person)}
        style={({pressed})=>[s.personRow,index>0&&{borderTopWidth:StyleSheet.hairlineWidth,borderColor:p.line},pressed&&s.pressed]}>
        <RecipientMark recipient={person}/>
        <View style={{flex:1}}><Text style={[s.name,{color:p.ink}]}>{person.name}</Text><Text style={[s.hint,{color:p.muted}]}>{person.city}</Text></View>
        <Text style={[s.chevron,{color:p.muted}]}>›</Text>
      </Pressable>)}
      {!results.length&&<Text style={[s.empty,{color:p.muted}]}>Žádný příjemce neodpovídá hledání.</Text>}
    </View>
    {otherAccount&&<Pressable accessibilityRole="button" onPress={()=>onManual(otherAccount)} style={[s.link,{backgroundColor:p.raised}]}>
      <Text style={[s.name,{color:p.ink}]}>Poslat na demo účet @{otherAccount}</Text>
    </Pressable>}
    <Pressable accessibilityRole="button" onPress={()=>onManual('')} style={[s.link,{backgroundColor:p.raised}]}>
      <Text style={[s.name,{color:p.ink}]}>Zadat přezdívku účtu →</Text>
    </Pressable>
  </>;
}

export function MerchantPayments({onSelect}){
  const p=usePalette(),[query,setQuery]=useState(''),[name,setName]=useState(''),[selected,setSelected]=useState(null);
  const shown=merchants.filter(item=>normalizedText(item.name).includes(normalizedText(query)));
  const title=name.trim()||selected?.name;
  return <>
    <Text style={[s.hint,{color:p.muted}]}>Vyber logo obchodu nebo napiš vlastní název. Částka se odečte jen z virtuálního zůstatku.</Text>
    <Search label="Vlastní název příjemce" placeholder="Vlastní název (nepovinné s logem)" value={name} onChangeText={setName} maxLength={48}/>
    <Search label="Hledat logo" placeholder="Hledat logo obchodu" value={query} onChangeText={setQuery}/>
    <View style={s.grid}>{shown.map(item=>{
      const active=selected?.id===item.id;
      return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:active}} onPress={()=>setSelected(active?null:item)}
        style={[s.person,{backgroundColor:active?p.raised:p.surface,borderColor:active?p.accent:p.line}]}>
        <RecipientMark recipient={item}/><Text numberOfLines={1} adjustsFontSizeToFit style={[s.name,{color:p.ink}]}>{item.name}</Text>
      </Pressable>;
    })}</View>
    {!shown.length&&<Text style={[s.hint,{color:p.muted}]}>Žádné logo neodpovídá hledání.</Text>}
    <Pressable accessibilityRole="button" disabled={!title} accessibilityState={{disabled:!title}}
      onPress={()=>onSelect({id:selected?.id||'custom',kind:'merchant',name:title})}
      style={[s.link,{backgroundColor:p.accent},!title&&s.pressed]}>
      <Text style={[s.name,{color:p.onAccent}]}>Zadat částku{title?' pro '+title:''} →</Text>
    </Pressable>
  </>;
}

const s=StyleSheet.create({
  mark:{justifyContent:'center',alignItems:'center',overflow:'hidden'},
  initials:{fontWeight:'900',letterSpacing:.2},
  grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:8},
  person:{width:'32%',minHeight:83,alignItems:'center',justifyContent:'center',gap:6,padding:8,borderRadius:17,borderWidth:1},
  list:{borderRadius:22,borderWidth:1,paddingHorizontal:13},
  personRow:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:9,minHeight:61},
  name:{fontSize:14,fontWeight:'700'},
  hint:{fontSize:13,lineHeight:19},
  chevron:{fontSize:23,paddingHorizontal:4},
  empty:{paddingVertical:16,fontSize:14},
  input:{minHeight:48,paddingHorizontal:14,borderRadius:14,borderWidth:1,fontSize:15},
  link:{minHeight:48,padding:13,borderRadius:14,justifyContent:'center',alignItems:'center'},
  pressed:{opacity:.64}
});
