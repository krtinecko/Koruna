import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {useCurrency} from './DisplayCurrency';
import {maskedCardNumber} from './cardNumber.mjs';
import {usePalette} from './theme';

export function OverviewHero({balance,card,onPayment,onRecipients,onCards}){
  const {currency,format}=useCurrency();
  const p=usePalette();
  return <View style={s.wrap}>
    <Pressable onPress={onCards} accessibilityRole="button" accessibilityLabel="Otevřít virtuální karty"
      style={({pressed})=>[s.card,pressed&&s.pressed]}>
      <View pointerEvents="none" accessible={false} style={s.disk}/>
      <View pointerEvents="none" accessible={false} style={s.orbit}/>
      <View style={s.cardRow}>
        <Text style={s.brand}>KORUNA</Text><Text style={s.badge}>VIRTUÁLNÍ</Text>
      </View>
      <View style={s.cardRow}>
        <View style={s.cardInfo}>
          <Text style={s.cardTitle} numberOfLines={1}>{card?.title||'Přidat kartu'}</Text>
          {card&&<Text style={s.cardNumber}>{maskedCardNumber(card).split(' ').slice(-2).join(' ')}</Text>}
        </View>
        <Text style={s.cardArrow}>↗</Text>
      </View>
    </Pressable>
    <View style={s.balanceBlock}>
      <Text style={[s.label,{color:p.muted}]}>Disponibilní zůstatek · {currency}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.balance,{color:p.ink}]}>{format(balance)}</Text>
    </View>
    <View style={s.actions}>
      <Pressable onPress={onPayment} accessibilityRole="button" style={({pressed})=>[s.action,{backgroundColor:p.accent},pressed&&s.pressed]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[s.actionText,{color:p.onAccent}]}>↗  Poslat platbu</Text>
      </Pressable>
      <Pressable onPress={onRecipients} accessibilityRole="button" style={({pressed})=>[s.action,{backgroundColor:p.raised},pressed&&s.pressed]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[s.actionText,{color:p.ink}]}>◎  Příjemci</Text>
      </Pressable>
    </View>
  </View>;
}

const s=StyleSheet.create({
  wrap:{gap:20},
  card:{minHeight:153,borderRadius:25,backgroundColor:'#303b89',borderColor:'#6f80c9',borderWidth:1,padding:19,justifyContent:'space-between',overflow:'hidden',gap:24},
  disk:{position:'absolute',width:238,height:238,borderRadius:119,backgroundColor:'#536ac0',right:-63,top:-118},
  orbit:{position:'absolute',width:225,height:225,borderRadius:113,borderWidth:27,borderColor:'#9eaff33d',right:-91,top:-76},
  cardRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:9},
  cardInfo:{flex:1,gap:4},
  brand:{color:'#fff',fontSize:15,fontWeight:'900',letterSpacing:2.4},
  badge:{color:'#fff',backgroundColor:'#1d275f',borderRadius:20,overflow:'hidden',paddingHorizontal:10,paddingVertical:5,fontSize:10,fontWeight:'800',letterSpacing:1},
  cardTitle:{color:'#fff',fontSize:19,fontWeight:'700'},
  cardNumber:{color:'#e4e9ff',fontSize:13,letterSpacing:1.5,fontVariant:['tabular-nums']},
  cardArrow:{color:'#fff',backgroundColor:'#253270',borderRadius:21,overflow:'hidden',fontSize:20,textAlign:'center',width:41,lineHeight:41},
  balanceBlock:{gap:6},
  label:{fontSize:13,fontWeight:'600'},
  balance:{fontSize:43,fontWeight:'700',letterSpacing:-2,fontVariant:['tabular-nums']},
  actions:{flexDirection:'row',gap:9},
  action:{flex:1,minHeight:50,borderRadius:17,justifyContent:'center',alignItems:'center',paddingHorizontal:9},
  actionText:{fontSize:14,fontWeight:'800'},
  pressed:{opacity:.76}
});
