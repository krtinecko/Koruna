import 'react-native-url-polyfill/auto';
import Storage from 'expo-sqlite/kv-store';
import {createClient} from '@supabase/supabase-js';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloud=url && key ? createClient(url,key,{auth:{storage:Storage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}) : null;
export async function result(request) {
  const {data,error}=await request;
  if(error) throw Error(error.message);
  return data;
}
export async function wallet() {
  const data=await result(cloud.rpc('koruna_wallet'));
  return {accounts:[data.account],history:data.history};
}
