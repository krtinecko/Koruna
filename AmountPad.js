import React,{useState} from 'react';
import {Keyboard,Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePalette} from './theme';
import {ScreenGlow} from './ScreenGlow';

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
  return <View style={[s.keypad,{borderColor:p.line}]}>
    <ScreenGlow variant="keypad"/>
    {keys.map(row=><View key={row[0]} style={s.row}>{row.map(key=>
      <Pressable accessibilityRole="button" accessibilityLabel={key==='⌫'?'Smazat číslici':key===','?'Desetinná čárka':key}
        key={key} style={({pressed})=>[s.key,{backgroundColor:pressed?p.accent:p.raised+'cc',borderColor:p.line}]}
        android_ripple={{color:'#94bfff72'}} onPress={()=>onKey(key)}>
        {({pressed})=><Text style={[s.keyText,{color:pressed?p.onAccent:p.ink}]}>{key}</Text>}
      </Pressable>)}
    </View>)}
  </View>;
}

function AmountDisplay({value,label,available}){
  const p=usePalette();
  return <View style={s.display}>
    <Text style={[s.caption,{color:p.muted}]}>{label}</Text>
    <View style={s.amountLine}>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.amount,{color:p.ink}]}>{groupAmount(value||'0,00')}</Text>
      <Text numberOfLines={1} style={[s.unit,{color:p.muted}]}>Kč</Text>
    </View>
    {available&&<Text style={[s.caption,{color:p.muted}]}>K dispozici {available}</Text>}
  </View>;
}

export function PaymentAmount({value,setValue,available}){
  return <View style={s.entry}>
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
    <Modal visible={open} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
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
  display:{alignItems:'center',justifyContent:'center',minHeight:117,paddingVertical:8,gap:4},
  caption:{fontSize:13,fontWeight:'600'},
  amountLine:{alignSelf:'stretch',flexDirection:'row',alignItems:'baseline',justifyContent:'center',gap:8},
  amount:{flexShrink:1,fontSize:51,fontWeight:'700',fontVariant:['tabular-nums'],letterSpacing:-2.1},
  unit:{minWidth:28,flexShrink:0,fontSize:19,fontWeight:'700'},
  padPanel:{marginTop:'auto',gap:12},
  confirm:{borderRadius:26,minHeight:51,alignItems:'center',justifyContent:'center'},
  entry:{gap:9},
  keypad:{gap:6,borderRadius:24,borderWidth:1,padding:7,overflow:'hidden'},
  row:{flexDirection:'row',gap:7},
  key:{flex:1,minHeight:45,borderRadius:24,borderWidth:StyleSheet.hairlineWidth,alignItems:'center',justifyContent:'center',overflow:'hidden'},
  keyText:{fontSize:22,fontWeight:'700',fontVariant:['tabular-nums']}
});
