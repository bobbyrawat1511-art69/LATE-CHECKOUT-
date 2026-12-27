// Achievements, kept in this browser only.
export const AWARDS = [
  ['shift', 'Night Duty', 'Start the shift.'], ['hide', 'It Is the Wind', 'Hide from the Porter and live.'], ['brace', 'Not Today', 'Hold a door shut until he gives up.'], ['bag', '1 Bag, Collected', 'Get caught.'],
  ['r101', 'Shoes On', 'Check out the Colonel.'], ['r102', 'Count the Pins', 'Check out the teacher.'], ['r103', 'Twelve Minutes Fast', 'Check out 103 without a single wrong time.'], ['r104', 'You Will Not Oversleep', 'Check out the salesman.'],
  ['case', 'Handle With Care', 'Open the suitcase that follows you.'], ['call', 'Who Is This?', 'Answer a call from your own number.'], ['quiet', 'Silent Mode', 'Silence your mobile while he is at the door.'], ['ev', 'Keep the Receipts', 'Collect all four pieces of evidence.'],
  ['sleep', 'Light Sleeper', 'Take the key to 103 without waking him.'], ['lens', 'Through the Lens', 'Find all six hidden writings with the camcorder.'],
  ['ring', 'Eight Rings', 'Answer the second call.'], ['let', 'Let It Ring', 'Do not answer the second call.'], ['guddu', 'Ready or Not', 'Let Guddu go home.'], ['seek', 'Three Rounds', 'Win at hide and seek.'], ['five', 'Something Borrowed', 'Find all of the bride\'s things.'], ['kavita', 'Half Past One', 'Check out the bride.'], ['flash', 'Say Cheese', 'Catch it in the flash.'], ['dsouza', 'Mirror Image', 'Check out the photographer.'], ['dance', 'Last Waltz', 'Cross the dance floor.'],
  ['labour', 'Not Ran Away', 'Write the labourers\' real times.'], ['dig', 'Out From Under', 'Outrun the hill.'], ['harish', 'Somebody Was Coming', 'Finish Harish\'s log.'], ['bags', 'Left Luggage', 'Carry both caretakers up the hill.'], ['loop', 'Eight in a Row', 'Get out of the long corridor.'], ['clock', 'Wound Up', 'Start the clock again.'], ['both', 'Staff Party', 'Sign out both caretakers.'], ['far', 'Nothing Is Wrong', 'Walk 15 endless corridors.'],
  ['clean', 'Nothing to Collect', 'Finish without ever being caught.'],
  ['night', 'No Rest for the Porter', 'Finish on Nightmare.'],
  ['endA', 'Vacancy', 'Write your own name.'], ['endB', 'Paid in Full', "Write the owner's name."], ['endC', 'Checkout Time', 'Close the register, with proof.'], ['endD', 'Thin File', 'Close the register, without proof.'],
];
let got = {}; try { got = JSON.parse(localStorage.getItem('lc-awards')) || {}; } catch (e) { }
let q = [], busy = false; const el = i => document.getElementById(i);
function next() { if (busy || !q.length) return; busy = true; const a = q.shift(), e = el('award'); e.innerHTML = '<small>Achievement</small>'; const b = document.createElement('b'); b.textContent = a[1]; const s = document.createElement('span'); s.textContent = a[2]; e.append(b, s); e.hidden = false; setTimeout(() => { e.hidden = true; busy = false; next(); }, 4200); }
export function award(id) { if (got[id]) return; const a = AWARDS.find(x => x[0] === id); if (!a) return; got[id] = 1; try { localStorage.setItem('lc-awards', JSON.stringify(got)); } catch (e) { } q.push(a); next(); drawAwards(); }
export function drawAwards() { const n = AWARDS.filter(a => got[a[0]]).length; el('awbtn').textContent = `Achievements ${n} / ${AWARDS.length}`; el('awlist').innerHTML = AWARDS.map(a => `<li class="${got[a[0]] ? 'got' : ''}"><b>${a[1]}</b><span>${a[2]}</span></li>`).join(''); }
export const has = id => !!got[id];
