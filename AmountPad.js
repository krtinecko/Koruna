import React,{useState} from 'react';
import {Keyboard,Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePalette} from './theme';

const keys=[['1','2','3'],['4','5','6'],['7','8','9'],[',','0','⌫']];

export function enterDigit(value,key){
  if(key==='⌫')return value.slice(0,-1);
  if(key===',')return value.includes(',')?value:(value||'0')+',';
  const next=(value+key).replace(/^0+(?=\d)/,'');
  return /^\d{1,8}(,\d{0,2})?$/.test(next)?next:value;
}

function groupAmount(value){
  const [whole,fraction]=value.split(',');
  return (whole||'0').replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(fraction===undefined?'':','+fraction);
}

function DigitGrid({onKey}){
  const p=usePalette();
  return <View style={s.keys}>
    {keys.map(row=><View key={row[0]} style={s.row}>{row.map(key=>
      <Pressable accessibilityRole="button" accessibilityLabel={key==='⌫'?'Smazat číslici':key===','?'Desetinná čárka':key}
        key={key} style={({pressed})=>[s.key,{backgroundColor:pressed?p.line:p.raised}]} onPress={()=>onKey(key)}>
        <Text style={[s.keyText,{color:p.ink}]}>{key}</Text>
      </Pressable>)}
    </View>)}
  </View>;
}

function AmountDisplay({value,label,available}){
  const p=usePalette();
  return <View style={s.display}>
    <Text style={[s.caption,{color:p.muted}]}>{label}</Text>
    <Text adjustsFontSizeToFit numberOfLines={1} style={[s.amount,{color:p.ink}]}>{groupAmount(value||'0,00')} Kč</Text>
    {available&&<Text style={[s.caption,{color:p.muted}]}>K dispozici {available}</Text>}
  </View>;
}

export function PaymentAmount({value,setValue,available}){
  return <View style={s.keys}>
    <AmountDisplay value={value} label="Částka platby" available={available}/>
    <DigitGrid onKey={key=>setValue(value=>enterDigit(value,key))}/>
  </View>;
}

export function AmountPad({label,value,onChangeText}){
  const p=usePalette(),[open,setOpen]=useState(false),[draft,setDraft]=useState('');
  function close(){setOpen(false)}
  function submit(){onChangeText(draft.replace(/,$/,''));close();}
  return <View style={{gap:6}}>
    <Text style={{color:p.ink}}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label+', '+(value||'0')+' Kč'}
      style={[s.field,{borderColor:p.line}]} onPress={()=>{Keyboard.dismiss();setDraft(value);setOpen(true);}}>
      <Text style={{color:p.ink,fontSize:18,fontWeight:'600'}}>{groupAmount(value||'0,00')} Kč</Text>
      <Text style={{color:p.ink,fontSize:25}}>›</Text>
    </Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{flex:1,backgroundColor:p.page}}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Pressable accessibilityRole="button" onPress={close} style={[s.back,{backgroundColor:p.raised}]}>
            <Text style={{color:p.ink,fontWeight:'700'}}>‹  Zpět</Text>
          </Pressable>
          <AmountDisplay value={draft} label={label}/>
          <View style={s.padPanel}>
            <DigitGrid onKey={key=>setDraft(value=>enterDigit(value,key))}/>
            <Pressable accessibilityRole="button" disabled={!draft} onPress={submit}
              style={({pressed})=>[s.confirm,{backgroundColor:p.accent},(!draft||pressed)&&{opacity:.55}]}>
              <Text style={{fontWeight:'800',color:p.onAccent}}>Použít částku →</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const s=StyleSheet.create({
  field:{borderWidth:1,padding:12,borderRadius:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  scroll:{flexGrow:1,padding:18},
  back:{alignSelf:'flex-start',paddingHorizontal:13,minHeight:44,borderRadius:13,justifyContent:'center'},
  display:{alignItems:'center',justifyContent:'center',minHeight:139,paddingVertical:14,gap:6},
  caption:{fontSize:13,fontWeight:'600'},
  amount:{alignSelf:'stretch',textAlign:'center',fontSize:45,fontWeight:'700',fontVariant:['tabular-nums'],letterSpacing:-1.7},
  padPanel:{marginTop:'auto',gap:12},
  confirm:{borderRadius:16,minHeight:51,alignItems:'center',justifyContent:'center'},
  keys:{gap:8},row:{flexDirection:'row',gap:8},
  key:{flex:1,minHeight:49,borderRadius:17,alignItems:'center',justifyContent:'center'},
  keyText:{fontSize:22,fontWeight:'600',fontVariant:['tabular-nums']}
});
