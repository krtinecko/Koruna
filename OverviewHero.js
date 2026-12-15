import React from 'react';
import {Image,Pressable,StyleSheet,Text,View} from 'react-native';
import {KorunaLogo} from './Brand';
import {useCurrency} from './DisplayCurrency';
import {maskedCardNumber} from './cardNumber.mjs';
import {useDark,usePalette} from './theme';

const ambient=require('./assets/card-ambient.png');
const finish=require('./assets/card-finish.png');
const cardWidth=139;
const cardHeight=211;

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
          <View style={s.cardInscription}>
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
  ambient:{position:'absolute',top:0,width:'110%',height:263,opacity:.66},
  lightAmbient:{opacity:.43},
  card:{width:cardWidth,height:cardHeight,borderRadius:14,transform:[{perspective:670},{rotateY:'-19deg'},{rotateX:'3deg'},{rotateZ:'-3deg'}],
    backgroundColor:'#111726',boxShadow:'-4px 10px 24px #020510aa, 0px 1px 14px #76a3df54'},
  cardPressed:{opacity:.88,transform:[{perspective:670},{rotateY:'-12deg'},{rotateX:'2deg'},{rotateZ:'-2deg'},{scale:.985}]},
  cardEdge:{position:'absolute',left:1.5,top:0,right:-1.5,bottom:-1,borderRadius:14,backgroundColor:'#7389a8'},
  cardFace:{flex:1,borderRadius:14,borderWidth:StyleSheet.hairlineWidth,borderColor:'#899bb5',backgroundColor:'#181e2e',overflow:'hidden'},
  cardFinish:{position:'absolute',left:0,top:0,width:'100%',height:'100%'},
  cardContent:{flex:1,alignItems:'center',justifyContent:'center'},
  cardInscription:{width:cardHeight-2,height:cardWidth-2,flexShrink:0,padding:13,justifyContent:'space-between',transform:[{rotate:'90deg'}]},
  cardBrand:{flexDirection:'row',alignItems:'center',gap:5},
  brand:{color:'#eef3fc',fontSize:14,fontWeight:'900',letterSpacing:2.5},
  cardCenter:{alignItems:'center',flexDirection:'row',gap:8},
  chip:{width:27,height:21,borderWidth:StyleSheet.hairlineWidth,borderRadius:5,borderColor:'#aab9cf',backgroundColor:'#899bb3',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  chipVertical:{position:'absolute',top:0,bottom:0,width:1,backgroundColor:'#53647d'},
  chipHorizontal:{position:'absolute',left:0,right:0,height:1,backgroundColor:'#53647d'},
  chipCore:{width:9,height:9,borderWidth:1,borderRadius:2,borderColor:'#53647d',backgroundColor:'#a7b6cb'},
  cardTitle:{color:'#e4ebf7',fontSize:12,fontWeight:'700',flexShrink:1},
  cardFooter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:7},
  cardNumber:{color:'#d9e3f4',fontSize:12,fontWeight:'700',letterSpacing:1,fontVariant:['tabular-nums']},
  scheme:{flex:1,textAlign:'right',fontStyle:'italic',color:'#eef3fc',fontSize:14,fontWeight:'900'},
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
