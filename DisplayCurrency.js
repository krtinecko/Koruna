import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import {availableCurrency,displayMoney,fetchCnbRates,validRates} from './exchangeRates.mjs';

const rateCacheKey='koruna.cnb-rates.v1';
const CurrencyContext=createContext(null);

export function CurrencyProvider({preference,setPreference,children}){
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
    const initialRequest=requestId.current;
    async function load(){
      try{
        const raw=await Storage.getItem(rateCacheKey);
        if(raw&&mounted){
          const stored=JSON.parse(raw);
          if(validRates(stored))setRates(current=>current||stored);
        }
      }catch{}
      if(mounted&&requestId.current===initialRequest)refreshRates();
    }
    load();
    const sub=AppState.addEventListener('change',state=>{
      if(state==='active')refreshRates();
    });
    return ()=>{mounted=false;requestId.current++;sub.remove()};
  },[]);

  const currency=availableCurrency(preference,rates);
  const notice=preference==='CZK'?'':currency==='CZK'?
    (status==='loading'?'Čekám na kurzy ČNB · zatím v Kč':'Kurzy nedostupné · zatím v Kč'):
    'Orientační přepočet podle ČNB · '+rates.date+(status==='offline'?' · uložený kurz':'');

  const value={
    preference,setPreference,currency,rates,status,refreshRates,notice,
    format:amount=>displayMoney(amount,preference,rates)
  };
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(){
  return useContext(CurrencyContext);
}
