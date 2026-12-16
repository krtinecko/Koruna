import {OverviewHero} from './OverviewHero';
import {ScreenGlow} from './ScreenGlow';
import {TransferReview,SavingsReview,SavingsMoveReview,LoanReview,PasswordChangedReview} from './TransferReview';
import {CurrencyProvider,useCurrency} from './DisplayCurrency';
import {currencies} from './exchangeRates.mjs';
import * as ImagePicker from 'expo-image-picker';
import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import {KorunaLogo} from './Brand';
import {installments} from './installments.mjs';
import {AmountPad,PaymentAmount} from './AmountPad';
import {Theme,useDark} from './theme';
import {Cards,accountCards} from './Cards';
import {MerchantPayments,RecipientMark,Recipients} from './RecipientDirectory';
import {demoDestination,normalizedText,readDemoDestination} from './demoPayments.mjs';
import React,{useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,useWindowDimensions,Animated,ActivityIndicator,AppState,BackHandler,Image,Keyboard,Platform,Pressable,RefreshControl,ScrollView,Share,StatusBar,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import Storage from './storage';
import {randomUUID} from 'expo-crypto';
import {cents,initialDemo,money,transfer,simulatePayment,setDemoBalance} from './bank.mjs';
import {cloud,result,wallet} from './cloud';

const tabs=[['Přehled','⌂'],['Příjemci','◎'],['Platby','⇄']];
const tabGlow=require('./assets/tab-glow.png');
const parents={Profil:'Přehled',Nastavení:'Profil','Vlastní platba':'Nastavení','Přijmout platbu':'Přehled',Karty:'Přehled',Spoření:'Přehled',Půjčka:'Přehled',Analytika:'Platby'};
const localKey='koruna.demo.v1';
const isWeb=Platform.OS==='web';

async function shareNickname(name){
  if(isWeb&&!globalThis.navigator?.share){
    if(!globalThis.navigator?.clipboard)throw Error('Přezdívku můžeš označit a zkopírovat ručně.');
    await globalThis.navigator.clipboard.writeText('@'+name);
    return 'copied';
  }
  try{
    await Share.share({message:`Moje přezdívka pro virtuální platbu v Koruně je @${name}.`});
  }catch(error){
    if(error.name!=='AbortError')throw error;
  }
}
function Label({children,style}) {const s=useStyles();return <Text style={[s.label,style]}>{children}</Text>}
function Button({title,onPress,light=false,disabled=false}) {
  const s=useStyles();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,light&&s.light,(disabled||pressed)&&{opacity:0.6}]}><Text style={[s.buttonText,light&&s.secondaryText]}>{title}</Text></Pressable>
}
function Field({label,...props}) {
  const s=useStyles();
  return <View style={{gap:6}}><Label>{label}</Label><TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} placeholderTextColor={s.hint.color} style={s.input} {...props}/></View>
}
function movementLabel(other,incoming){
  if(other==='#loan')return incoming?'Čerpání půjčky':'Splátka půjčky';
  if(other.startsWith('#save:'))return 'Spoření · '+other.split(':').slice(2).join(':');
  if(other==='#sim')return 'Úprava zůstatku';
  if(other==='koruna')return 'Startovní vklad';
  return readDemoDestination(other)?.name||'@'+other;
}
function Rows({rows,name,title,onAll}) {
  const s=useStyles();
  const {format}=useCurrency();
  return <View style={s.ledger}>
    {title&&<View style={s.section}><Text style={s.ledgerTitle}>{title}</Text>{onAll&&<Pressable accessibilityRole="button" onPress={onAll}><Text style={s.ledgerLink}>Zobrazit vše ›</Text></Pressable>}</View>}
    {!rows.length&&<Text style={s.ledgerLabel}>Žádné odpovídající pohyby.</Text>}
    {rows.map(row=>{
    const incoming=row.to===name;
    const other=incoming?row.from:row.to;
    const simulated=readDemoDestination(other);
    const date=new Date(row.time).toLocaleDateString('cs-CZ');
    return <View key={row.id} style={s.row}>
      {simulated?<RecipientMark recipient={simulated} size={38}/>:<Text style={s.arrow}>{incoming?'↙':'↗'}</Text>}
      <View style={{flex:1}}><Text style={s.ledgerText}>{movementLabel(other,incoming)}</Text>
        <Text style={s.ledgerLabel}>{simulated?'Simulace · ':''}{date}</Text></View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.ledgerAmount,incoming&&{color:'#126553'}]}>{incoming?'+':'−'}{format(row.amount)}</Text>
    </View>;
  })}</View>;
}
function Settings({dark,setMode,action,run,name,go,balanceControls}){
  const s=useStyles();
  const {preference,setPreference,currency,rates,status,refreshRates}=useCurrency();
  const [old,setOld]=useState(''),[next,setNext]=useState(''),[again,setAgain]=useState('');
  const [passwordChanged,setPasswordChanged]=useState(false);
  async function changePassword(){
    if(!old)throw Error('Zadej současné heslo.');
    if(next.length<8)throw Error('Nové heslo musí mít alespoň 8 znaků.');
    if(next!==again)throw Error('Nová hesla se neshodují.');
    if(next===old)throw Error('Zvol jiné heslo než dosud.');
    await result(cloud.auth.signInWithPassword({email:name+'@koruna.example',password:old}));
    await result(cloud.auth.updateUser({password:next,current_password:old}));
    setOld('');setNext('');setAgain('');
    setPasswordChanged(true);
  }
  return <><View style={s.panel}><Text style={s.h2}>Vlastní simulovaná platba</Text>
      <Label>Pošli virtuální peníze fiktivnímu příjemci s názvem a logem, které si vybereš.</Label>
      {action('Vybrat firmu nebo logo',()=>go('Vlastní platba'))}
    </View><View style={s.panel}><Text style={s.h2}>Vzhled aplikace</Text><View style={s.tools}>
    {action(dark?'Světlý':'✓ Světlý',()=>run(()=>setMode(false)),dark)}
    {action(dark?'✓ Tmavý':'Tmavý',()=>run(()=>setMode(true)),!dark)}
    </View></View>
    <View style={s.panel}><Text style={s.h2}>Měna zobrazení</Text>
      <Label>Vyber měnu pro zůstatky a přehledy. Při zadávání částek se používají české koruny.</Label>
      <View style={s.tools}>{[['CZK','🇨🇿'],['EUR','🇪🇺'],['USD','🇺🇸']].map(([code,flag])=><View key={code}>
        {action((preference===code?'✓ ':'')+flag+' '+code,()=>run(()=>setPreference(code)),preference!==code)}
      </View>)}</View>
      {preference!==currency&&<Label>Čeká se na dostupné kurzy pro {preference}.</Label>}
      <View style={s.lineItem}><Label>Kurzy ČNB{rates?' · '+rates.date:''}</Label>
        <Pressable accessibilityRole="button" disabled={status==='loading'} onPress={refreshRates}><Text style={s.link}>Obnovit</Text></Pressable>
      </View>
      <Label>{rates?['EUR','USD'].map(code=>`1 ${code} = ${money(Math.round(rates[code]*100))}`).join('  ·  '):'Kurzy zatím nejsou dostupné.'}</Label>
      {status==='offline'&&rates&&<Label>Zobrazeny poslední uložené kurzy.</Label>}
    </View>
    {balanceControls}
    {cloud?<View style={s.panel}><Text style={s.h2}>Změna hesla</Text>
      <Field label="Současné heslo" secureTextEntry value={old} onChangeText={setOld}/>
      <Field label="Nové heslo" secureTextEntry value={next} onChangeText={setNext}/>
      <Field label="Zopakuj nové heslo" secureTextEntry value={again} onChangeText={setAgain}/>
      {action('Uložit nové heslo',()=>run(changePassword))}
    </View>:<Label>Heslo můžeš změnit u online účtu.</Label>}
    {passwordChanged&&<PasswordChangedReview onClose={()=>setPasswordChanged(false)}/>}</>;
}
const avatars={initials:['Iniciály',null,'#c4c6ff'],fox:['Liška','🦊','#ffcf9c'],panda:['Panda','🐼','#c9decb'],cat:['Kočka','🐱','#ead1ee'],owl:['Sova','🦉','#c2dcec'],bear:['Medvěd','🐻','#e5cdab']};
function Avatar({account}){
  if(account.avatar?.startsWith('data:image/jpeg;base64,')){
    return <Image accessibilityLabel="Vlastní profilovka" source={{uri:account.avatar}} style={{width:46,height:46,borderRadius:23}}/>;
  }
  const [label,symbol,color]=avatars[account.avatar]||avatars.initials;
  return <View accessibilityLabel={label} style={{width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center',backgroundColor:color}}>
    <Text style={{fontWeight:'800',fontSize:21,color:'#242522'}}>{symbol||account.name.slice(0,2).toUpperCase()}</Text></View>;
}
async function pickPhoto(){
  const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:1});
  if(picked.canceled)return null;
  const asset=picked.assets[0];
  const editor=ImageManipulator.manipulate(asset.uri);
  let rendered;
  try{
    const side=Math.min(asset.width,asset.height);
    if(side>0&&asset.width!==asset.height){
      editor.crop({originX:Math.floor((asset.width-side)/2),originY:Math.floor((asset.height-side)/2),width:side,height:side});
    }
    editor.resize({width:192,height:192});
    rendered=await editor.renderAsync();
    const photo=await rendered.saveAsync({format:SaveFormat.JPEG,compress:0.78,base64:true});
    if(!photo.base64)throw Error('Fotku se nepodařilo načíst.');
    return 'data:image/jpeg;base64,'+photo.base64;
  }finally{rendered?.release();editor.release()}
}
function AvatarPicker({account,choose,busy,upload}){
  const s=useStyles();
  return <><Text style={s.h2}>Profilovka</Text><View style={s.tools}>{Object.entries(avatars).map(([id,[label]])=>
    <Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:id===(account.avatar||'initials')}} accessibilityLabel={label} disabled={busy} onPress={()=>choose(id)}
      style={{padding:4,borderRadius:30,borderWidth:2,borderColor:id===(account.avatar||'initials')?'#c3a300':'transparent'}}>
      <Avatar account={{...account,avatar:id}}/></Pressable>)}</View><Button title="Vybrat fotku z galerie" onPress={upload} disabled={busy} light/></>;
}
function centsOrZero(value){try{return cents(value)}catch{return 0}}
function Schedule({rows,original=false}){
  const s=useStyles();
  const {format}=useCurrency();
  return <View style={{gap:8}}>{rows.map((r,i)=><View key={i} style={s.lineItem}>
    <Label>{r.date}</Label><Text style={s.bold}>{r.remaining?(original?money(r.remaining):format(r.remaining)):'Splaceno ✓'}</Text></View>)}</View>;
}
function Loan({account,action,run,apply,lastBorrow,busy,error,clearError}){
  const s=useStyles(),debt=account.debt||0;
  const {format}=useCurrency();
  const [mode,setMode]=useState(null),[amount,setAmount]=useState('');
  const [loanReview,setLoanReview]=useState(null);
  const pending=useRef(null);
  const [months,setMonths]=useState(3),[expanded,setExpanded]=useState(false);
  const plan=debt&&account.loan_plan?.id===lastBorrow?account.loan_plan:null;
  const activeRows=plan?installments(plan,debt):[];
  const next=activeRows.find(r=>r.remaining);
  let preview=[];
  if(mode==='borrow'&&amount){
    const principal=centsOrZero(amount);
    if(principal>=months)preview=installments({principal,months,start:new Date().toISOString().slice(0,10)},principal);
  }
  function open(){setMode(debt?'repay':'borrow');setAmount(next?(next.remaining/100).toFixed(2).replace('.',','):'');setExpanded(false);pending.current=null}
  function review(){
    const units=cents(amount),borrow=mode==='borrow';
    if(borrow&&debt)throw Error('Nejdřív splať aktuální půjčku.');
    if(!borrow&&(units>debt||units>account.balance))throw Error('Splátka přesahuje dluh nebo dostupný zůstatek.');
    if(borrow&&units<months)throw Error('Částka musí pokrýt alespoň jeden haléř na každou splátku.');
    const key=mode+'-'+units+'-'+months;
    if(pending.current?.key!==key)pending.current={key,token:randomUUID()};
    setLoanReview({borrow,units,token:pending.current.token,months,first:preview[0],remaining:borrow?units:debt-units,completed:false});
  }
  function confirm(){
    if(!loanReview||busy||loanReview.completed)return;
    return run(async()=>{
      const {units,borrow,token,months}=loanReview;
      await apply(units,borrow,token,months);
      setMode(null);setAmount('');pending.current=null;
      setLoanReview({...loanReview,completed:true});
    });
  }
  function dismissReview(){
    if(busy)return;
    setLoanReview(null);clearError();
  }
  return <View style={s.panel}><Text style={s.h2}>Virtuální půjčka</Text><Label>{debt?'Zbývá splatit':'Bez úroků a poplatků · splácení kdykoliv'}</Label>
    {debt>0&&<><Text style={s.h2}>{format(debt)}</Text></>}
    {next&&<><Label>Další splátka {format(next.remaining)} · {next.date}</Label>{action(expanded?'Skrýt plán':'Splátkový plán',()=>setExpanded(!expanded),true)}{expanded&&<Schedule rows={activeRows}/>}</>}
    {mode==='borrow'&&<><Label>Doba splácení</Label><View style={s.tools}>{[3,6,12].map(m=><View key={m}>{action(m+' měs.',()=>setMonths(m),m!==months)}</View>)}</View></>}
    {mode?<><AmountPad label={mode==='borrow'?'Výše půjčky':'Výše splátky'} value={amount} onChangeText={setAmount}/>
      {mode==='borrow'&&preview.length>0&&<><Label>Bez úroku · první splátka {money(preview[0].amount)} dne {preview[0].date}</Label>{action(expanded?'Skrýt rozpis':'Ukázat všechny splátky',()=>setExpanded(!expanded),true)}{expanded&&<Schedule rows={preview} original/>}</>}
      <View style={s.tools}>{action('Zkontrolovat',()=>run(review))}{action('Zrušit',()=>setMode(null),true)}</View></>:action(debt?'Splatit část nebo vše':'Zadat výši půjčky',open,true)}
    {loanReview&&<LoanReview review={loanReview} busy={busy} error={error} onConfirm={confirm} onClose={dismissReview}/>}
  </View>;
}
function Savings({account,action,run,apply,busy,error,clearError}){
  const s=useStyles();
  const {format}=useCurrency();
  const [form,setForm]=useState(null),[input,setInput]=useState('');
  const [review,setReview]=useState(null);
  const pending=useRef(null);
  const pockets=Object.values(account.savings||{}).sort((a,b)=>a.title.localeCompare(b.title,'cs')||a.id.localeCompare(b.id));
  function open(mode,pocket){
    setForm({mode,pocket});setInput('');pending.current=null;
  }
  function closePocket(pocket){
    clearError();
    setReview({mode:'delete',pocket,token:randomUUID(),completed:false});
  }
  function dismissReview(){
    if(busy)return;
    setReview(null);clearError();
  }
  function confirmChange(){
    if(!review||review.completed||busy)return;
    return run(async()=>{
      const {mode,pocket,units,title,token}=review;
      await apply({mode,pocket:pocket.id,units,title,token});
      if(form?.pocket?.id===pocket.id){setForm(null);setInput('');pending.current=null}
      setReview({...review,completed:true});
    });
  }
  async function submit(){
    const create=form.mode==='create';
    const title=create?input.trim():form.pocket.title;
    if(create&&(!title||title.length>32))throw Error('Zadej název spoření (1–32 znaků).');
    const units=create?0:cents(input);
    const key=JSON.stringify([form.mode,form.pocket?.id,title,units]);
    if(pending.current?.key!==key)pending.current={key,id:randomUUID()};
    if(!create){
      setReview({mode:form.mode,pocket:form.pocket,title,units,token:pending.current.id,completed:false});
      return;
    }
    await apply({mode:form.mode,pocket:form.pocket?.id||pending.current.id,title,units,token:pending.current.id});
    setForm(null);setInput('');pending.current=null;
  }
  return <><View style={s.section}><Text style={s.h2}>Spořicí účty</Text>{action('+ Přidat',()=>open('create'),true)}</View>
    {pockets.map(p=><View key={p.id} style={s.panel}><Label>Spořicí účet</Label><Text style={s.h2}>{p.title}</Text>
      <Text style={s.bold}>{format(p.balance)}</Text><View style={s.tools}>
      {action('Vložit',()=>open('deposit',p))}{action('Vybrat',()=>open('withdraw',p),true)}{action('Smazat účet',()=>closePocket(p),true)}</View></View>)}
    {form&&<View style={s.panel}><Text style={s.h2}>{form.mode==='create'?'Nový spořicí účet':form.pocket.title}</Text>
      {form.mode==='create'?<Field label="Název spoření" maxLength={32} placeholder="Např. Na nový počítač" value={input} onChangeText={setInput}/>:<>
      <Label>{form.mode==='deposit'?'Z běžného účtu na spoření':'Ze spoření na běžný účet'}</Label>
      <AmountPad label="Částka v Kč" value={input} onChangeText={setInput}/></>}
      <View style={s.tools}>{action(form.mode==='create'?'Založit účet':'Zkontrolovat převod',()=>run(submit))}{action('Zrušit',()=>setForm(null),true)}</View></View>}
    {review&&(review.mode==='delete'
      ?<SavingsReview review={review} format={format} busy={busy} error={error} onConfirm={confirmChange} onClose={dismissReview}/>
      :<SavingsMoveReview review={review} busy={busy} error={error} onConfirm={confirmChange} onClose={dismissReview}/>)}</>;
}
function summarize(rows,name,period,now=new Date()){
  const start=new Date(now.getFullYear(),now.getMonth()-(period==='last'?1:0),1);
  const end=new Date(start.getFullYear(),start.getMonth()+1,1);
  const totals={incoming:0,outgoing:0};
  const groups={incoming:new Map(),outgoing:new Map(),simulated:new Map(),other:new Map()};
  for(const row of rows){
    const time=new Date(row.time);
    if(period!=='all'&&(time<start||time>=end))continue;
    const incoming=row.to===name;
    if(!incoming&&row.from!==name)continue;
    const other=incoming?row.from:row.to;
    const simulated=readDemoDestination(other);
    if(simulated){
      groups.simulated.set(simulated.name,(groups.simulated.get(simulated.name)||0)+row.amount);
      continue;
    }
    let label;
    if(other==='koruna')label='Startovní vklad';
    else if(other==='#sim')label=incoming?'Navýšení zůstatku':'Snížení zůstatku';
    else if(other==='#loan')label=incoming?'Čerpání půjčky':'Splátky půjčky';
    else if(other.startsWith('#save:'))label=(incoming?'Výběr ze spoření · ':'Vklad na spoření · ')+other.split(':').slice(2).join(':');
    const direction=incoming?'incoming':'outgoing';
    const group=label?groups.other:groups[direction];
    if(!label){totals[direction]+=row.amount;label='@'+other}
    group.set(label,(group.get(label)||0)+row.amount);
  }
  return {totals,groups};
}
function Analytics({rows,name,action}){
  const s=useStyles(),[period,setPeriod]=useState('month');
  const {format}=useCurrency();
  const {totals,groups}=summarize(rows,name,period);
  function breakdown(title,group,color){
    const entries=[...group].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'cs'));
    if(!entries.length)return null;
    return <View style={s.panel}><Text style={s.h2}>{title}</Text>{entries.map(([key,value])=><View key={key} style={{gap:6}}>
      <View style={s.lineItem}><Text style={[s.bold,{flex:1}]}>{key}</Text><Text style={s.bold}>{format(value)}</Text></View>
      <View style={{height:6,borderRadius:3,backgroundColor:s.light.backgroundColor}}><View style={{height:6,borderRadius:3,width:(100*value/entries[0][1])+'%',backgroundColor:color}}/></View>
    </View>)}</View>;
  }
  return <><View style={s.tools}>{[['month','Tento měsíc'],['last','Minulý měsíc'],['all','Celkem']].map(([key,title])=><View key={key}>{action(title,()=>setPeriod(key),key!==period)}</View>)}</View>
    <View style={s.panel}><Text style={s.h2}>Převody mezi lidmi</Text><View style={s.lineItem}><Label>Přijato</Label><Text style={[s.bold,s.positive]}>{format(totals.incoming)}</Text></View>
    <View style={s.lineItem}><Label>Odesláno</Label><Text style={[s.bold,s.negative]}>{format(totals.outgoing)}</Text></View></View>
    {breakdown('Komu posíláš peníze',groups.outgoing,s.negative.color)}
    {breakdown('Od koho dostáváš peníze',groups.incoming,s.positive.color)}
    {breakdown('Simulované platby',groups.simulated,'#827ce4')}
    {breakdown('Další pohyby na účtu',groups.other,'#7587c8')}
    {!Object.values(groups).some(group=>group.size)&&<Label>V tomto období zatím žádné pohyby nemáš.</Label>}</>;
}
function Launch({onDone}){
  const intro=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    const animation=Animated.timing(intro,{toValue:1,duration:450,useNativeDriver:!isWeb});
    animation.start(({finished})=>{if(finished)onDone(true)});
    return ()=>animation.stop();
  },[intro,onDone]);
  return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#0b1020'}}><StatusBar barStyle="light-content"/>
    <Animated.View style={{alignItems:'center',gap:12,opacity:intro,transform:[{scale:intro.interpolate({inputRange:[0,1],outputRange:[0.9,1]})}]}}>
      <KorunaLogo size={76}/>
      <Text style={{fontWeight:'800',color:'white',fontSize:30}}>Koruna</Text>
    </Animated.View></View>;
}
function Bank({dark,setMode}){
  const {format}=useCurrency();
  const [introDone,setIntroDone]=useState(false),[showPassword,setShowPassword]=useState(false);
  const s=useStyles();
  const [data,setData]=useState(null),[name,setName]=useState('alex'),[tab,setTab]=useState('Přehled');
  const [busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState('');
  const [target,setTarget]=useState(''),[amount,setAmount]=useState(''),[query,setQuery]=useState('');
  const [nicknameCopied,setNicknameCopied]=useState(false);
  const [recipient,setRecipient]=useState(null),[paymentSection,setPaymentSection]=useState('new');
  const [paymentReview,setPaymentReview]=useState(null);
  const [login,setLogin]=useState(''),[password,setPassword]=useState(''),[register,setRegister]=useState(false);
  const [editing,setEditing]=useState(false),[desired,setDesired]=useState('');
  const balanceRequest=useRef(null);
  const lock=useRef(false),pending=useRef(null);
  async function run(fn){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await fn()}catch(e){setError(e.message||'Akci se nepodařilo dokončit.')}finally{lock.current=false;setBusy(false)}
  }
  async function refresh(){
    if(cloud){const next=await wallet();setName(next.accounts[0].name);setData(next)}
    else {const raw=await Storage.getItem(localKey);const next=raw?JSON.parse(raw):initialDemo();if(!raw) await save(next);else setData(next)}
  }
  async function save(next){await Storage.setItem(localKey,JSON.stringify(next));setData(next)}
  async function start(){if(!cloud||(await result(cloud.auth.getSession())).session) await refresh();setReady(true)}
  useEffect(()=>{run(start);if(!cloud)return;
    const toggle=state=>state==='active'?cloud.auth.startAutoRefresh():cloud.auth.stopAutoRefresh();
    toggle(AppState.currentState);const sub=AppState.addEventListener('change',toggle);
    return ()=>{sub.remove();cloud.auth.stopAutoRefresh()}
  },[]);
  const account=data?.accounts.find(a=>a.name===name);
  const rows=data?.history.filter(r=>r.to===name||r.from===name)||[];
  const pager=useRef(null),userDrag=useRef(false);
  const windowWidth=useWindowDimensions().width;
  const [measuredWidth,setMeasuredWidth]=useState(0);
  const width=measuredWidth||windowWidth;
  const index=tabs.findIndex(([title])=>title===tab);
  const isMainTab=Boolean(account&&ready&&index>=0);
  const inPager=isMainTab&&!isWeb;
  const selectedIndex=useRef(0);
  selectedIndex.current=Math.max(0,index);
  const reduceMotion=useRef(false);
  const headerGlow=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    let mounted=true;
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted)reduceMotion.current=value}).catch(()=>{});
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reduceMotion.current=value});
    return ()=>{mounted=false;sub?.remove()};
  },[]);
  useEffect(()=>{
    const fade=Animated.timing(headerGlow,{toValue:tab==='Přehled'?1:0,duration:reduceMotion.current?0:230,useNativeDriver:!isWeb});
    fade.start();
    return ()=>fade.stop();
  },[tab,headerGlow]);
  function go(next){
    const target=tabs.findIndex(([title])=>title===next);
    userDrag.current=false;
    if(inPager&&target>=0){
      pager.current?.scrollTo({x:target*width,animated:!reduceMotion.current});
    }
    setEditing(false);setError('');setNicknameCopied(false);setTab(next);
  }
  function openPayment(selected=null,nickname=''){
    setRecipient(selected);setTarget(nickname);setAmount('');setPaymentSection('new');go('Platby');
  }
  function showHistory(){setPaymentSection('history');go('Platby');}
  useEffect(()=>{
    const parent=parents[tab];
    if(!parent||isWeb)return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(!lock.current)go(parent);
      return true;
    });
    return ()=>subscription.remove();
  },[tab]);
  React.useLayoutEffect(()=>{
    if(inPager){
      const x=selectedIndex.current*width;
      pager.current?.scrollTo({x,animated:false});
    }
  },[inPager,width,introDone]);
  function finishSwipe(event){
    if(!userDrag.current)return;
    const target=Math.max(0,Math.min(tabs.length-1,Math.round(event.nativeEvent.contentOffset.x/width)));
    userDrag.current=false;
    if(target!==index){setEditing(false);setError('');setTab(tabs[target][0])}
  }
  function editBalance(){
    setDesired((account.balance/100).toFixed(2).replace('.',','));
    setEditing(true);setError('');
  }
  async function applyBalance(){
    const total=/^0+(?:[.,]0{1,2})?$/.test(desired.trim())?0:cents(desired);
    const expected=account.balance;
    const key=[name,expected,total].join('|');
    if(balanceRequest.current?.key!==key) balanceRequest.current={key,id:randomUUID()};
    const token=balanceRequest.current.id;
    if(cloud){
      await result(cloud.rpc('koruna_set_balance',{desired:total,expected,token}));
      await refresh();
    }else{
      await save(setDemoBalance(data,name,total,token));
    }
    balanceRequest.current=null;
    go('Přehled');
  }
  async function auth(){
    const nick=login.trim().toLowerCase();
    if(!/^[a-z][a-z0-9_]{2,19}$/.test(nick)||nick==='koruna')throw Error('Přezdívka má 3–20 znaků. Začni písmenem a použij malá písmena bez háčků, číslice nebo podtržítko.');
    if(password.length<8)throw Error('Použij alespoň 8 znaků v hesle.');
    const credentials={email:nick+'@koruna.example',password};
    const session=register?await result(cloud.auth.signUp({...credentials,options:{data:{nickname:nick}}})):await result(cloud.auth.signInWithPassword(credentials));
    if(!session.session)throw Error('Zkontroluj nastavení potvrzování e-mailů v návodu.');
    setPassword('');setShowPassword(false);await refresh()
  }
  function review(){
    if(lock.current||paymentReview)return;
    try{
      if(recipient&&/[\u0000-\u001f\u007f]/.test(recipient.name))throw Error('Zkontroluj název simulovaného příjemce.');
      const to=recipient?demoDestination(recipient):target.trim().toLowerCase().replace(/^@/,'');
      const units=cents(amount.replace(/,$/,''));
      if(!to||to===name)throw Error('Zadej přezdívku jiného účtu.');
      if(!recipient&&!/^[a-z][a-z0-9_]{2,19}$/.test(to))throw Error('Zadej platnou přezdívku příjemce.');
      if(units>account.balance)throw Error('Na účtu chybí prostředky.');
      const key=[name,to,units].join('|');
      if(pending.current?.key!==key)pending.current={key,id:randomUUID()};
      Keyboard.dismiss();
      setError('');
      setPaymentReview({from:name,to,units,recipient,id:pending.current.id,sent:false});
    }catch(e){setError(e.message)}
  }
  function confirmTransfer(){
    if(!paymentReview||paymentReview.sent||lock.current)return;
    const payment=paymentReview;
    return run(async()=>{
      if(payment.recipient&&cloud){
        const {id:logo,name:recipient_name,kind:recipient_kind}=payment.recipient;
        await result(cloud.rpc('koruna_simulate_payment',{recipient_kind,recipient_name,logo,units:payment.units,token:payment.id}));
      }else if(cloud){
        await result(cloud.rpc('koruna_send',{target:payment.to,units:payment.units,token:payment.id}));
      }else{
        const apply=payment.recipient?simulatePayment:transfer;
        await save(apply(data,payment.from,payment.to,payment.units,payment.id));
      }
      pending.current=null;
      setAmount('');setTarget('');setRecipient(null);
      setPaymentReview({...payment,sent:true});
      if(cloud){
        try{await refresh()}
        catch{setError('Platba byla zaznamenána. Přehled účtu obnov tahem dolů.')}
      }
    });
  }
  function closeTransfer(){
    if(lock.current)return;
    const sent=paymentReview?.sent;
    setPaymentReview(null);setError('');
    if(sent)showHistory();
  }
  const action=(title,fn,light=false)=><Button title={title} onPress={fn} light={light} disabled={busy}/>;
  const balanceForm=editing&&<View style={s.panel}><Text style={s.h2}>Upravit zůstatek</Text><AmountPad label="Nový celkový zůstatek v Kč" value={desired} onChangeText={setDesired}/><View style={s.tools}>{action('Uložit částku',()=>run(applyBalance))}{action('Zrušit',()=>setEditing(false),true)}</View></View>;
  async function changeAvatar(choice){
    if(cloud){await result(cloud.rpc('koruna_avatar',{choice}));await refresh();return}
    await save({...data,accounts:data.accounts.map(a=>a.name===name?{...a,avatar:choice}:a)});
  }
  const monthly=account?summarize(rows,name,'month'):null;
  const spending=monthly?monthly.totals.outgoing+[...monthly.groups.simulated.values()].reduce((sum,value)=>sum+value,0):0;
  const otherAccount=cloud?null:name==='alex'?'nina':'alex';
  const historyQuery=normalizedText(query).replace(/\s/g,'');
  const history=rows.filter(row=>{
    const incoming=row.to===name;
    const searchable=[row.from,row.to,movementLabel(incoming?row.from:row.to,incoming),money(row.amount),format(row.amount)];
    return searchable.some(value=>normalizedText(value).replace(/\s/g,'').includes(historyQuery));
  });
  function renderPage(page){return (<ScrollView key={page} nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body,!account&&{flexGrow:1,justifyContent:'center',paddingHorizontal:28}]} refreshControl={account&&!isWeb?<RefreshControl refreshing={busy} onRefresh={()=>run(refresh)}/>:undefined}>
    {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {!ready?(busy?<ActivityIndicator/>:action('Zkusit znovu',()=>run(start))):!account?<><View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:36,gap:12}}><KorunaLogo size={48}/><Text style={s.title}>Koruna</Text></View>
      <View style={{gap:14}}><Text style={s.h2}>{register?'Vytvořit účet':'Přihlášení'}</Text>
      <Field label="Přezdívka" value={login} onChangeText={setLogin} placeholder="Tvoje přezdívka"/>
      <Field label="Heslo" secureTextEntry={!showPassword} value={password} onChangeText={setPassword}/>
      <Pressable accessibilityRole="button" onPress={()=>setShowPassword(!showPassword)}><Text style={s.link}>{showPassword?'Skrýt heslo':'Zobrazit heslo'}</Text></Pressable>
      {action(register?'Založit účet':'Přihlásit se',()=>run(auth))}
      {action(register?'Už mám účet':'Vytvořit nový účet',()=>{setRegister(!register);setError('');setShowPassword(false)},true)}</View></>:<>
    {page!=='Přehled'&&<Text style={s.title}>{page}</Text>}
    {page==='Přehled'&&<>
      <OverviewHero balance={account.balance} card={accountCards(account)[0]} onPayment={()=>openPayment()}
        onReceive={()=>go('Přijmout platbu')} onCards={()=>go('Karty')}/>
      <Pressable accessibilityRole="button" onPress={()=>go('Analytika')} style={s.cardLink}>
        <View><Label>Výdaje tento měsíc</Label><Text style={s.h2}>{format(spending)}</Text></View><Text style={s.link}>Analytika ›</Text>
      </Pressable>
      <Rows rows={rows.slice(0,4)} name={name} title="Poslední pohyby" onAll={showHistory}/>
      <View style={s.quickLinks}>{action('Spoření',()=>go('Spoření'),true)}{action('Půjčka',()=>go('Půjčka'),true)}</View>
    </>}
    {page==='Přijmout platbu'&&<View style={s.panel}>
      <View style={s.identity}><Avatar account={account}/><View style={{flex:1}}>
        <Label>Tvoje přezdívka v Koruně</Label><Text selectable style={s.h2}>@{name}</Text>
      </View></View>
      <Label>{cloud?'Odesílatel ji zadá v Koruně jako příjemce virtuální platby.':'V místním demu použij tuto přezdívku při převodu z jiného demo účtu na tomto zařízení.'}</Label>
      {cloud&&action(isWeb&&!globalThis.navigator?.share?'Zkopírovat přezdívku':'Sdílet přezdívku',()=>run(async()=>{
        setNicknameCopied(await shareNickname(name)==='copied');
      }))}
      {nicknameCopied&&<Label>Přezdívka zkopírována.</Label>}
    </View>}
    {page==='Spoření'&&<Savings key={name} account={account} action={action} run={run} busy={busy} error={error} clearError={()=>setError('')} apply={async({mode,pocket,title,units,token})=>{
      const create=mode==='create',deposit=mode==='deposit';
      if(cloud){
        if(mode==='delete')await result(cloud.rpc('koruna_close_savings',{pocket,token}));
        else await result(create?cloud.rpc('koruna_open_savings',{pocket,title}):cloud.rpc('koruna_move_savings',{pocket,units,deposit,token}));
        await refresh();return;
      }
      const pockets={...account.savings};
      let balance=account.balance,history=data.history;
      if(create){
        if(!pockets[pocket])pockets[pocket]={id:pocket,title,balance:0};
      }else if(mode==='delete'){
        const saved=pockets[pocket];
        if(!saved)return;
        if(!Number.isSafeInteger(balance+saved.balance)||saved.balance<0)throw Error('Neplatný zůstatek.');
        if(history.some(row=>row.id===token))throw Error('Neplatné potvrzení.');
        balance+=saved.balance;
        delete pockets[pocket];
        if(saved.balance>0){
          const label='#save:'+pocket+':'+saved.title;
          history=[{id:token,from:label,to:name,amount:saved.balance,time:new Date().toISOString()},...history];
        }
      }else{
        if(history.some(row=>row.id===token))return;
        const saved=pockets[pocket],delta=deposit?units:-units;
        if(!saved||balance-delta<0||saved.balance+delta<0||!Number.isSafeInteger(saved.balance+delta)||!Number.isSafeInteger(balance-delta))throw Error('Zkontroluj dostupný zůstatek.');
        balance-=delta;pockets[pocket]={...saved,balance:saved.balance+delta};
        const label='#save:'+pocket+':'+saved.title;
        history=[{id:token,from:deposit?name:label,to:deposit?label:name,amount:units,time:new Date().toISOString()},...history];
      }
      await save({...data,history,accounts:data.accounts.map(a=>a.name===name?{...a,balance,savings:pockets}:a)});
    }}/>}
    {page==='Půjčka'&&<Loan account={account} lastBorrow={rows.find(r=>r.from==='#loan'&&r.to===name)?.id} action={action} run={run} busy={busy} error={error} clearError={()=>setError('')} apply={async(units,borrow,token,months)=>{
      if(cloud){await result(borrow?cloud.rpc('koruna_planned_loan',{units,months,token}):cloud.rpc('koruna_loan',{units,borrow,token}));await refresh();return}
      if(data.history.some(r=>r.id===token))return;
      const delta=borrow?units:-units,debt=(account.debt||0)+delta,balance=account.balance+delta;
      if((borrow&&account.debt)||debt<0||balance<0||!Number.isSafeInteger(balance))throw Error('Zkontroluj částku a zůstatek.');
      const row={id:token,from:borrow?'#loan':name,to:borrow?name:'#loan',amount:units,time:new Date().toISOString()};
      await save({...data,accounts:data.accounts.map(a=>a.name===name?{...a,debt,balance,loan_plan:borrow?{id:token,principal:units,months,start:row.time.slice(0,10)}:a.loan_plan}:a),history:[row,...data.history]});
    }}/>}
    {page==='Příjemci'&&<Recipients otherAccount={otherAccount} onSelect={openPayment} onManual={nickname=>openPayment(null,nickname)}/>}
    {page==='Vlastní platba'&&<MerchantPayments onSelect={openPayment}/>}
    {page==='Platby'&&<>
      <View style={s.segment}>{[['new','Nová platba'],['history','Historie']].map(([key,title])=><Pressable key={key} accessibilityRole="tab"
        accessibilityState={{selected:paymentSection===key}} disabled={busy}
        onPress={()=>{setPaymentSection(key);setError('')}} style={[s.segmentItem,paymentSection===key&&s.segmentSelected]}>
        <Text style={paymentSection===key?s.segmentOn:s.segmentOff}>{title}</Text>
      </Pressable>)}</View>
      {paymentSection==='history'?<>
        <Field label="Hledat v pohybech" placeholder="Příjemce nebo částka" value={query} onChangeText={setQuery}/>
        <Rows name={name} rows={history}/>
        {action('Analytika pohybů',()=>go('Analytika'),true)}
      </>:<>
        {recipient?<View style={s.cardLink}><RecipientMark recipient={recipient}/>
          <View style={{flex:1}}><Text style={s.h2}>{recipient.name}</Text><Label>Simulovaná platba</Label></View>
          <Pressable accessibilityRole="button" onPress={()=>go(recipient.kind==='merchant'?'Vlastní platba':'Příjemci')}><Text style={s.link}>Změnit</Text></Pressable>
        </View>:<View style={s.panel}>
          <Field label="Přezdívka příjemce" placeholder="např. nina" value={target} onChangeText={setTarget}/>
          <View style={s.tools}>{action('Vybrat příjemce',()=>go('Příjemci'),true)}
            {otherAccount&&action('@'+otherAccount,()=>setTarget(otherAccount),true)}</View>
        </View>}
        <PaymentAmount value={amount} setValue={setAmount} available={format(account.balance)}/>
        {action('Pokračovat ke kontrole →',review)}
      </>}
    </>}
    {page==='Analytika'&&<Analytics rows={rows} name={name} action={action}/>}
    {page==='Karty'&&<Cards key={name+(page===tab?'active':'hidden')} account={account} issued={rows.find(r=>r.from==='koruna'&&r.to===name)?.time} busy={busy} run={run} error={error} clearError={()=>setError('')}
      action={(title,fn,light)=>action(title,()=>run(fn),light)}
      onAdd={async(draft,token)=>{
        if(cloud){
          await result(cloud.rpc('koruna_add_card',{token,scheme:draft.scheme,shade:draft.shade,title:draft.title}));
          await refresh();
        }else{
          const id='SIM-'+token;
          const card={...draft,id,frozen:false,created:new Date().toISOString()};
          await save({...data,accounts:data.accounts.map(a=>a.name===name?{...a,cards:{...a.cards,[id]:card}}:a)});
        }
      }}
      onRemove={async card=>{
        if(cloud){
          await result(cloud.rpc('koruna_remove_card',{card_id:card.id}));
          await refresh();
          return;
        }
        const cards={...account.cards};
        delete cards[card.id];
        const updated=card.id===account.card
          ?{...account,primary_card_removed:true,frozen:true,cards}
          :{...account,cards};
        await save({...data,accounts:data.accounts.map(a=>a.name===name?updated:a)});
      }}
      onPause={async card=>{
        const paused=!card.frozen;
        const primary=card.id===account.card;
        if(cloud){
          await result(primary?cloud.rpc('koruna_card',{paused}):cloud.rpc('koruna_pause_extra_card',{card_id:card.id,paused}));
          await refresh();
        }else{
          const change=primary?{frozen:paused}:{cards:{...account.cards,[card.id]:{...card,frozen:paused}}};
          await save({...data,accounts:data.accounts.map(a=>a.name===name?{...a,...change}:a)});
        }
      }}/>}
    {page==='Profil'&&<View style={s.panel}><AvatarPicker account={account} busy={busy} choose={choice=>run(()=>changeAvatar(choice))} upload={()=>run(async()=>{const photo=await pickPhoto();if(photo)await changeAvatar(photo)})}/><Label>Majitel účtu</Label><Text style={s.h2}>@{name}</Text><Label>Tuto přezdívku může příjemce zadat při převodu.</Label>{action('Nastavení',()=>go('Nastavení'),true)}{action(cloud?'Odhlásit se':'Přepnout na @'+(name==='alex'?'nina':'alex'),()=>run(async()=>{
      if(cloud){await result(cloud.auth.signOut());setData(null)}else setName(name==='alex'?'nina':'alex');
      pending.current=null;setPaymentReview(null);setTarget('');setRecipient(null);setAmount('');setQuery('');setPaymentSection('new');go('Přehled')
    }),true)}</View>}
    {page==='Nastavení'&&<Settings dark={dark} setMode={setMode} action={action} run={run} name={name} go={go} balanceControls={<>{!editing&&action('Upravit zůstatek',editBalance,true)}{balanceForm}</>}/>}
    </>}</ScrollView>)}
  if(!introDone)return <Launch onDone={setIntroDone}/>;
  return <View style={[s.page,isWeb&&s.webPage]}>
    {account&&<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{opacity:headerGlow}]}>
      <ScreenGlow variant="header"/>
    </Animated.View>}
    <SafeAreaView style={{flex:1}}><StatusBar barStyle={dark?'light-content':'dark-content'}/>{account&&<View style={s.header}>
    {isMainTab?<Pressable accessibilityLabel="Otevřít profil a nastavení" accessibilityRole="button" onPress={()=>go('Profil')}
      style={[s.identity,{flex:1,minWidth:0}]}><Avatar account={account}/><View style={{flex:1}}>
        <Label style={dark&&tab==='Přehled'&&s.headerGlowLabel}>Koruna</Label><Text numberOfLines={1} style={s.h2}>@{name}</Text></View></Pressable>
    :<Pressable accessibilityRole="button" onPress={()=>go(parents[tab]||'Přehled')} style={s.back}>
      <Text style={s.segmentOff}>‹  Zpět</Text></Pressable>}
    <View style={s.headerTools}>
      {isWeb&&cloud&&isMainTab&&<Pressable accessibilityRole="button" accessibilityLabel="Obnovit zůstatek" disabled={busy} hitSlop={8} onPress={()=>run(refresh)}>
        <Text style={s.tag}>↻</Text>
      </Pressable>}
      <Text style={s.tag}>{cloud?'SIMULÁTOR':'MÍSTNÍ DEMO'}</Text>
    </View>
  </View>}
    {inPager?<View style={{flex:1}} onLayout={e=>{const w=e.nativeEvent.layout.width;if(w>0)setMeasuredWidth(w)}}>
      <Animated.ScrollView ref={pager} horizontal pagingEnabled disableIntervalMomentum directionalLockEnabled
        showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        scrollEnabled={!busy}
        onScrollBeginDrag={()=>{userDrag.current=true}} onMomentumScrollEnd={finishSwipe}
        onScrollEndDrag={e=>{const x=e.nativeEvent.contentOffset.x;if(Math.abs(x-width*Math.round(x/width))<0.5&&!e.nativeEvent.velocity?.x)finishSwipe(e)}}>
        {tabs.map(([title])=><View key={name+title} style={{width}} accessibilityElementsHidden={tab!==title}
          importantForAccessibility={tab===title?'auto':'no-hide-descendants'}>{renderPage(title)}</View>)}
      </Animated.ScrollView>
    </View>:renderPage(tab)}
    {paymentReview&&<TransferReview payment={paymentReview} busy={busy} error={error} onConfirm={confirmTransfer} onClose={closeTransfer}/>}
    {isMainTab&&<View style={s.nav}>{tabs.map(([title,icon])=><Pressable key={title} disabled={busy} accessibilityRole="tab"
      accessibilityLabel={title} accessibilityState={{selected:tab===title}} onPress={()=>go(title)} style={[s.navItem,tab===title&&s.active]}>
      {tab===title&&<Image source={tabGlow} resizeMode="stretch" fadeDuration={0} pointerEvents="none" accessible={false} style={s.tabGlow}/>}
      <Text style={[s.icon,tab===title&&s.activeCaption]}>{icon}</Text><Text style={[s.caption,tab===title&&s.activeCaption]}>{title}</Text>
    </Pressable>)}</View>}
    </SafeAreaView>
  </View>
}
export default function App(){
  const [dark,setDark]=useState(null);
  const [preference,setPreference]=useState('CZK');
  useEffect(()=>{
    let mounted=true;
    Promise.allSettled([Storage.getItem('koruna.theme'),Storage.getItem('koruna.displayCurrency')]).then(([theme,currency])=>{
      if(!mounted)return;
      if(currency.status==='fulfilled'&&currencies.includes(currency.value))setPreference(currency.value);
      setDark(theme.status!=='fulfilled'||theme.value!=='light');
    });
    return ()=>{mounted=false};
  },[]);
  async function changeCurrency(value){
    if(!currencies.includes(value))return;
    await Storage.setItem('koruna.displayCurrency',value);setPreference(value);
  }
  async function setMode(value){
    await Storage.setItem('koruna.theme',value?'dark':'light');setDark(value);
  }
  if(dark===null)return null;
  return <SafeAreaProvider><Theme.Provider value={dark}><CurrencyProvider preference={preference} setPreference={changeCurrency}><Bank dark={dark} setMode={setMode}/></CurrencyProvider></Theme.Provider></SafeAreaProvider>;
}
const lightStyles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#edf0fa'},
  webPage:{width:'100%',maxWidth:570,alignSelf:'center',minHeight:0},
  header:{paddingHorizontal:20,paddingVertical:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
  headerTools:{flexDirection:'row',alignItems:'center',gap:8},
  headerGlowLabel:{color:'#dce8ff'},
  identity:{flexDirection:'row',alignItems:'center',gap:10},
  tag:{fontSize:10,letterSpacing:1,fontWeight:'800',backgroundColor:'#e0e5f8',color:'#3c4975',padding:9,borderRadius:11},
  body:{paddingHorizontal:19,paddingTop:10,paddingBottom:22,gap:15},
  title:{fontSize:34,fontWeight:'800',letterSpacing:-1.45,color:'#13182e'},
  h2:{fontSize:19,fontWeight:'700',color:'#13182e'},
  bold:{fontWeight:'700',color:'#13182e'},
  label:{fontSize:13,color:'#505d79',lineHeight:19},
  hint:{color:'#505d79'},
  input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#d0d7ec',padding:13,borderRadius:13,fontSize:16,color:'#13182e'},
  panel:{padding:15,borderRadius:20,gap:12,backgroundColor:'#fff',borderWidth:1,borderColor:'#d0d7ec'},
  lineItem:{flexDirection:'row',justifyContent:'space-between',gap:10},
  tools:{flexDirection:'row',flexWrap:'wrap',gap:8},
  quickLinks:{flexDirection:'row',flexWrap:'wrap',gap:8},
  positive:{color:'#126553'},negative:{color:'#963948'},
  button:{backgroundColor:'#3c428c',minHeight:48,borderRadius:15,padding:12,alignItems:'center',justifyContent:'center'},
  light:{backgroundColor:'#e5e9f8'},buttonText:{color:'#fff',fontSize:15,fontWeight:'700'},secondaryText:{color:'#222950'},
  link:{color:'#3c428c',fontWeight:'700',paddingVertical:8},
  cardLink:{backgroundColor:'#e5e9f8',padding:14,borderRadius:17,gap:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  section:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:5},
  ledger:{padding:15,borderRadius:22,gap:6,backgroundColor:'#f8f9ff'},
  ledgerTitle:{fontSize:17,fontWeight:'800',color:'#171d38'},
  ledgerLink:{fontSize:13,fontWeight:'700',color:'#40498d',paddingVertical:8},
  ledgerText:{fontSize:14,color:'#171d38',fontWeight:'700'},
  ledgerLabel:{fontSize:12,color:'#56617d',lineHeight:17},
  ledgerAmount:{maxWidth:'45%',fontWeight:'700',fontSize:14,color:'#232943',fontVariant:['tabular-nums']},
  row:{flexDirection:'row',gap:10,alignItems:'center',minHeight:52,borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#dce1f0',paddingVertical:7},
  arrow:{fontSize:18,color:'#3f4984',backgroundColor:'#e6e9fa',width:38,lineHeight:38,borderRadius:14,overflow:'hidden',textAlign:'center'},
  error:{backgroundColor:'#ffe7eb',padding:12,borderRadius:12,color:'#832338'},
  segment:{borderRadius:17,flexDirection:'row',backgroundColor:'#dfe5f6',padding:4,gap:4},
  segmentItem:{flex:1,minHeight:42,alignItems:'center',justifyContent:'center',borderRadius:13,paddingHorizontal:5},
  segmentSelected:{backgroundColor:'#3c428c'},segmentOn:{color:'#fff',fontWeight:'800'},segmentOff:{color:'#465174',fontWeight:'700'},
  back:{minHeight:42,minWidth:74,paddingHorizontal:12,borderRadius:14,justifyContent:'center',backgroundColor:'#e5e9f8'},
  nav:{alignSelf:'center',flexDirection:'row',width:'90%',maxWidth:380,marginTop:4,marginBottom:6,padding:5,gap:4,backgroundColor:'#111a35',borderRadius:24,borderWidth:1,borderColor:'#3c4b73'},
  navItem:{flex:1,minHeight:43,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:5,borderRadius:18,borderWidth:1,borderColor:'transparent'},
  icon:{fontSize:19,lineHeight:21,color:'#bbc6e5',fontWeight:'700'},caption:{fontSize:11,fontWeight:'700',color:'#bbc6e5'},
  active:{backgroundColor:'#263f7c',borderColor:'#90b9ff',boxShadow:'0px 0px 14px #4e8dff8c'},activeCaption:{color:'#fff'},
  tabGlow:{position:'absolute',width:'118%',height:63,alignSelf:'center'}
});

