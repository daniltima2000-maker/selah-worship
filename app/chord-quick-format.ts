type Part={base:string;number:string;lines:string[];count:number;numbers:string[]};

const headingPattern=/^((?:\d+\s+)?(?:post\s*[- ]?chorus|пост\s*[- ]?припев|pre\s*[- ]?chorus|пред\s*[- ]?припев|предприпев|verse|куплет|chorus|припев|refrain|bridge|brid|бридж|мост|intro|интро|вступление|interlude|instrumental|inst|проигрыш|tag|тег|outro|ending|аутро|концовка|финал|solo|соло)(?:\s*\/\s*(?:instrumental|inst|проигрыш))?(?:\s+\d+)?)\s*(?::|—|–|-)?\s*(.*)$/i;
const chordPattern=/[A-H](?:#|b)?(?:(?:maj|min|sus|dim|aug|add|m)\d*|\d*)?(?:\/[A-H](?:#|b)?)?(?:\(\d+\))?/g;

function partName(raw:string){
  const clean=raw.toLowerCase().replace(/[—–-]+/g,' ').replace(/\s+/g,' ').trim();
  const number=clean.match(/\d+/)?.[0]||'';
  if(/post\s*chorus|пост\s*припев/.test(clean))return{base:'Post-Chorus',number};
  if(/pre\s*chorus|пред\s*припев|предприпев/.test(clean))return{base:'Pre-Chorus',number};
  if(/verse|куплет/.test(clean))return{base:'Verse',number};
  if(/chorus|припев|refrain/.test(clean))return{base:'Chorus',number};
  if(/bridge|brid|бридж|мост/.test(clean))return{base:/instrumental|inst|проигрыш/.test(clean)?'Bridge / Instrumental':'Bridge',number};
  if(/intro|интро|вступлен/.test(clean))return{base:'Intro',number};
  if(/interlude|instrumental|inst|проигрыш/.test(clean))return{base:'Instrumental',number};
  if(/tag|тег/.test(clean))return{base:'Tag',number};
  if(/outro|ending|аутро|концов|финал/.test(clean))return{base:'Outro',number};
  if(/solo|соло/.test(clean))return{base:'Solo',number};
  return null;
}

function splitChordToken(token:string){
  const clean=token.replace(/\.\.\./g,'…');
  if(/^[A-H](?:#|b)?…$/i.test(clean))return[{chord:clean,count:1}];
  const matches=[...clean.matchAll(chordPattern)].map(match=>match[0]);
  if(!matches.length||matches.join('')!==clean)return null;
  return matches.map(value=>{
    const repeated=value.match(/^(.*)\((\d+)\)$/);
    return repeated?{chord:repeated[1],count:Number(repeated[2])}:{chord:value,count:1};
  });
}

function compactChordLine(line:string){
  const clean=line.replace(/\\/g,' ').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  if(!clean)return'';
  const parsed=clean.split(' ').flatMap(token=>splitChordToken(token)||[]);
  if(!parsed.length||clean.split(' ').some(token=>!splitChordToken(token)))return'';
  const compacted:{chord:string;count:number}[]=[];
  for(const item of parsed){const last=compacted.at(-1);if(last?.chord===item.chord)last.count+=item.count;else compacted.push({...item})}
  return compacted.map(item=>item.count>1?`${item.chord} (${item.count})`:item.chord).join(' ');
}

function shortenLines(lines:string[]){
  const result:string[]=[];
  for(let index=0;index<lines.length;){
    let count=1;
    while(lines[index+count]===lines[index])count++;
    const line=lines[index];
    if(count>1){
      const single=line.match(/^([^\s]+)(?:\s+\((\d+)\))?$/);
      result.push(single?`${single[1]} (${count*Number(single[2]||1)})`:`${line} (${count})`);
    }else result.push(line);
    index+=count;
  }
  return result;
}

export function formatChordQuickPaste(raw:string){
  const parsed:Part[]=[];
  let current:Part|null=null;
  const sources=raw.replace(/\\+/g,'\n').replace(/\r/g,'').split('\n');
  for(const source of sources){
    const line=source.trim();
    if(!line)continue;
    const heading=line.match(headingPattern),named=heading?partName(heading[1]):null;
    if(named){
      current={...named,lines:[],count:1,numbers:named.number?[named.number]:[]};
      parsed.push(current);
      const inline=compactChordLine(heading?.[2]||'');
      if(inline)current.lines.push(inline);
      continue;
    }
    const chordLine=compactChordLine(line);
    if(!chordLine)continue;
    if(!current){current={base:'Chords',number:'',lines:[],count:1,numbers:[]};parsed.push(current)}
    current.lines.push(chordLine);
  }
  for(const part of parsed)part.lines=shortenLines(part.lines);
  const merged:Part[]=[];
  for(const part of parsed){
    if(!part.lines.length)continue;
    const signature=`${part.base}|${part.lines.join('|')}`;
    const found=part.base==='Tag'?undefined:merged.find(item=>`${item.base}|${item.lines.join('|')}`===signature);
    if(found){found.count++;if(part.number&&!found.numbers.includes(part.number))found.numbers.push(part.number)}
    else merged.push({...part,numbers:[...part.numbers]});
  }
  let tagNumber=0;
  return merged.map(part=>{
    let label=part.base;
    if(part.base==='Tag'){
      const explicit=Number(part.number)||0;
      tagNumber=explicit?Math.max(tagNumber,explicit):tagNumber+1;
      label+=` ${explicit||tagNumber}`;
    }else if(part.base==='Verse'&&part.numbers.length>1){
      const numbers=part.numbers.map(Number).sort((a,b)=>a-b);
      const continuous=numbers.every((number,index)=>index===0||number===numbers[index-1]+1);
      label+=` ${continuous?`${numbers[0]}–${numbers.at(-1)}`:numbers.join(', ')}`;
    }else if(part.number)label+=` ${part.number}`;
    return `${label}: ${part.lines[0]}${part.lines.length>1?'\n'+part.lines.slice(1).join('\n'):''}`;
  }).join('\n');
}
