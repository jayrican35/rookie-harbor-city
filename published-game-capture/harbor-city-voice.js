/* Main-city presentation copy. Case facts and saved records stay canonical. */
window.ROOKIE_HARBOR_VOICE=(()=>{
 'use strict';
 const chapterCopy=[
  ['Apparently, inventory is a game of hide-and-seek.',
   ['The missing number is doing a lot of work here.','Even the clipboard wants a second opinion.','That signature is doing some very suspicious heavy lifting.'],
   ['The kits are home. We would like an apology from the inventory sheet.','Turns out hiding a problem is just giving it a bunk bed.']],
  ['Chief already? The chair is getting promoted faster than the paperwork.',
   ['That contract has more side jobs than Chicken.','A fake order in a real folder. Bold choice.','A van with both permission and a paper trail. How convenient.'],
   ['The contract can wait in the pile marked “Nice Try.”','The fancy folder says official. The facts still say please check.']],
  ['Well. Somebody put “delete” on the dawn schedule.',
   ['Brooks sealed the note. The envelope has better boundaries than City Hall.','Someone hid a file. Unfortunately for them, we brought eyes.','Cruz has questions. Her notebook apparently has backup questions.'],
   ['The paperwork has officially survived its encounter with the shredder.','That shortcut came with a receipt. Read the fine print.']],
  ['Ana has offered a safe spot by the bay. Finally, a plan with decent scenery.',
   ['Ana knows the area. The gulls have declined to comment.','A witness gets a say in what happens next. Revolutionary, apparently.','Names stay off the open radio. This is a handoff, not a roll call.'],
   ['A safe handoff. Even the gulls kept their beaks shut.','The plan needed trust. It appears we did not pack enough.']],
  ['A one-week deal that can’t tell time. Figures.',
   ['A written deadline. Somebody might want to show them a calendar.','Help the clinic get people out. Save the dramatic speeches for the stairs.','Count what families need. Spare us the guesswork and the extra clipboard.'],
   ['People got the help they asked for. The clipboard can retire happy.','Turns out a plan drawn from a desk has a very limited view.']],
  ['The radio needs facts. The rumor mill already has its own station.',
   ['Council notes. The plot thickens, and so does this folder.','Ana knows the port. This is why we ask Ana before we ask the loudest guy.','Give Cruz the checked facts. Addresses get to sit this broadcast out.'],
   ['The facts got air time. The rumor mill can play hold music.','The scoop can wait. The safehouses deserve their privacy.']],
  ['One last check before the meeting. Nobody wants a sequel called “We Forgot the Boats.”',
   ['Brooks is back. Naturally, the paperwork was waiting for her.','The clinic kept a record. At least one thing in this city has filing skills.','An outside observer. Finally, a person without a favorite clipboard.'],
   ['Everybody gets a head count. Yes, that includes the people who hate meetings.','Apparently “almost everybody” is a terrible victory slogan.']],
  ['The council has the evidence. Somebody give the folders a seat.',
   ['The signatures are on paper. This is their big chance to tell the truth.','Listen to the assembly. The room has more than one microphone for a reason.','The badge can wait. It doesn’t have another appointment.'],
   ['The city gets a vote. The badge can stop auditioning for mayor.','The troops left. The emergency powers apparently missed their ride.']]
 ];
 const authored=new Map([
  ['Unit 9, reading you loud and clear. Your radio is ready.','Loud and clear, Unit 9. The radio works. Please stop tapping it like a microphone at a wedding.'],
  ['Unit 9 to Dispatch. Radio check.','Unit 9 to Dispatch. Is this thing on, or have I been talking to my shoulder?'],
  ['Meet me in the briefing room. Look for the gold marker when you’re ready.','Meet me in the briefing room. Follow the gold marker. I asked for a spotlight and this is what they gave me.'],
  ['First assignment, Jay. Your locker is here. Brooks is waiting in Briefing.','First assignment, Jay. Locker here, Brooks in Briefing. Your fan club is currently one clipboard.'],
  ['Welcome, Rosa! The community-support team needs your listening skills. Meet Brooks in Briefing.','Rosa, meet Brooks in Briefing. The team needs someone who listens. The clipboard has volunteered and been declined.'],
  ['Rooms upstairs. A quiet harbor never stays quiet for long.','Rooms upstairs. Sea view included. Seagull opinion included whether you asked or not.'],
  ['Coffee, sea air, and an honest conversation. You look like you need all three.','Coffee? Sea air? An honest conversation? Pick two. I’m charging extra for the third.'],
  ['Boats come in with the tide. Trouble comes in on its own schedule.','Boats use a tide chart. Drama just shows up and asks for a chair.'],
  ['Follow the gold marker to your first lead.','Follow the gold marker to your first lead. The marker has one job, and it is thriving.'],
  ['I’m headed to the Municipal Building.','I’m headed to the Municipal Building. The doors open at nine. The opinions started at seven.'],
  ['I always stop at Harbor Books before I head home.','I always stop at Harbor Books before I head home. The books have started charging me rent.'],
  ['The Shift Break kitchen opens before the first foundry shift.','The Shift Break kitchen opens before the first foundry shift. Somebody has to wake up the coffee.'],
  ['I take my lunch outside when there is a table free.','I eat outside if there’s a table free. Nobody invited the pigeons, yet here we are.'],
  ['I stop at the market on my way home.','I stop at the market on the way home. The produce has seen my shopping list and decided to improvise.'],
  ['The bus stops right in front of the market.','The bus stops right in front of the market. The schedule says so, very optimistically.'],
  ['I cut through the heart walk after picking up groceries.','I cut through the heart walk after groceries. The route is adorable. The bags are still heavy.'],
  ['I’m taking the heart walk back to the precinct.','The heart walk takes me back to the precinct. Even the pavement has better manners than Dispatch.'],
  ['I stop here for coffee before work.','Coffee first, then work. Without this stop, my desk has to do all the talking.'],
  ['I always pick up something fresh on Harbor Avenue.','I pick up something fresh on Harbor Avenue. Today the tomatoes were the least dramatic thing here.'],
  ['I’m taking the garden walk down toward Bayview.','This garden walk goes down toward Bayview. The squirrels will pretend they own it.'],
  ['The walk behind the houses takes you all the way to the gardens.','Take the walk behind the houses to the gardens. The hoses are there purely to test your agility.'],
  ['We meet by the fountain after school.','We meet by the fountain after school. It’s very good at keeping the conversation going.'],
  ['The gardens are open. Make yourself at home.','The gardens are open. Help yourself to a seat. The tomatoes are still in a meeting.'],
  ['Fresh bait, rods and tide advice. Please collect your fishing line.','Fresh bait, rods and tide advice. Take your fishing line with you. The gulls already have enough hobbies.']
 ]);
 const tails=[
  [/^Welcome, Junior Detective /,'Try to look official. The grown-ups are still practicing.'],
  [/^Your findings are recorded\./,'The notebook would like a tiny round of applause.'],
  [/^Case 003 .*The Missing Resident\./,'Start with the neighbor. The curtains aren’t taking questions.'],
  [/^Case 004 .*Warehouse Trail\./,'Apparently all roads lead to bay 3. The road map would like a word.'],
  [/^Detective Jay\. Case 005 /,'The ship has a schedule. For once, so does this case.'],
  [/^Case 003: CLOSED\./,'Hale gets a breather. The key gets another assignment.'],
  [/^Case 004: CLOSED\./,'Give the warehouse a wave. The paperwork is taking a boat trip.'],
  [/^Case 005: CLOSED\./,'The evidence gets the credit. The clipboard can stop practicing its speech.'],
  [/^That's the warehouse's other set of books\./,'Of course the books had a side hustle.'],
  [/^Omar's missing goods, staged in Harbor /,'Those crates have done more traveling than my vacation plans.'],
  [/^The Gray Gull berths tonight\./,'Finally, a clue with a schedule and a parking spot.'],
  [/^Promotion: Patrol Officer /,'Your new title fits on a badge. The paperwork will need a bigger desk.'],
  [/^Hale's photograph\./,'Somebody finally took a useful picture. Tell the city it’s possible.'],
  [/^Work the station:/,'The clipboard has a very full social calendar.'],
  [/^Unit 9: HBR-2084 returns/i,'And yes, the plate number is still the least interesting thing about this car.'],
  [/^(The stop is yours|Copy, Unit 9\. Plate)/,'The cones have formed an audience. Ignore the pressure.'],
  [/^Unit 9 has been recovered/,'It is back in its bay, pretending this was the plan.'],
  [/^(Traffic stop closed|Recovered mid-stop|Recovered: your traffic-stop)/,'The paperwork has survived another episode.'],
  [/^Nothing to examine here\./,'Even the gold marker is wondering where you are.'],
  [/^Code Red! My sandwich is missing\./,'Lunch has officially entered witness protection.'],
  [/^I’m right here, .*Ask what people saw/,'If the sandwich asks for a lawyer, I’m stepping in.'],
  [/^Mi amor, let’s hear everyone’s story /,'Let’s give the clues a turn to talk.'],
  [/^Papi, We have a timeline: fridge|^We have a timeline: fridge/,'A sandwich has no business being this scheduled.'],
  [/^The house is secure\./,'A door can be closed while a case is still very much open.'],
  [/^Someone has entered the house\./,'Look first. The dramatic detective pose can wait.'],
  [/^You protected everyone without firing/,'Look at that. The smartest move made the least noise.']
 ];
 function registerChapters(chapters){
  chapters.forEach((chapter,i)=>{
   const copy=chapterCopy[i];
   if(!copy)return;
   const [intro,steps,results]=copy;
   authored.set(chapter.intro,chapter.intro+' '+intro);
   if(i===0)authored.set(chapter.intro.slice('Medical kits are missing! '.length),chapter.intro.slice('Medical kits are missing! '.length)+' '+intro);
   chapter.steps.forEach((step,j)=>{if(steps[j])authored.set(step[4],step[4]+' '+steps[j]);});
   chapter.result.forEach((result,j)=>{if(results[j]){
    const split=result.indexOf(' Brooks says');
    authored.set(result,result+' '+results[j]);
    if(i===0&&split>0)authored.set(result.slice(0,split),result.slice(0,split)+' '+results[j]);
   }});
  });
 }
 function active(){
  const h=window.HARBOR;
  return window.ROOKIE_MAIN_CITY_ACTIVE===true&&!h?.academy?.active()&&!h?.outbreak?.active();
 }
 function line(speaker,text){
  if(!active()||typeof text!=='string')return text;
  if(authored.has(text))return authored.get(text);
  if(/^(CHICKEN|BANANA)$/i.test(speaker))return text;
  const match=tails.find(([pattern])=>pattern.test(text));
  return match?text+' '+match[1]:text;
 }
 return Object.freeze({line,registerChapters});
})();
