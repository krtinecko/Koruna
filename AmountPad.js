import React,{useState} from 'react';
import {Modal,Pressable,Text,View,ScrollView,StyleSheet,Keyboard} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useDark} from './theme';

export function enterDigit(value,key){
  if(key==='⌫')return value.slice(0,-1);
  if(key===',')return value.includes(',')?value:(value||'0')+',';
  const next=(value+key).replace(/^0+(?=\d)/,'');
  return /^\d{1,8}(,\d{0,2})?$/.test(next)?next:value;
}
export function AmountPad({label,value,onChangeText}){
  const dark=useDark(),[open,setOpen]=useState(false),[draft,setDraft]=useState('');
  const ink={color:dark?'#f4f3ed':'#242520'};
  const [whole,fraction]=draft.split(',');
  const shown=(whole||'0').replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(fraction===undefined?'':','+fraction);
  return <View style={{gap:6}}><Text style={ink}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label+', '+(value||'0')+' Kč'} style={[s.field,{borderColor:dark?'#676960':'#c6c7bd'}]} onPress={()=>{Keyboard.dismiss();setDraft('');setOpen(true)}}>
      <Text style={[ink,{fontSize:18}]}>{value||'0,00'} Kč   ›</Text></Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={()=>setOpen(false)}>
      <SafeAreaView style={{flex:1,backgroundColor:dark?'#17181a':'#faf9f5'}}><ScrollView contentContainerStyle={{flexGrow:1}}>
        <View style={s.display}><View style={s.top}><Pressable accessibilityLabel="Zpět" accessibilityRole="button" onPress={()=>setOpen(false)} style={s.back}><Text style={{color:'white',fontSize:24}}>‹</Text></Pressable><Text style={s.label}>{label}</Text></View>
          <Text adjustsFontSizeToFit numberOfLines={1} style={s.amount}>{shown} Kč</Text></View>
        <View style={s.keys}>{[['1','2','3'],['4','5','6'],['7','8','9'],[',','0','⌫']].map(row=><View key={row[0]} style={s.row}>{row.map(key=><Pressable accessibilityRole="button" accessibilityLabel={key==='⌫'?'Smazat číslici':key} key={key} style={s.key} onPress={()=>setDraft(v=>enterDigit(v,key))}><Text style={[ink,{fontSize:25}]}>{key}</Text></Pressable>)}</View>)}</View>
        <Pressable accessibilityRole="button" disabled={!draft} style={[s.confirm,!draft&&{opacity:.5}]} onPress={()=>{onChangeText(draft.replace(/,$/,''));setOpen(false)}}><Text style={{fontWeight:'700',color:'#26251e'}}>Pokračovat</Text></Pressable>
      </ScrollView></SafeAreaView>
    </Modal></View>
}
const s=StyleSheet.create({field:{borderWidth:1,padding:14,borderRadius:12},display:{backgroundColor:'#202124',padding:18,minHeight:170,borderBottomLeftRadius:24,borderBottomRightRadius:24},top:{flexDirection:'row',alignItems:'center',gap:12},back:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'},label:{color:'white',fontWeight:'600',flex:1},amount:{fontSize:40,letterSpacing:-1,color:'white',textAlign:'center',marginVertical:25},keys:{flexGrow:1,justifyContent:'center',paddingHorizontal:18,paddingVertical:14,gap:10},row:{flexDirection:'row',justifyContent:'space-evenly'},key:{width:62,height:62,borderRadius:31,borderWidth:1.5,borderColor:'#d9b500',alignItems:'center',justifyContent:'center'},confirm:{margin:18,backgroundColor:'#ffe500',borderRadius:13,minHeight:50,justifyContent:'center',alignItems:'center'}});
