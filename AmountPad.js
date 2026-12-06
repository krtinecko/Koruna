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

function groupAmount(value){
  const [whole,fraction]=value.split(',');
  return (whole||'0').replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(fraction===undefined?'':','+fraction);
}

const keys=[['1','2','3'],['4','5','6'],['7','8','9'],[',','0','⌫']];

export function AmountPad({label,value,onChangeText}){
  const dark=useDark(),[open,setOpen]=useState(false),[draft,setDraft]=useState('');
  const page=dark?'#17181a':'#faf9f5';
  const ink={color:dark?'#f4f3ed':'#242520'};
  const muted=dark?'#bbbcb8':'#626156';
  const keySurface=dark?'#303238':'#ffffff';
  const keyPressed=dark?'#45423a':'#fff1a0';
  const display=dark?'#29271e':'#fff2a5';
  const shown=groupAmount(draft);
  function close(){setOpen(false)}
  function submit(){
    onChangeText(draft.replace(/,$/,''));
    close();
  }
  return <View style={{gap:6}}>
    <Text style={ink}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label+', '+(value||'0')+' Kč'}
      style={[s.field,{borderColor:dark?'#676960':'#c6c7bd'}]} onPress={()=>{
        Keyboard.dismiss();setDraft('');setOpen(true);
      }}>
      <Text style={[ink,{fontSize:18,fontWeight:'600'}]}>{value?groupAmount(value):'0,00'} Kč</Text>
      <Text style={[ink,s.chevron]}>›</Text>
    </Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{flex:1,backgroundColor:page}}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={[s.display,{backgroundColor:display}]}>
            <View style={s.top}>
              <Pressable accessibilityLabel="Zpět" accessibilityRole="button" onPress={close}
                style={[s.back,{backgroundColor:dark?'#ffffff14':'#ffffff9e'}]}>
                <Text style={[ink,s.chevron]}>‹</Text>
              </Pressable>
              <Text style={[s.label,ink]}>{label}</Text>
              <View style={[s.currency,{backgroundColor:dark?'#ffffff14':'#ffffff9e'}]}><Text style={ink}>CZK</Text></View>
            </View>
            <Text style={[s.caption,{color:muted}]}>Zadej částku</Text>
            <Text adjustsFontSizeToFit numberOfLines={1} style={[s.amount,ink]}>{shown} Kč</Text>
          </View>
          <View style={[s.padPanel,{backgroundColor:dark?'#222428':'#efeee9'}]}>
            <Pressable accessibilityRole="button" disabled={!draft} onPress={submit}
              style={({pressed})=>[s.confirm,(!draft||pressed)&&{opacity:0.55}]}>
              <Text style={s.confirmText}>Pokračovat</Text><Text style={s.confirmText}>→</Text>
            </Pressable>
            <View style={s.keys}>
              {keys.map(row=><View key={row[0]} style={s.row}>{row.map(key=>
                <Pressable accessibilityRole="button" accessibilityLabel={key==='⌫'?'Smazat číslici':key===','?'Desetinná čárka':key}
                  key={key} style={({pressed})=>[s.key,{backgroundColor:pressed?keyPressed:keySurface}]}
                  onPress={()=>setDraft(v=>enterDigit(v,key))}>
                  <Text style={[s.keyText,ink]}>{key}</Text>
                </Pressable>
              )}</View>)}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const s=StyleSheet.create({
  field:{borderWidth:1,padding:14,borderRadius:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  chevron:{fontSize:27,lineHeight:30,fontWeight:'500'},
  scroll:{flexGrow:1},
  display:{padding:20,paddingBottom:28,borderBottomLeftRadius:26,borderBottomRightRadius:26,gap:12},
  top:{flexDirection:'row',alignItems:'center',gap:10},
  back:{width:44,height:44,borderRadius:14,justifyContent:'center',alignItems:'center'},
  label:{fontSize:16,fontWeight:'700',flex:1},
  currency:{borderRadius:12,paddingVertical:8,paddingHorizontal:12},
  caption:{fontSize:14,marginTop:16,fontWeight:'500'},
  amount:{fontSize:45,fontWeight:'800',fontVariant:['tabular-nums'],letterSpacing:-1.5},
  padPanel:{marginTop:'auto',borderTopLeftRadius:26,borderTopRightRadius:26,padding:16,gap:14},
  confirm:{backgroundColor:'#ffe500',borderRadius:18,minHeight:56,paddingHorizontal:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  confirmText:{fontSize:16,fontWeight:'800',color:'#24241f'},
  keys:{gap:8},
  row:{flexDirection:'row',gap:8},
  key:{flex:1,minHeight:58,borderRadius:15,alignItems:'center',justifyContent:'center'},
  keyText:{fontSize:25,fontWeight:'600',fontVariant:['tabular-nums']}
});
