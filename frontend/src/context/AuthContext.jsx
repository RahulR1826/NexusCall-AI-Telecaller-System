import {createContext,useContext,useEffect,useState} from 'react';
import api from '../services/api';
const AuthContext=createContext(null);
export function AuthProvider({children}){
  const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
  useEffect(()=>{api.get('/auth/me').then(r=>setUser(r.data.user)).catch(()=>setUser(null)).finally(()=>setLoading(false));const expired=()=>setUser(null);window.addEventListener('voiceiq:unauthorized',expired);return()=>window.removeEventListener('voiceiq:unauthorized',expired);},[]);
  const login=async(form,setup=false)=>{const {data}=await api.post(setup?'/auth/setup':'/auth/login',form);setUser(data.user);return data.user;};
  const logout=async()=>{await api.post('/auth/logout');setUser(null);};
  return <AuthContext.Provider value={{user,loading,login,logout}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
