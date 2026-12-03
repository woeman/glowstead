// The wireless: bulletins, notices and advertisements from what's left of the broadcasting
// industry. The jokes come from Will's "In the Event of Survival" comics and his wasteland ads,
// retold with Glowstead's own corporation, Bellwether Holdings ("Leading the flock since 1953").
// Nothing here may use names, logos or mascots from any existing game.

export const CORP = 'Bellwether Holdings';

export const BULLETINS = [
  // From the comics.
  { from: 'Bellwether Water', text: 'Bellwether Water is proud to report that one hundred per cent of our customers come back. A spokesman credits the service. Customers credit the only well.' },
  { from: 'Bellwether Payroll', text: 'Payday has been modernised. Your wages now travel by rail straight from Payroll to Company Rent, saving you the bother of holding them.' },
  { from: 'Bellwether Works', text: 'The Works celebrates 100 days without a workplace injury. The gentleman who fell off the gantry on Tuesday was an independent contractor. Since about halfway down.' },
  { from: 'Bellwether Insurance', text: 'Every missing-roof claim this quarter has been resolved. Good news: most roofs have been found. Many were on the water tower.' },
  { from: 'Bellwether Events', text: 'Tonight’s gala dinner honours the working poor. Would our guests of honour please stand? Staff advise they have been standing since four.' },
  // From the wasteland ads.
  { from: 'Southern Shade Co.', text: 'Slip. Slop. Subscribe. Shade by the hour under our last mature river red gum. Your first shadow is free.' },
  { from: 'Cocky’s Servo Pies', text: 'Guess the meat, win the ute. Same ute since 1983. Same meat, possibly.' },
  { from: 'Port Jackson Realty', text: 'Harbour glimpses! Two bedrooms, shared periscope. Inspections by appointment; periscope by roster.' },
  { from: 'Mallee Flywire', text: 'Mallee Flywire. Now load-bearing. Please do not feed the flies.' },
  { from: 'Sunland Plaza', text: 'See the Great Barrier Reef. Level 2, opposite the food court. Tank cleaned Thursdays.' },
  // Station notices.
  { from: 'The weather desk', text: 'Today’s forecast: dust, with a chance of dust. Tomorrow, the dust clears to reveal more dust.' },
  { from: 'Bellwether Holdings', text: 'Bellwether reminds residents that the end of the world was a temporary service interruption. We apologise for any inconvenience.' },
  { from: 'Community notices', text: 'Lost: one kelpie, red, answers to anything with food in it. If found, she has already found you.' },
  { from: 'Bellwether Energy', text: 'Is your old reactor humming? Ours too. Bellwether recommends a firm pat and a bit of patience.' },
];

export function randomBulletin(not) {
  let b;
  do b = BULLETINS[Math.floor(Math.random() * BULLETINS.length)]; while (BULLETINS.length > 1 && b === not);
  return b;
}
