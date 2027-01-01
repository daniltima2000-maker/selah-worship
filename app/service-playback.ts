export type BridgeCommand = {action:'abletonSong';song:number}|{action:'abletonStop'};

export function songCommand(position:number):BridgeCommand {
  if(!Number.isInteger(position)||position<1||position>9)throw new Error('В Live доступны клавиши 1–9. Эта песня переключается только на сайте.');
  return {action:'abletonSong',song:position};
}

export function playbackForNavigation(position:number,canControl:boolean,enabled:boolean):BridgeCommand|null {
  return canControl&&enabled?songCommand(position):null;
}

export function playingSongAfter(command:BridgeCommand):number|null {
  return command.action==='abletonSong'?command.song:null;
}

const bridgeEmails = new Set(['danil@selah.team', 'pavel@selah.team', 'ivan@selah.team']);

export function isBridgeController(email: string): boolean {
  return bridgeEmails.has(email.toLowerCase());
}

export function canControlBridge(member:{name:string;role:string;email?:string}|null|undefined):boolean {
  if (!member) return false;
  if (member.email?.toLowerCase() === 'ivan@selah.team') return true;
  if (!['leader', 'editor'].includes(member.role)) return false;
  return member.email ? isBridgeController(member.email) : ['данил','данила','павел'].includes(member.name.trim().toLowerCase());
}
