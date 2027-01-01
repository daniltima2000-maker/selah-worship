'use client';
import { useEffect,useRef,useState } from 'react';

type MidiOutput={id:string;name?:string;send:(data:number[])=>void};
type MidiAccess={outputs:Map<string,MidiOutput>};
type NavigatorWithMidi=Navigator&{requestMIDIAccess?:()=>Promise<MidiAccess>};
const LAST_COMMAND='selah_ableton_last_command';

export default function AbletonBridge({poll}:{poll?:()=>Promise<number>}){
  const [access,setAccess]=useState<MidiAccess|null>(null),[outputId,setOutputId]=useState(''),[enabled,setEnabled]=useState(false),[error,setError]=useState('');
  const last=useRef(typeof window==='undefined'?0:Number(localStorage.getItem(LAST_COMMAND)||0));
  const outputs=access?[...access.outputs.values()]:[];
  const send=()=>{const output=outputs.find(x=>x.id===outputId);if(!output)return;output.send([0x9f,127,127]);setTimeout(()=>output.send([0x8f,127,0]),80)};
  const connect=async()=>{try{const midi=await (navigator as NavigatorWithMidi).requestMIDIAccess?.();if(!midi)throw new Error('Откройте сайт в Chrome или Edge на Mac');setAccess(midi);const first=[...midi.outputs.values()][0];if(first)setOutputId(first.id);setError('')}catch(e){setError(e instanceof Error?e.message:'Не удалось подключить MIDI')}};
  const toggle=async()=>{if(enabled){setEnabled(false);return}try{const current=await poll?.()||0;last.current=current;localStorage.setItem(LAST_COMMAND,String(current));setEnabled(true)}catch{setError('Не удалось включить Bridge')}};
  useEffect(()=>{if(!enabled||!poll||!outputId)return;let busy=false;const timer=setInterval(async()=>{if(busy)return;busy=true;try{const command=await poll();if(command>last.current){last.current=command;localStorage.setItem(LAST_COMMAND,String(command));send()}}catch{}finally{busy=false}},700);return()=>clearInterval(timer)},[enabled,poll,outputId,access]);
  return <details className="ableton-bridge"><summary>Ableton Bridge</summary><p>Откройте режим служения на Mac в Chrome. Один MIDI-сигнал запускает выбранную сцену, после чего Ableton выбирает следующую.</p>{!access?<button className="outline" onClick={connect}>Подключить MIDI</button>:<><label>MIDI-выход<select value={outputId} onChange={e=>setOutputId(e.target.value)}>{outputs.map(x=><option value={x.id} key={x.id}>{x.name||x.id}</option>)}</select></label><div className="row-actions"><button className="outline" onClick={send} disabled={!outputId}>Тест MIDI</button><button className={enabled?'gold':'outline'} onClick={toggle} disabled={!outputId}>{enabled?'Bridge включён':'Включить Bridge'}</button></div></>}{error?<p className="muted">{error}</p>:null}</details>
}
