import React from 'react';
import {Image,Pressable,StyleSheet,Text,View} from 'react-native';
import {KorunaLogo} from './Brand';
import {useCurrency} from './DisplayCurrency';
import {maskedCardNumber} from './cardNumber.mjs';
import {useDark,usePalette} from './theme';

const ambient=require('./assets/card-ambient.png');
const finish=require('./assets/card-finish.png');

function ArrowIcon({color,down}){
  return <View style={[s.arrowRing,{borderColor:color}]}>
    <View style={[s.arrow,down&&s.down]}>
      <View style={[s.arrowPoint,{borderColor:color}]}/>
      <View style={[s.arrowStem,{backgroundColor:color}]}/>
    </View>
  </View>;
}

function PaymentAction({title,onPress,backgroundColor,color,down=false}){
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
    style={({pressed})=>[s.action,{backgroundColor},pressed&&s.pressed]}>
    <ArrowIcon color={color} down={down}/>
    <Text numberOfLines={1} adjustsFontSizeToFit style={[s.actionText,{color}]}>{title}</Text>
  </Pressable>;
}

function CardPreview({card,onCards}){
  const dark=useDark();
  return <View style={s.stage}>
    <Image source={ambient} fadeDuration={0} accessible={false} resizeMode="stretch" pointerEvents="none"
      style={[s.ambient,!dark&&s.lightAmbient]}/>
    <Pressable onPress={onCards} accessibilityRole="button" accessibilityLabel={card?'Otevřít virtuální karty':'Přidat virtuální kartu'}
      style={({pressed})=>[s.card,pressed&&s.cardPressed]}>
      <View style={s.cardEdge}/>
      <View style={s.cardFace}>
        <Image source={finish} fadeDuration={0} accessible={false} resizeMode="stretch" style={s.cardFinish}/>
        <View style={s.cardContent}>
          <View style={s.cardBrand}><KorunaLogo plain size={24}/><Text style={s.brand}>KORUNA</Text></View>
          <View style={s.cardCenter}>
            <View style={s.chip}>
              <View style={s.chipVertical}/><View style={s.chipHorizontal}/><View style={s.chipCore}/>
            </View>
            <Text style={s.cardTitle} numberOfLines={2}>{card?.title||'Přidat kartu'}</Text>
          </View>
          <View style={s.cardFooter}>
            <Text style={s.cardNumber}>{card?maskedCardNumber(card).split(' ').at(-1):'+'}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={s.scheme}>{card?.scheme||'Virtuální'}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  </View>;
}

export function OverviewHero({balance,card,onPayment,onReceive,onCards}){
  const {currency,format}=useCurrency();
  const p=usePalette();
  const dark=useDark();
  return <View style={s.wrap}>
    <CardPreview card={card} onCards={onCards}/>
    <View style={s.balanceBlock}>
      <Text style={[s.label,{color:p.muted}]}>Disponibilní zůstatek · {currency}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.balance,{color:p.ink}]}>{format(balance)}</Text>
    </View>
    <View style={s.actions}>
      <PaymentAction title="Poslat platbu" onPress={onPayment} backgroundColor={dark?'#f0f3ff':p.accent} color={dark?'#131a33':p.onAccent}/>
      <PaymentAction title="Přijmout platbu" onPress={onReceive} backgroundColor={p.raised} color={p.ink} down/>
    </View>
  </View>;
}

const s=StyleSheet.create({
  wrap:{gap:15},
  stage:{height:240,alignItems:'center',justifyContent:'center',position:'relative'},
  ambient:{position:'absolute',top:0,width:'110%',height:263},
  lightAmbient:{opacity:.64},
  card:{width:143,height:206,borderRadius:20,transform:[{perspective:760},{rotateY:'-14deg'},{rotateX:'5deg'},{rotateZ:'-8deg'}],
    backgroundColor:'#2158a6',boxShadow:'-7px 15px 26px #050d33b3, 0px 2px 23px #4599f9a6'},
  cardPressed:{opacity:.84,transform:[{perspective:760},{rotateY:'-9deg'},{rotateX:'3deg'},{rotateZ:'-5deg'},{scale:.98}]},
  cardEdge:{position:'absolute',left:4,top:4,right:-4,bottom:-5,borderRadius:20,backgroundColor:'#123973',borderColor:'#66aee1',borderWidth:1},
  cardFace:{flex:1,borderRadius:19,borderWidth:1,borderColor:'#9bd8f2',backgroundColor:'#246ac3',overflow:'hidden'},
  cardFinish:{position:'absolute',left:0,top:0,width:'100%',height:'100%'},
  cardContent:{flex:1,padding:13,justifyContent:'space-between'},
  cardBrand:{flexDirection:'row',alignItems:'center',gap:4},
  brand:{color:'#fff',fontSize:12,fontWeight:'900',letterSpacing:1.55},
  cardCenter:{alignItems:'flex-start',gap:8},
  chip:{width:29,height:24,borderWidth:1,borderRadius:6,borderColor:'#d9efff',backgroundColor:'#aad0eb',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  chipVertical:{position:'absolute',top:0,bottom:0,width:1,backgroundColor:'#5487ac'},
  chipHorizontal:{position:'absolute',left:0,right:0,height:1,backgroundColor:'#5487ac'},
  chipCore:{width:10,height:10,borderWidth:1,borderRadius:2,borderColor:'#5487ac',backgroundColor:'#bad9ec'},
  cardTitle:{color:'#f9fbff',fontSize:13,fontWeight:'800'},
  cardFooter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:7},
  cardNumber:{color:'#fff',fontSize:13,fontWeight:'700',letterSpacing:.5,fontVariant:['tabular-nums']},
  scheme:{flex:1,textAlign:'right',fontStyle:'italic',color:'#fff',fontSize:13,fontWeight:'900'},
  balanceBlock:{gap:5,alignItems:'center'},
  label:{fontSize:13,fontWeight:'600',textAlign:'center'},
  balance:{alignSelf:'stretch',textAlign:'center',fontSize:43,fontWeight:'700',letterSpacing:-2,fontVariant:['tabular-nums']},
  actions:{flexDirection:'row',gap:9},
  action:{flex:1,minHeight:48,borderRadius:24,justifyContent:'center',alignItems:'center',flexDirection:'row',gap:7,paddingHorizontal:9},
  actionText:{fontSize:13,fontWeight:'800',flexShrink:1},
  arrowRing:{height:18,width:18,borderRadius:9,borderWidth:1.25,justifyContent:'center',alignItems:'center'},
  arrow:{width:10,height:10,alignItems:'center',justifyContent:'center'},
  down:{transform:[{rotate:'180deg'}]},
  arrowPoint:{position:'absolute',top:1.5,width:5,height:5,borderTopWidth:1.25,borderLeftWidth:1.25,transform:[{rotate:'45deg'}]},
  arrowStem:{width:1.25,height:7,marginTop:1.5},
  pressed:{opacity:.76}
});
