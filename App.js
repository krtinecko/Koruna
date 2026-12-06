import {AmountPad} from './AmountPad';
import {Theme,useDark} from './theme';
import {Cards} from './Cards';
import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,Pressable,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import Storage from 'expo-sqlite/kv-store';
import {randomUUID} from 'expo-crypto';
import {cents,initialDemo,money,transfer,setDemoBalance} from './bank.mjs';
import {cloud,result,wallet} from './cloud';

const tabs=[['Přehled','◈'],['Platby','⇄'],['Historie','◷'],['Karty','▤'],['Profil','◎']];
const localKey='koruna.demo.v1';
function Label({children,style}) {const s=useStyles();return <Text style={[s.label,style]}>{children}</Text>}
function Button({title,onPress,light=false,disabled=false}) {
  const s=useStyles();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,light&&s.light,(disabled||pressed)&&{opacity:0.6}]}><Text style={[s.buttonText,light&&s.secondaryText]}>{title}</Text></Pressable>
}
function Field({label,...props}) {
  const s=useStyles();
  return <View style={{gap:6}}><Label>{label}</Label><TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} placeholderTextColor={s.hint.color} style={s.input} {...props}/></View>
}
function Rows({rows,name}) {
  const s=useStyles();
  if(!rows.length) return <Label>Žádné odpovídající pohyby.</Label>;
  return <View style={s.panel}>{rows.map(row=>{
    const incoming=row.to===name;
    const other=incoming?row.from:row.to;
    return <View key={row.id} style={s.row}><Text style={s.arrow}>{incoming?'↙':'↗'}</Text><View style={{flex:1}}><Text style={s.bold}>{other==='#loan'?(incoming?'Čerpání půjčky':'Splátka půjčky'):other.startsWith('#save:')?'Spoření · '+other.split(':').slice(2).join(':'):other==='#sim'?'Úprava zůstatku':other==='koruna'?'Startovní vklad':'@'+other}</Text><Label>{new Date(row.time).toLocaleDateString('cs-CZ')}</Label></View><Text style={[s.bold,{color:incoming?s.positive.color:s.negative.color}]}>{incoming?'+':'−'}{money(row.amount)}</Text></View>
  })}</View>
}
function Settings({dark,setMode,action,run,name,go,balanceControls}){
  const s=useStyles();
  const [old,setOld]=useState(''),[next,setNext]=useState(''),[again,setAgain]=useState('');
  async function changePassword(){
    if(!old)throw Error('Zadej současné heslo.');
    if(next.length<8)throw Error('Nové heslo musí mít alespoň 8 znaků.');
    if(next!==again)throw Error('Nová hesla se neshodují.');
    if(next===old)throw Error('Zvol jiné heslo než dosud.');
    await result(cloud.auth.signInWithPassword({email:name+'@koruna.example',password:old}));
    await result(cloud.auth.updateUser({password:next,current_password:old}));
    setOld('');setNext('');setAgain('');
    Alert.alert('Heslo změněno','Příště se přihlas novým heslem.');
  }
  return <><View style={s.panel}><Text style={s.h2}>Vzhled aplikace</Text><View style={s.tools}>
    {action(dark?'Světlý':'✓ Světlý',()=>run(()=>setMode(false)),dark)}
    {action(dark?'✓ Tmavý':'Tmavý',()=>run(()=>setMode(true)),!dark)}
    </View></View>
    {balanceControls}
    {cloud?<View style={s.panel}><Text style={s.h2}>Změna hesla</Text>
      <Field label="Současné heslo" secureTextEntry value={old} onChangeText={setOld}/>
      <Field label="Nové heslo" secureTextEntry value={next} onChangeText={setNext}/>
      <Field label="Zopakuj nové heslo" secureTextEntry value={again} onChangeText={setAgain}/>
      {action('Uložit nové heslo',()=>run(changePassword))}
    </View>:<Label>Heslo můžeš změnit u online účtu.</Label>}
    {action('Zpět na profil',()=>go('Profil'),true)}</>;
}
function Loan({account,action,run,apply}){
  const s=useStyles(),debt=account.debt||0;
  const [mode,setMode]=useState(null),[amount,setAmount]=useState('');
  const pending=useRef(null);
  function open(){setMode(debt?'repay':'borrow');setAmount('');pending.current=null}
  function review(){
    const units=cents(amount),borrow=mode==='borrow';
    if(borrow&&debt)throw Error('Nejdřív splať aktuální půjčku.');
    if(!borrow&&(units>debt||units>account.balance))throw Error('Splátka přesahuje dluh nebo dostupný zůstatek.');
    const key=mode+'-'+units;
    if(pending.current?.key!==key)pending.current={key,token:randomUUID()};
    const token=pending.current.token;
    Alert.alert(borrow?'Potvrdit virtuální půjčku?':'Potvrdit splátku?',
      (borrow?'Na účet dostaneš ':'Z běžného účtu se odečte ')+money(units)+'. Zbývající dluh bude '+money(borrow?units:debt-units)+'.',
      [{text:'Zpět',style:'cancel'},{text:'Potvrdit',onPress:()=>run(async()=>{
        await apply(units,borrow,token);setMode(null);setAmount('');pending.current=null;
      })}]);
  }
  return <View style={s.panel}><Text style={s.h2}>Virtuální půjčka</Text><Label>{debt?'Zbývá splatit':'Bez úroků a poplatků · splácení kdykoliv'}</Label>
    {debt>0&&<Text style={s.h2}>{money(debt)}</Text>}
    {mode?<><AmountPad label={mode==='borrow'?'Výše půjčky':'Výše splátky'} value={amount} onChangeText={setAmount}/>
      <View style={s.tools}>{action('Zkontrolovat',()=>run(review))}{action('Zrušit',()=>setMode(null),true)}</View></>:action(debt?'Splatit část nebo vše':'Zadat výši půjčky',open,true)}</View>;
}
function Savings({account,action,run,apply}){
  const s=useStyles();
  const [form,setForm]=useState(null),[input,setInput]=useState('');
  const pending=useRef(null);
  const pockets=Object.values(account.savings||{}).sort((a,b)=>a.title.localeCompare(b.title,'cs')||a.id.localeCompare(b.id));
  function open(mode,pocket){
    setForm({mode,pocket});setInput('');pending.current=null;
  }
  async function submit(){
    const create=form.mode==='create';
    const title=create?input.trim():form.pocket.title;
    if(create&&(!title||title.length>32))throw Error('Zadej název spoření (1–32 znaků).');
    const units=create?0:cents(input);
    const key=JSON.stringify([form.mode,form.pocket?.id,title,units]);
    if(pending.current?.key!==key)pending.current={key,id:randomUUID()};
    await apply({mode:form.mode,pocket:form.pocket?.id||pending.current.id,title,units,token:pending.current.id});
    setForm(null);setInput('');pending.current=null;
  }
  return <><View style={s.section}><Text style={s.h2}>Spořicí účty</Text>{action('+ Přidat',()=>open('create'),true)}</View>
    {pockets.map(p=><View key={p.id} style={s.panel}><Label>Spořicí účet</Label><Text style={s.h2}>{p.title}</Text>
      <Text style={s.bold}>{money(p.balance)}</Text><View style={s.tools}>
      {action('Vložit',()=>open('deposit',p))}{action('Vybrat',()=>open('withdraw',p),true)}</View></View>)}
    {form&&<View style={s.panel}><Text style={s.h2}>{form.mode==='create'?'Nový spořicí účet':form.pocket.title}</Text>
      {form.mode==='create'?<Field label="Název spoření" maxLength={32} placeholder="Např. Na nový počítač" value={input} onChangeText={setInput}/>:<>
      <Label>{form.mode==='deposit'?'Z běžného účtu na spoření':'Ze spoření na běžný účet'}</Label>
      <AmountPad label="Částka v Kč" value={input} onChangeText={setInput}/></>}
      <View style={s.tools}>{action(form.mode==='create'?'Založit účet':'Potvrdit převod',()=>run(submit))}{action('Zrušit',()=>setForm(null),true)}</View></View>}</>;
}
function Bank({dark,setMode}){
  const s=useStyles();
  const [data,setData]=useState(null),[name,setName]=useState('alex'),[tab,setTab]=useState('Přehled');
  const [busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState('');
  const [target,setTarget]=useState(''),[amount,setAmount]=useState(''),[query,setQuery]=useState('');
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
  function go(next){setEditing(false);setError('');setTab(next)}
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
    setPassword('');await refresh()
  }
  function review(){try{
    const to=target.trim().toLowerCase().replace(/^@/,'');const units=cents(amount);
    if(!to||to===name)throw Error('Zadej přezdívku jiného účtu.');
    if(units>account.balance)throw Error('Na účtu chybí prostředky.');
    const key=[name,to,units].join('|');
    if(pending.current?.key!==key) pending.current={key,id:randomUUID()};
    const id=pending.current.id;
    Alert.alert('Potvrdit převod?',money(units)+' pro @'+to,[{text:'Zpět',style:'cancel'},{text:'Odeslat',onPress:()=>run(async()=>{
      if(cloud){await result(cloud.rpc('koruna_send',{target:to,units,token:id}));await refresh()}
      else await save(transfer(data,name,to,units,id));
      pending.current=null;setAmount('');setTarget('');go('Historie');
    })}])
  }catch(e){setError(e.message)}}
  const action=(title,fn,light=false)=><Button title={title} onPress={fn} light={light} disabled={busy}/>;
  const balanceForm=editing&&<View style={s.panel}><Text style={s.h2}>Upravit zůstatek</Text><AmountPad label="Nový celkový zůstatek v Kč" value={desired} onChangeText={setDesired}/><View style={s.tools}>{action('Uložit částku',()=>run(applyBalance))}{action('Zrušit',()=>setEditing(false),true)}</View></View>;
  return <SafeAreaView style={s.page}><StatusBar barStyle={dark?"light-content":"dark-content"}/><View style={s.header}><View style={s.identity}><Text style={s.mark}>K</Text><View><Text style={s.logo}>Koruna</Text><Label>{account?'@'+name:'Osobní účet'}</Label></View></View><Text style={s.tag}>{cloud?'ONLINE SIMULÁTOR':'LOKÁLNÍ DEMO'}</Text></View>
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.body} refreshControl={account?<RefreshControl refreshing={busy} onRefresh={()=>run(refresh)}/>:undefined}>
    {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {!ready?(busy?<ActivityIndicator/>:action('Zkusit znovu',()=>run(start))):!account?<><Text style={s.title}>{register?'Vytvořit účet':'Vítej v Koruně'}</Text><Label>Pro simulátor si zvol fiktivní přezdívku.</Label><Field label="Přezdívka" value={login} onChangeText={setLogin}/><Field label="Heslo" secureTextEntry value={password} onChangeText={setPassword}/>{action(register?'Založit účet':'Přihlásit se',()=>run(auth))}{action(register?'Už mám účet':'Vytvořit nový účet',()=>setRegister(!register),true)}</>:<>
    <Text style={s.title}>{tab==='Přehled'?'Moje finance':tab}</Text>
    {tab==='Přehled'&&<><View style={s.hero}><View style={s.section}><Text style={s.mint}>Běžný účet</Text><Text style={s.pill}>CZK</Text></View><Text adjustsFontSizeToFit numberOfLines={1} style={s.balance}>{money(account.balance)}</Text><Label>Disponibilní virtuální zůstatek</Label><View style={s.tools}>{action('↗  Platba',()=>go('Platby'))}{action('Upravit zůstatek',editBalance,true)}</View></View>
    {balanceForm}
    <Savings key={name} account={account} action={action} run={run} apply={async({mode,pocket,title,units,token})=>{
      const create=mode==='create',deposit=mode==='deposit';
      if(cloud){
        await result(create?cloud.rpc('koruna_open_savings',{pocket,title}):cloud.rpc('koruna_move_savings',{pocket,units,deposit,token}));
        await refresh();return;
      }
      const pockets={...account.savings};
      let balance=account.balance,history=data.history;
      if(create){
        if(!pockets[pocket])pockets[pocket]={id:pocket,title,balance:0};
      }else{
        if(history.some(row=>row.id===token))return;
        const saved=pockets[pocket],delta=deposit?units:-units;
        if(!saved||balance-delta<0||saved.balance+delta<0||!Number.isSafeInteger(saved.balance+delta)||!Number.isSafeInteger(balance-delta))throw Error('Zkontroluj dostupný zůstatek.');
        balance-=delta;pockets[pocket]={...saved,balance:saved.balance+delta};
        const label='#save:'+pocket+':'+saved.title;
        history=[{id:token,from:deposit?name:label,to:deposit?label:name,amount:units,time:new Date().toISOString()},...history];
      }
      await save({...data,history,accounts:data.accounts.map(a=>a.name===name?{...a,balance,savings:pockets}:a)});
    }}/>
    <Loan account={account} action={action} run={run} apply={async(units,borrow,token)=>{
      if(cloud){await result(cloud.rpc('koruna_loan',{units,borrow,token}));await refresh();return}
      if(data.history.some(r=>r.id===token))return;
      const delta=borrow?units:-units,debt=(account.debt||0)+delta,balance=account.balance+delta;
      if((borrow&&account.debt)||debt<0||balance<0||!Number.isSafeInteger(balance))throw Error('Zkontroluj částku a zůstatek.');
      const row={id:token,from:borrow?'#loan':name,to:borrow?name:'#loan',amount:units,time:new Date().toISOString()};
      await save({...data,accounts:data.accounts.map(a=>a.name===name?{...a,debt,balance}:a),history:[row,...data.history]});
    }}/>
    <Pressable accessibilityRole="button" onPress={()=>go('Karty')} style={s.cardLink}><View><Text style={s.h2}>Moje karty</Text><Label>Počet karet: {1+Object.keys(account.cards||{}).length}</Label></View><Text style={s.cardIcon}>K  /</Text></Pressable><View style={s.section}><Text style={s.h2}>Poslední pohyby</Text><Pressable onPress={()=>go('Historie')}><Text style={s.link}>Celá historie →</Text></Pressable></View><Rows rows={rows.slice(0,3)} name={name}/></>}
    {tab==='Platby'&&<><Label>K dispozici máš {money(account.balance)}.</Label><View style={s.panel}><Field label="Přezdívka příjemce" placeholder="např. nina" value={target} onChangeText={setTarget}/>{!cloud&&action('Vybrat @'+(name==='alex'?'nina':'alex'),()=>setTarget(name==='alex'?'nina':'alex'),true)}<AmountPad label="Částka v Kč" value={amount} onChangeText={setAmount}/>{action('Zkontrolovat převod →',review)}</View></>}
    {tab==='Historie'&&<><Field label="Hledat v pohybech" placeholder="Přezdívka nebo částka" value={query} onChangeText={setQuery}/><Rows name={name} rows={rows.filter(r=>[r.from,r.to,money(r.amount).replace(/\s/g,''),r.from==='#sim'||r.to==='#sim'?'úprava zůstatku':r.from==='koruna'?'startovní vklad':''].join(' ').includes(query.trim().toLowerCase().replace(/\s/g,'')))}/></>}
    {tab==='Karty'&&<Cards key={name} account={account} issued={rows.find(r=>r.from==='koruna'&&r.to===name)?.time} busy={busy}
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
    {tab==='Profil'&&<View style={s.panel}><Label>Majitel účtu</Label><Text style={s.h2}>@{name}</Text><Label>Tuto přezdívku může příjemce zadat při převodu.</Label>{action('Nastavení',()=>go('Nastavení'),true)}{action(cloud?'Odhlásit se':'Přepnout na @'+(name==='alex'?'nina':'alex'),()=>run(async()=>{
      if(cloud){await result(cloud.auth.signOut());setData(null)}else setName(name==='alex'?'nina':'alex');
      pending.current=null;setTarget('');setAmount('');setQuery('');go('Přehled')
    }),true)}</View>}
    {tab==='Nastavení'&&<Settings dark={dark} setMode={setMode} action={action} run={run} name={name} go={go} balanceControls={<>{!editing&&action('Upravit zůstatek',editBalance,true)}{balanceForm}</>}/>}
    </>}</ScrollView>
    {ready&&account&&<View style={s.nav}>{tabs.map(([title,icon])=><Pressable key={title} disabled={busy} accessibilityRole="tab" accessibilityState={{selected:tab===title}} onPress={()=>go(title)} style={s.navItem}><Text style={[s.icon,tab===title&&s.active]}>{icon}</Text><Text style={[s.caption,tab===title&&s.activeCaption]}>{title}</Text></Pressable>)}</View>}
  </SafeAreaView>
}
export default function App(){
  const [dark,setDark]=useState(null);
  useEffect(()=>{Storage.getItem('koruna.theme').then(value=>setDark(value==='dark')).catch(()=>setDark(false))},[]);
  async function setMode(value){
    await Storage.setItem('koruna.theme',value?'dark':'light');setDark(value);
  }
  if(dark===null)return null;
  return <SafeAreaProvider><Theme.Provider value={dark}><Bank dark={dark} setMode={setMode}/></Theme.Provider></SafeAreaProvider>;
}
const lightStyles=StyleSheet.create({
  hint:{color:'#66776e'},positive:{color:'#136541'},negative:{color:'#ab3035'},secondaryText:{color:'#25241f'},activeCaption:{color:'#765900'},
  identity:{flexDirection:'row',alignItems:'center',gap:10},mark:{fontWeight:'900',fontSize:23,backgroundColor:'#ffdf00',color:'#232421',paddingHorizontal:13,paddingVertical:6,borderRadius:14},pill:{color:'#393a35',backgroundColor:'#f2f1e9',paddingHorizontal:10,paddingVertical:4,borderRadius:12},tools:{flexDirection:'row',flexWrap:'wrap',gap:8},cardLink:{backgroundColor:'#fff0c1',padding:18,borderRadius:17,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},cardIcon:{backgroundColor:'#282927',paddingHorizontal:17,paddingVertical:10,color:'#ffe800',fontWeight:'900',borderRadius:7},
  page:{flex:1,backgroundColor:'#f7f6f1'},header:{paddingHorizontal:22,paddingVertical:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},logo:{fontSize:27,fontWeight:'900',letterSpacing:-1.6,color:'#242522'},tag:{fontSize:10,letterSpacing:1,fontWeight:'700',backgroundColor:'#eeede6',color:'#515149',padding:8,borderRadius:10},
  body:{padding:20,paddingBottom:36,gap:16},title:{fontSize:34,fontWeight:'800',letterSpacing:-1.4,color:'#252622'},hero:{overflow:'hidden',padding:20,gap:10,borderRadius:18,backgroundColor:'#ffffff'},ring:{position:'absolute',height:280,width:230,borderWidth:2,borderColor:'#dbab4855',borderRadius:115,transform:[{rotate:'30deg'}]},mint:{fontSize:13,fontWeight:'600',color:'#373832'},balance:{fontSize:39,color:'#222320',fontWeight:'700',letterSpacing:-1.4},
  button:{backgroundColor:'#ffe500',minHeight:49,borderRadius:15,padding:12,alignItems:'center',justifyContent:'center'},light:{backgroundColor:'#f2f1eb'},buttonText:{color:'#25241f',fontSize:16,fontWeight:'700'},section:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8},h2:{fontSize:21,fontWeight:'700',color:'#252622'},link:{color:'#765900',fontWeight:'700',paddingVertical:8},panel:{padding:16,borderRadius:20,gap:14,backgroundColor:'white'},row:{flexDirection:'row',gap:10,alignItems:'center',paddingVertical:7},bold:{fontWeight:'700',color:'#252622'},arrow:{fontSize:20,color:'#443700',backgroundColor:'#ffe34a',padding:9,borderRadius:14},label:{fontSize:14,color:'#696a61'},input:{backgroundColor:'white',borderWidth:1,borderColor:'#cadaCF',padding:13,borderRadius:12,fontSize:17,color:'#173624'},error:{backgroundColor:'#ffdfd6',padding:12,borderRadius:12,color:'#832917'},
  nav:{flexDirection:'row',borderTopWidth:1,borderColor:'#dbe3da',paddingVertical:7,backgroundColor:'white'},navItem:{flex:1,alignItems:'center',gap:3},icon:{fontSize:21,color:'#585850',paddingHorizontal:12,borderRadius:12},active:{backgroundColor:'#fff29a',color:'#272722'},caption:{fontSize:11,fontWeight:'600',color:'#585850'}
});

