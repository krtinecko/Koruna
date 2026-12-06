import React from 'react';
import {ActivityIndicator,Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {KorunaLogo} from './Brand';
import {money} from './bank.mjs';
import {useDark} from './theme';

export function TransferReview({payment,busy,error,onConfirm,onClose}){
  const dark=useDark();
  const colors=dark?{
    page:'#141518',surface:'#232529',ink:'#f4f3ed',muted:'#b9bdc1',
    accent:'#413b25',divider:'#3b3d42',error:'#ffc1c3'
  }:{
    page:'#f7f6f1',surface:'#ffffff',ink:'#252622',muted:'#686960',
    accent:'#fff1ae',divider:'#eeede7',error:'#a72830'
  };
  const ink={color:colors.ink},muted={color:colors.muted};
  const sent=payment.sent;
  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={[s.page,{backgroundColor:colors.page}]}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={sent?'Hotovo':'Zpět'}
          disabled={busy} onPress={onClose} style={[s.back,{backgroundColor:colors.surface}]}>
          <Text style={[s.backText,ink]}>{sent?'×':'‹'}</Text>
        </Pressable>
        <Text style={[s.headerTitle,ink]}>{sent?'Potvrzení':'Kontrola platby'}</Text>
        <KorunaLogo size={38}/>
      </View>
      <ScrollView style={{flex:1}} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={[s.amountCard,{backgroundColor:colors.accent}]}>
          <View accessibilityElementsHidden style={s.badge}>
            <Text style={s.badgeText}>{sent?'✓':'↗'}</Text>
          </View>
          <Text style={[s.caption,ink]}>{sent?'Virtuální platba odeslána':'Částka převodu'}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[s.amount,ink]}>{money(payment.units)}</Text>
          <Text style={[s.caption,muted]}>@{payment.to}</Text>
        </View>
        <View style={[s.details,{backgroundColor:colors.surface}]}>
          <Text style={[s.sectionTitle,ink]}>Údaje o platbě</Text>
          <View style={s.detailRow}>
            <Text style={[s.caption,muted]}>Z účtu</Text>
            <View style={{flex:1,alignItems:'flex-end'}}>
              <Text style={[s.detailValue,ink]}>Běžný účet</Text>
              <Text style={[s.caption,muted]}>@{payment.from}</Text>
            </View>
          </View>
          <View style={[s.divider,{backgroundColor:colors.divider}]}/>
          <View style={s.detailRow}>
            <Text style={[s.caption,muted]}>Příjemce</Text>
            <Text style={[s.detailValue,ink,{flex:1,textAlign:'right'}]}>@{payment.to}</Text>
          </View>
          <View style={[s.divider,{backgroundColor:colors.divider}]}/>
          <View style={s.detailRow}>
            <Text style={[s.caption,muted]}>Typ platby</Text>
            <Text style={[s.detailValue,ink]}>Virtuální převod</Text>
          </View>
        </View>
        {!!error&&<Text accessibilityRole="alert" style={[s.error,{color:colors.error,backgroundColor:colors.surface}]}>{error}</Text>}
      </ScrollView>
      <View style={s.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{disabled:busy,busy}}
          disabled={busy} onPress={sent?onClose:onConfirm}
          style={({pressed})=>[s.primary,(pressed||busy)&&{opacity:0.62}]}>
          {busy?<ActivityIndicator color="#24241f"/>:<Text style={s.primaryText}>{sent?'Hotovo':'Potvrdit a odeslat platbu'}</Text>}
          {!busy&&<Text style={s.primaryText}>{sent?'✓':'↗'}</Text>}
        </Pressable>
        {!sent&&<Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={s.secondary}>
          <Text style={[s.caption,muted]}>Upravit platbu</Text>
        </Pressable>}
      </View>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
  page:{flex:1},
  header:{paddingHorizontal:20,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12},
  back:{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center'},
  backText:{fontSize:29,lineHeight:32},
  headerTitle:{fontSize:19,fontWeight:'800',flex:1,textAlign:'center'},
  content:{padding:20,gap:16,paddingBottom:24},
  amountCard:{padding:24,borderRadius:24,alignItems:'center',gap:10},
  badge:{width:58,height:58,borderRadius:20,backgroundColor:'#ffe500',alignItems:'center',justifyContent:'center'},
  badgeText:{fontSize:30,fontWeight:'800',color:'#24241f'},
  caption:{fontSize:14,lineHeight:21},
  amount:{alignSelf:'stretch',textAlign:'center',fontSize:39,letterSpacing:-1,fontWeight:'800',fontVariant:['tabular-nums']},
  details:{padding:18,borderRadius:20,gap:14},
  sectionTitle:{fontSize:19,fontWeight:'800'},
  detailRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  detailValue:{fontWeight:'700',fontSize:15},
  divider:{height:StyleSheet.hairlineWidth},
  error:{padding:14,borderRadius:14,fontSize:14},
  footer:{paddingHorizontal:20,paddingBottom:12,paddingTop:8,gap:6},
  primary:{backgroundColor:'#ffe500',borderRadius:17,minHeight:58,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,paddingHorizontal:12},
  primaryText:{fontWeight:'800',fontSize:16,color:'#24241f'},
  secondary:{padding:9,alignItems:'center'}
});
