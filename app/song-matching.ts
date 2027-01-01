export type SongReference={id:string;title:string};

export function normalizeSongReference(value:string){
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('ru-RU')
    .replace(/ё/g,'е')
    .replace(/[^\p{L}\p{N}]+/gu,'');
}

export function songMatchesReference(song:SongReference,reference:string){
  if(song.id===reference||song.title.trim()===reference.trim())return true;
  const normalized=normalizeSongReference(reference);
  return Boolean(normalized)&&normalizeSongReference(song.title)===normalized;
}

export function findSongByReference<T extends SongReference>(songs:T[],reference:string){
  return songs.find(song=>songMatchesReference(song,reference));
}