const nightSurface='#141c32',nightInk='#f6f7ff',nightMuted='#aebad6';
const overrides={
  page:{backgroundColor:'#0b1020'},panel:{backgroundColor:nightSurface,borderColor:'#303c59'},title:{color:nightInk},h2:{color:nightInk},bold:{color:nightInk},label:{color:nightMuted},
  hint:{color:nightMuted},input:{color:nightInk,backgroundColor:nightSurface,borderColor:'#303c59'},
  positive:{color:'#a7e6cc'},negative:{color:'#ffabb8'},button:{backgroundColor:'#c3c6ff'},buttonText:{color:'#1b2145'},
  light:{backgroundColor:'#202a46'},secondaryText:{color:nightInk},cardLink:{backgroundColor:'#202a46'},tag:{backgroundColor:'#202a46',color:'#c6cff1'},
  link:{color:'#c3c6ff'},back:{backgroundColor:'#202a46'},segment:{backgroundColor:'#141c32'},segmentSelected:{backgroundColor:'#c3c6ff'},
  segmentOn:{color:'#1b2145'},segmentOff:{color:nightMuted},error:{backgroundColor:'#422136',color:'#ffc0cc'}
};
const darkStyles={...lightStyles};
for(const [key,value] of Object.entries(overrides))darkStyles[key]=StyleSheet.flatten([lightStyles[key],value]);
function useStyles(){return useDark()?darkStyles:lightStyles}
