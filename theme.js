import {createContext,useContext} from 'react';
export const Theme=createContext(false);
export const useDark=()=>useContext(Theme);

const light={page:'#edf0fa',surface:'#ffffff',raised:'#e5e9f8',ink:'#13182e',muted:'#505d79',line:'#d0d7ec',accent:'#3c428c',onAccent:'#ffffff'};
const dark={page:'#0b1020',surface:'#141c32',raised:'#202a46',ink:'#f6f7ff',muted:'#aebad6',line:'#303c59',accent:'#c3c6ff',onAccent:'#1b2145'};
export const usePalette=()=>useDark()?dark:light;
