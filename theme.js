import {createContext,useContext} from 'react';
export const Theme=createContext(false);
export const useDark=()=>useContext(Theme);
