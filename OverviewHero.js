import React,{useEffect,useRef,useState} from 'react';
import {AppState,Image,Pressable,StyleSheet,Text,View} from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import {money} from './bank.mjs';
import {fetchCnbRates,validRates} from './exchangeRates.mjs';

const rateCacheKey='koruna.cnb-rates.v1';
const rateFormat=new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2});
const background=require('./assets/overview-gradient.png');

function rateText(value){
  return Number.isFinite(value)?rateFormat.format(value)+' Kč':'—';
}

export function OverviewHero({balance,onPayment}){
  const [rates,setRates]=useState(null);
  const [status,setStatus]=useState('loading');
  const requestId=useRef(0);
  async function refreshRates(){
    const id=++requestId.current;
    setStatus('loading');
    try{
      const next=await fetchCnbRates();
      if(requestId.current!==id)return;
      setRates(next);
      setStatus('ready');
      Storage.setItem(rateCacheKey,JSON.stringify(next)).catch(()=>{});
    }catch{
      if(requestId.current===id)setStatus('offline');
    }
  }
  useEffect(()=>{
    let mounted=true;
    async function load(){
      try{
        const raw=await Storage.getItem(rateCacheKey);
        if(raw&&mounted&&requestId.current===0){
          const stored=JSON.parse(raw);
          if(validRates(stored))setRates(stored);
        }
      }catch{}
      if(mounted&&requestId.current===0)refreshRates();
    }
    load();
    const sub=AppState.addEventListener('change',state=>{
      if(state==='active')refreshRates();
    });
    return ()=>{mounted=false;requestId.current++;sub.remove()};
  },[]);

  const statusLabel=status==='loading'?'Aktualizace…':status==='offline'?(rates?'Poslední uložené kurzy':'Kurzy nedostupné'):'Referenční kurzy';
  return <View style={s.hero}>
    <Image source={background} resizeMode="stretch" style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]} accessibilityIgnoresInvertColors/>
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
      <View style={s.accountHeader}><Text style={s.accountLabel}>Běžný účet</Text><Text style={s.pill}>CZK</Text></View>
      <Text adjustsFontSizeToFit numberOfLines={1} style={s.balance}>{money(balance)}</Text>
      <Text style={s.accountHint}>Disponibilní virtuální zůstatek</Text>
    </View>
    <Pressable accessibilityRole="button" onPress={onPayment} style={({pressed})=>[s.pay,pressed&&{opacity:0.8}]}>
      <Text style={s.payText}>↗  Nová platba</Text>
    </Pressable>
  </View>;
}

const s=StyleSheet.create({
  hero:{marginHorizontal:-20,marginTop:-12,paddingHorizontal:22,paddingTop:22,paddingBottom:22,gap:21,overflow:'hidden',borderTopLeftRadius:22,borderTopRightRadius:22},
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
