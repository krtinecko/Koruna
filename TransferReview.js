import React from 'react';
import {ActivityIndicator,Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {KorunaLogo} from './Brand';
import {money} from './bank.mjs';
import {maskedCardNumber} from './cardNumber.mjs';
import {useDark} from './theme';

export function TransferReview({payment,busy,error,onConfirm,onClose}){
  return <ReviewScreen completed={payment.sent} title="Kontrola platby"
    caption={payment.sent?'Virtuální platba odeslána':'Částka převodu'}
    amount={money(payment.units)} subtitle={'@'+payment.to} symbol="↗"
    detailsTitle="Údaje o platbě" details={[
      {label:'Z účtu',value:'Běžný účet',note:'@'+payment.from},
      {label:'Příjemce',value:'@'+payment.to},
      {label:'Typ platby',value:'Virtuální převod'}
    ]} confirmLabel="Potvrdit a odeslat platbu" cancelLabel="Upravit platbu"
    busy={busy} error={error} onConfirm={onConfirm} onClose={onClose}/>;
}

export function SavingsReview({review,format,busy,error,onConfirm,onClose}){
  const pocket=review.pocket;
  return <ReviewScreen completed={review.completed} title="Zrušení spoření"
    caption={review.completed?'Spořicí účet zrušen':'Zůstatek spořicího účtu'}
    amount={review.completed?pocket.title:format(pocket.balance)}
    subtitle={review.completed?'Zůstatek vrácen na běžný účet':pocket.title} symbol="−"
    detailsTitle="Údaje o zrušení" details={[
      {label:'Spořicí účet',value:pocket.title},
      {label:'Vrácení zůstatku',value:'Běžný účet'},
      {label:'Akce',value:'Zrušení virtuálního účtu'}
    ]} confirmLabel="Potvrdit a smazat účet" cancelLabel="Zrušit"
    busy={busy} error={error} onConfirm={onConfirm} onClose={onClose}/>;
}

export function CardRemovalReview({review,busy,error,onConfirm,onClose}){
  const card=review.card;
  return <ReviewScreen completed={review.completed} title="Odebrání karty"
    caption={review.completed?'Virtuální karta odebrána':'Vybraná virtuální karta'}
    amount={card.title} subtitle={maskedCardNumber(card)} symbol="−"
    detailsTitle="Údaje o kartě" details={[
      {label:'Typ karty',value:card.scheme},
      {label:'Číslo karty',value:maskedCardNumber(card)},
      {label:'Akce',value:'Trvalé odebrání virtuální karty'}
    ]} confirmLabel="Potvrdit a odebrat kartu" cancelLabel="Zrušit"
    busy={busy} error={error} onConfirm={onConfirm} onClose={onClose}/>;
}

function ReviewScreen({completed,title,caption,amount,subtitle,symbol,detailsTitle,details,confirmLabel,cancelLabel,busy,error,onConfirm,onClose}){
  const dark=useDark();
  const colors=dark?{
    page:'#141518',surface:'#232529',ink:'#f4f3ed',muted:'#b9bdc1',
    accent:'#413b25',divider:'#3b3d42',error:'#ffc1c3'
  }:{
    page:'#f7f6f1',surface:'#ffffff',ink:'#252622',muted:'#686960',
    accent:'#fff1ae',divider:'#eeede7',error:'#a72830'
  };
  const ink={color:colors.ink},muted={color:colors.muted};
  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={[s.page,{backgroundColor:colors.page}]}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={completed?'Hotovo':'Zpět'}
          disabled={busy} onPress={onClose} style={[s.back,{backgroundColor:colors.surface}]}>
          <Text style={[s.backText,ink]}>{completed?'×':'‹'}</Text>
        </Pressable>
        <Text style={[s.headerTitle,ink]}>{completed?'Potvrzení':title}</Text>
        <KorunaLogo size={38}/>
      </View>
      <ScrollView style={{flex:1}} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={[s.amountCard,{backgroundColor:colors.accent}]}>
          <View accessibilityElementsHidden style={s.badge}>
            <Text style={s.badgeText}>{completed?'✓':symbol}</Text>
          </View>
          <Text style={[s.caption,ink]}>{caption}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[s.amount,ink]}>{amount}</Text>
          <Text style={[s.caption,muted]}>{subtitle}</Text>
        </View>
        <View style={[s.details,{backgroundColor:colors.surface}]}>
          <Text style={[s.sectionTitle,ink]}>{detailsTitle}</Text>
          {details.map(({label,value,note},index)=><React.Fragment key={label}>
            {index>0&&<View style={[s.divider,{backgroundColor:colors.divider}]}/>}
            <View style={s.detailRow}>
              <Text style={[s.caption,muted]}>{label}</Text>
              <View style={{flex:1,alignItems:'flex-end'}}>
                <Text style={[s.detailValue,ink,{textAlign:'right'}]}>{value}</Text>
                {note&&<Text style={[s.caption,muted]}>{note}</Text>}
              </View>
            </View>
          </React.Fragment>)}
        </View>
        {!!error&&<Text accessibilityRole="alert" style={[s.error,{color:colors.error,backgroundColor:colors.surface}]}>{error}</Text>}
      </ScrollView>
      <View style={s.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{disabled:busy,busy}}
          disabled={busy} onPress={completed?onClose:onConfirm}
          style={({pressed})=>[s.primary,(pressed||busy)&&{opacity:0.62}]}>
          {busy?<ActivityIndicator color="#24241f"/>:<Text style={s.primaryText}>{completed?'Hotovo':confirmLabel}</Text>}
          {!busy&&<Text style={s.primaryText}>{completed?'✓':symbol}</Text>}
        </Pressable>
        {!completed&&<Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={s.secondary}>
          <Text style={[s.caption,muted]}>{cancelLabel}</Text>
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
