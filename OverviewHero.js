import React,{useState} from 'react';
import {Image,Pressable,StyleSheet,Text,View} from 'react-native';
import {money} from './bank.mjs';
import {useCurrency} from './DisplayCurrency';

const rateFormat=new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2});
const background=require('./assets/overview-gradient.png');

function rateText(value){
  return Number.isFinite(value)?rateFormat.format(value)+' Kč':'—';
}

export function OverviewHero({balance,onPayment}){
  const {rates,status,refreshRates,currency,preference,format,notice}=useCurrency();
  const [size,setSize]=useState(null);
  function measure(event){
    const {width,height}=event.nativeEvent.layout;
    if(width>0&&height>0)setSize(previous=>
      previous?.width===width&&previous?.height===height?previous:{width,height});
  }

  const statusLabel=status==='loading'?'Aktualizace…':status==='offline'?(rates?'Poslední uložené kurzy':'Kurzy nedostupné'):'Referenční kurzy';
  return <View style={[s.hero,!size&&{backgroundColor:'#18191e'}]} onLayout={measure}>
    {size&&<Image pointerEvents="none" source={background} resizeMode="stretch"
      style={[s.background,size]} accessibilityIgnoresInvertColors/>}
    <View style={s.content}>
      <View style={s.rates}>
        <View style={s.rateHeader}>
          <Text style={s.rateTitle}>Kurzy ČNB{rates?' · '+rates.date:''}</Text>
          <Pressable disabled={status==='loading'} onPress={refreshRates} accessibilityRole="button" accessibilityLabel="Obnovit kurzy" hitSlop={8}>
            <Text style={s.refresh}>↻</Text>
          </Pressable>
        </View>
        <View style={s.rateRow}>
          {[['EUR','🇪🇺'],['USD','🇺🇸']].map(([code,flag])=><View style={s.rate} key={code}>
            <Text style={s.flag} accessibilityElementsHidden>{flag}</Text>
            <View style={{flex:1,gap:3}}>
              <Text style={s.currency}>1 {code}</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={s.rateValue}>{rateText(rates?.[code])}</Text>
            </View>
          </View>)}
        </View>
        <Text style={s.rateHint}>{statusLabel}</Text>
      </View>
      <View style={s.account}>
        <View style={s.accountHeader}><Text style={s.accountLabel}>Běžný účet</Text><Text style={s.pill}>{currency}</Text></View>
        <Text adjustsFontSizeToFit numberOfLines={1} style={s.balance}>{format(balance)}</Text>
        <Text style={s.accountHint}>Disponibilní virtuální zůstatek</Text>
        {preference!=='CZK'&&<View style={{gap:3}}>
          {currency!=='CZK'&&<Text style={s.accountHint}>{money(balance)} · původní zůstatek</Text>}
          <Text style={s.accountHint}>{notice}</Text>
        </View>}
      </View>
      <Pressable accessibilityRole="button" onPress={onPayment} style={({pressed})=>[s.pay,pressed&&{opacity:0.8}]}>
        <Text style={s.payText}>↗  Nová platba</Text>
      </Pressable>
    </View>
  </View>;
}

const s=StyleSheet.create({
  hero:{marginHorizontal:-20,marginTop:-12,overflow:'hidden',borderTopLeftRadius:22,borderTopRightRadius:22},
  background:{position:'absolute',top:0,left:0},
  content:{paddingHorizontal:22,paddingTop:22,paddingBottom:22,gap:21},
  rates:{gap:9},
  rateHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  rateTitle:{color:'#e5e5e1',fontSize:12,fontWeight:'700'},
  refresh:{color:'#ffe500',fontSize:23,lineHeight:25},
  rateRow:{flexDirection:'row',gap:10},
  rate:{flex:1,backgroundColor:'#ffffff10',borderWidth:1,borderColor:'#ffffff24',borderRadius:14,padding:12,flexDirection:'row',alignItems:'center',gap:8},
  flag:{fontSize:24},
  currency:{color:'#d0d0d0',fontSize:11,fontWeight:'700'},
  rateValue:{color:'#ffffff',fontSize:20,fontWeight:'700',fontVariant:['tabular-nums']},
  rateHint:{color:'#c0c0bd',fontSize:11},
  account:{gap:9},
  accountHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  accountLabel:{color:'#eeeae1',fontSize:14,fontWeight:'600'},
  pill:{backgroundColor:'#ffffff16',paddingHorizontal:10,paddingVertical:4,borderRadius:10,color:'#eeeeea',fontSize:12},
  balance:{color:'#fff',fontSize:43,fontWeight:'800',fontVariant:['tabular-nums'],letterSpacing:-1.5},
  accountHint:{color:'#e7e0cd',fontSize:13},
  pay:{minHeight:51,borderRadius:15,backgroundColor:'#ffe500',justifyContent:'center',alignItems:'center',marginTop:1},
  payText:{color:'#242421',fontSize:16,fontWeight:'800'}
});
