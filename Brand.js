import React from 'react';
import {Image} from 'react-native';

const badge=require('./assets/koruna-badge.png');
const symbol=require('./assets/koruna-symbol.png');

export function KorunaLogo({size=44,plain=false}){
  return <Image accessibilityLabel="Koruna" source={plain?symbol:badge}
    resizeMode="contain" style={{width:size,height:size}}/>;
}
