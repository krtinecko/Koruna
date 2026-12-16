import React,{useEffect,useRef} from 'react';
import {AccessibilityInfo,ActivityIndicator,Animated,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {KorunaLogo} from './Brand';
import {money} from './bank.mjs';
import {maskedCardNumber} from './cardNumber.mjs';
import {RecipientMark} from './RecipientDirectory';
import {useDark,usePalette} from './theme';
import {ScreenGlow} from './ScreenGlow';

export function TransferReview({payment,busy,error,onConfirm,onClose}){
  const demo=payment.recipient;
  const destination=demo?.name||'@'+payment.to;
  return <ReviewScreen completed={payment.sent} title="Kontrola platby"
    caption={demo?(payment.sent?'Simulovaná platba zaznamenána':'Simulovaná platba'):(payment.sent?'Virtuální platba odeslána':'Částka převodu')}
    amount={money(payment.units)} subtitle={destination} symbol="↗" recipient={demo}
    detailsTitle="Údaje o platbě" details={[
      {label:'Z účtu',value:'Virtuální účet',note:'@'+payment.from},
      {label:'Příjemce',value:destination},
      {label:'Typ platby',value:demo?'Zápis pouze v simulátoru':'Virtuální převod'}
    ]} confirmLabel={demo?'Potvrdit simulaci':'Potvrdit a odeslat platbu'} cancelLabel="Upravit platbu"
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

export function LoanReview({review,busy,error,onConfirm,onClose}){
  const {borrow,completed,units,remaining,months,first}=review;
  const title=borrow?'Čerpání virtuální půjčky':'Splátka virtuální půjčky';
  const details=[
    {label:'Běžný účet',value:(borrow?'+':'−')+money(units)},
    {label:'Zbývající dluh',value:money(remaining)}
  ];
  if(borrow)details.push({label:'Počet splátek',value:String(months)},
    {label:'První splátka',value:money(first.amount),note:first.date});
  return <ReviewScreen completed={completed} title={title}
    caption={completed?(borrow?'Půjčka připsána':'Splátka zaznamenána'):(borrow?'Výše půjčky':'Výše splátky')}
    amount={money(units)} subtitle={completed?'Zbývá splatit '+money(remaining):'Virtuální prostředky'}
    symbol={borrow?'↙':'↗'} detailsTitle="Údaje o půjčce" details={details}
    confirmLabel={borrow?'Potvrdit čerpání':'Potvrdit splátku'} cancelLabel="Zpět k úpravě"
    busy={busy} error={error} onConfirm={onConfirm} onClose={onClose}/>;
}

export function SavingsMoveReview({review,busy,error,onConfirm,onClose}){
  const deposit=review.mode==='deposit';
  const from=deposit?'Běžný účet':review.title;
  const to=deposit?review.title:'Běžný účet';
  return <ReviewScreen completed={review.completed} title={deposit?'Vklad na spoření':'Výběr ze spoření'}
    caption={review.completed?(deposit?'Vklad zaznamenán':'Výběr zaznamenán'):'Převod mezi účty'}
    amount={money(review.units)} subtitle={deposit?review.title:'Běžný účet'} symbol={deposit?'↘':'↗'}
    detailsTitle="Údaje o převodu" details={[{label:'Z účtu',value:from},{label:'Na účet',value:to}]}
    confirmLabel="Potvrdit převod" cancelLabel="Upravit částku" busy={busy} error={error} onConfirm={onConfirm} onClose={onClose}/>;
}

export function PasswordChangedReview({onClose}){
  return <ReviewScreen completed amount="Heslo změněno" subtitle="Příště se přihlas novým heslem." onClose={onClose}/>;
}

function ReviewScreen({completed,title,caption,amount,subtitle,symbol,recipient,detailsTitle,details,confirmLabel,cancelLabel,busy,error,onConfirm,onClose}){
  const colors=usePalette();
  const dark=useDark();
  const motion=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(!completed)return;
    let active=true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{
      if(!active)return;
      if(reduced){motion.setValue(1);return;}
      Animated.timing(motion,{toValue:1,duration:620,useNativeDriver:Platform.OS!=='web'}).start();
    }).catch(()=>{if(active)motion.setValue(1);});
    return ()=>{active=false;motion.stopAnimation();};
  },[completed,motion]);
  const glowOpacity=motion.interpolate({inputRange:[0,1],outputRange:[.2,1]});
  const checkScale=motion.interpolate({inputRange:[0,.56,1],outputRange:[.84,1.1,1]});
  const ink={color:colors.ink},muted={color:colors.muted};
  return <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
    <View style={[s.page,{backgroundColor:colors.page}]}>
      {completed?<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{opacity:glowOpacity}]}>
        <ScreenGlow variant="review"/>
      </Animated.View>:<ScreenGlow variant="review" style={s.reviewDim}/>}
      <SafeAreaView style={s.page}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={completed?'Zavřít potvrzení':'Zpět'}
          disabled={busy} onPress={onClose} style={[s.back,{backgroundColor:colors.surface}]}>
          <Text style={[s.backText,ink]}>{completed?'×':'‹'}</Text>
        </Pressable>
        <Text style={[s.headerTitle,ink]}>{completed?'Potvrzení':title}</Text>
        <KorunaLogo size={38}/>
      </View>
      <ScrollView style={s.page} contentContainerStyle={[s.content,completed&&s.successContent]} showsVerticalScrollIndicator={false}>
        <View style={s.amountCard}>
          {completed?<Animated.View accessible={false} style={[s.successMark,{borderColor:colors.line,transform:[{scale:checkScale}]}]}>
            <View style={[s.check,{borderColor:dark?'#a6dcff':colors.accent}]}/>
          </Animated.View>:recipient?<RecipientMark recipient={recipient} size={57}/>:<View accessibilityElementsHidden style={[s.badge,{backgroundColor:colors.raised,borderColor:colors.line}]}>
            <Text style={[s.badgeText,{color:colors.accent}]}>{symbol}</Text>
          </View>}
          {!!caption&&<Text accessibilityLiveRegion={completed?'polite':'none'} style={[s.caption,muted]}>{caption}</Text>}
          <Text numberOfLines={2} adjustsFontSizeToFit style={[s.amount,ink]}>{amount}</Text>
          <Text style={[s.caption,s.center,muted]}>{subtitle}</Text>
        </View>
        {!completed&&<View style={[s.details,{backgroundColor:colors.surface,borderColor:colors.line}]}>
          <Text style={[s.sectionTitle,ink]}>{detailsTitle}</Text>
          {details.map(({label,value,note},index)=><React.Fragment key={label}>
            {index>0&&<View style={[s.divider,{backgroundColor:colors.line}]}/>}
            <View style={s.detailRow}>
              <Text style={[s.caption,muted]}>{label}</Text>
              <View style={{flex:1,alignItems:'flex-end'}}>
                <Text style={[s.detailValue,ink,{textAlign:'right'}]}>{value}</Text>
                {note&&<Text style={[s.caption,muted,{textAlign:'right'}]}>{note}</Text>}
              </View>
            </View>
          </React.Fragment>)}
        </View>}
        {!!error&&<Text accessibilityRole="alert" style={[s.error,{color:colors.ink,backgroundColor:colors.surface}]}>{error}</Text>}
      </ScrollView>
      <View style={s.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{disabled:busy,busy}}
          disabled={busy} onPress={completed?onClose:onConfirm}
          style={({pressed})=>[s.primary,{backgroundColor:colors.accent},(pressed||busy)&&{opacity:0.62}]}>
          {busy?<ActivityIndicator color={colors.onAccent}/>:<Text style={[s.primaryText,{color:colors.onAccent}]}>{completed?'Hotovo':confirmLabel}</Text>}
          {!busy&&!completed&&<Text style={[s.primaryText,{color:colors.onAccent}]}>{symbol}</Text>}
        </Pressable>
        {!completed&&<Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={s.secondary}>
          <Text style={[s.caption,muted]}>{cancelLabel}</Text>
        </Pressable>}
      </View>
      </SafeAreaView>
    </View>
  </Modal>;
}
const s=StyleSheet.create({
  page:{flex:1},
  header:{paddingHorizontal:20,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12},
  back:{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center'},
  backText:{fontSize:29,lineHeight:32},
  headerTitle:{fontSize:19,fontWeight:'800',flex:1,textAlign:'center'},
  content:{padding:20,gap:17,paddingBottom:24},
  successContent:{flexGrow:1,justifyContent:'center'},
  amountCard:{paddingVertical:23,alignItems:'center',gap:10},
  badge:{width:58,height:58,borderRadius:22,borderWidth:1,alignItems:'center',justifyContent:'center'},
  badgeText:{fontSize:30,fontWeight:'800'},
  successMark:{width:76,height:76,borderRadius:28,borderWidth:1,alignItems:'center',justifyContent:'center',marginBottom:8},
  check:{width:34,height:17,borderLeftWidth:3,borderBottomWidth:3,transform:[{translateY:-3},{rotate:'-45deg'}]},
  caption:{fontSize:14,lineHeight:21},center:{textAlign:'center'},
  amount:{alignSelf:'stretch',textAlign:'center',fontSize:43,letterSpacing:-1.6,fontWeight:'800',fontVariant:['tabular-nums']},
  details:{padding:18,borderRadius:23,borderWidth:1,gap:14},
  sectionTitle:{fontSize:19,fontWeight:'800'},
  detailRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  detailValue:{fontWeight:'700',fontSize:15},
  divider:{height:StyleSheet.hairlineWidth},
  error:{padding:14,borderRadius:14,fontSize:14},
  footer:{paddingHorizontal:20,paddingBottom:12,paddingTop:8,gap:6},
  primary:{borderRadius:28,minHeight:56,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,paddingHorizontal:12},
  primaryText:{fontWeight:'800',fontSize:16},
  secondary:{padding:9,alignItems:'center'},
  reviewDim:{opacity:.38}
});
