import React from 'react';
import {Image,StyleSheet,View} from 'react-native';
import {useDark} from './theme';

const sources={
  header:require('./assets/card-ambient.png'),
  keypad:require('./assets/keypad-glow.png'),
  review:require('./assets/confirmation-glow.png')
};

export function ScreenGlow({variant,style}){
  const dark=useDark();
  return <View pointerEvents="none" accessible={false} style={[s.layer,s[variant],style]}>
    <Image source={sources[variant]} accessible={false} fadeDuration={0} resizeMode="stretch"
      style={[s.image,!dark&&s.light]}/>
  </View>;
}

const s=StyleSheet.create({
  layer:{position:'absolute',left:0,right:0},
  header:{top:0,height:425},
  keypad:{bottom:0,height:285},
  review:{top:0,bottom:0},
  image:{width:'100%',height:'100%'},
  light:{opacity:.38}
});
