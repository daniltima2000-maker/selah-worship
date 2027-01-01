import {useEffect,useRef,useState} from 'react';
import {playingSongAfter,playbackForNavigation,type BridgeCommand} from './service-playback';

const preference='selah_service_playback';
export function useServicePlayback(eventId:string|undefined,canControl:boolean,send:(command:BridgeCommand)=>Promise<void>){
  const [enabled,setEnabledState]=useState(()=>typeof window!=='undefined'&&localStorage.getItem(preference)!=='0');
  const enabledRef=useRef(enabled),pending=useRef(false),lastTap=useRef(0);
  const currentEvent=useRef(eventId);currentEvent.current=eventId;
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[playingSong,setPlayingSong]=useState<number|null>(null),playingSongRef=useRef<number|null>(null);
  useEffect(()=>{setError('');playingSongRef.current=null;setPlayingSong(null)},[eventId]);
  const setEnabled=(value:boolean)=>{enabledRef.current=value;setEnabledState(value);localStorage.setItem(preference,value?'1':'0');setError('')};
  const run=async(command:BridgeCommand)=>{
    if(!canControl||!enabledRef.current||pending.current||Date.now()-lastTap.current<350)return;
    const requestedEvent=eventId;
    pending.current=true;lastTap.current=Date.now();setBusy(true);setError('');
    const previousPlayingSong=playingSongRef.current,nextPlayingSong=playingSongAfter(command);
    playingSongRef.current=nextPlayingSong;setPlayingSong(nextPlayingSong);
    try{await send(command)}
    catch(err){if(currentEvent.current===requestedEvent){playingSongRef.current=previousPlayingSong;setPlayingSong(previousPlayingSong);setError(err instanceof Error?err.message:'Не удалось передать команду в Bridge.')}}
    finally{pending.current=false;setBusy(false)}
  };
  const play=(position:number)=>{
    try{const command=playbackForNavigation(position,canControl,enabledRef.current);if(command)void run(command)}
    catch(err){setError(err instanceof Error?err.message:'Неверный номер песни.')}
  };
  return {enabled,setEnabled,busy,error,playingSong,play,pause:()=>void run({action:'abletonStop'}),canNavigate:()=>!pending.current&&Date.now()-lastTap.current>=350};
}
