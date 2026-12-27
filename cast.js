// Who everyone is. Change a name here and it changes on screen everywhere.
// Some lines in lines.js and story.js also say names out loud, so search for the old name there too.
export const CAST = { ARJUN: 'You', YOUNG: 'You, three years ago', BISHT: 'Anmol, the owner', MEERA: 'Tara, your sister', LEELA: 'Aaditya, the teacher', FARAH: 'Saurabh, room 103', NIKHIL: 'Abhijay, room 103', OMKAR: 'Sohamm, the clock salesman', COL: 'Colonel Rahul', KIRAN: 'Suryansh, caretaker, 1996', DEV: 'Rohan, caretaker, 1997' };
export const player = { name: 'Arjun' };
export const setName = n => { player.name = (n || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14) || 'Arjun'; CAST.ARJUN = (n || '').trim() ? player.name : player.name + ' (you)'; CAST.YOUNG = player.name + ', three years ago'; };
export const fill = t => t.replaceAll('{n}', player.name);