const nightSurface='#222428',nightInk='#f4f3ed',nightMuted='#b9bdc1';
const overrides={
  page:{backgroundColor:'#141518'},panel:{backgroundColor:nightSurface},hero:{backgroundColor:nightSurface},
  nav:{backgroundColor:nightSurface,borderColor:'#414348'},logo:{color:nightInk},title:{color:nightInk},h2:{color:nightInk},
  bold:{color:nightInk},mint:{color:nightMuted},balance:{color:nightInk},label:{color:nightMuted},
  hint:{color:nightMuted},input:{color:nightInk,backgroundColor:'#282b30',borderColor:'#585c62'},
  positive:{color:'#93e6aa'},negative:{color:'#ffa1a5'},light:{backgroundColor:'#3c3e43'},secondaryText:{color:nightInk},
  cardLink:{backgroundColor:'#413b25'},tag:{backgroundColor:'#333538',color:nightMuted},
  pill:{backgroundColor:'#36383c',color:nightInk},link:{color:'#ffe66c'},arrow:{color:'#ffe66c',backgroundColor:'#403a25'},
  icon:{color:nightMuted},active:{color:'#29271e',backgroundColor:'#ffe66c'},caption:{color:nightMuted},activeCaption:{color:'#ffe66c'}
};
const darkStyles={...lightStyles};
for(const [key,value] of Object.entries(overrides))darkStyles[key]=StyleSheet.flatten([lightStyles[key],value]);
function useStyles(){return useDark()?darkStyles:lightStyles}
