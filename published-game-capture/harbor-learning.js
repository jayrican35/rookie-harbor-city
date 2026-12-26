/* Shared puzzle grading for the Learning Journal and Chicken & Banana. */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
 const levels=['Explorer','Detective','Master Detective'];
 const references='https://www.biblegateway.com/passage/?version=KJV&search=';
 const bank={
  math:[
   [
    ['Add the paw prints','First trail: 4 · Second trail: 3','How many prints are on both trails?',['7','6','8'],'Count forward three places after four.','4 + 3 = 7.'],
    ['Price tag','You have $5 · The juice costs $2','How much change do you get?',['$3','$2','$4'],'Count up from $2 to $5.','$5 − $2 = $3.'],
    ['Supply shelf','2 shelves · 3 boxes on each','How many boxes are there?',['6','5','8'],'Add a group of three twice.','3 + 3 = 6.']
   ],[
    ['Supply shelf','4 shelves · 8 kits on each','How many kits are stocked?',['32','24','36'],'Four equal groups of eight.','4 × 8 = 32.'],
    ['Recipe card','The tray has 12 pieces · Use ¼','How many pieces does the recipe need?',['3','4','8'],'Split 12 into four equal groups.','12 ÷ 4 = 3.'],
    ['Checkout receipt','$20 shelf price · 25% off','What is the sale price?',['$15','$5','$17'],'One quarter of $20 is $5. Subtract the discount.','$20 − $5 = $15.']
   ],[
    ['Lock equation','3x + 7 = 25','What value opens the lock?',['6','8','9'],'Subtract 7 from both sides before dividing.','3x = 18, so x = 6.'],
    ['Scale drawing','1 cm on the plan = 4 m outside · Wall: 3.5 cm','How long is the actual wall?',['14 m','7.5 m','12 m'],'Every centimeter represents four meters.','3.5 × 4 = 14 m.'],
    ['Two price tags','$40 list price · 10% off, then 25% off','What is the final price?',['$27','$26','$28'],'Take 10% off first. Apply 25% to the result.','$40 becomes $36, then $36 − $9 = $27.']
   ]
  ],
  vocabulary:[
   [
    ['Opposite signs','The street was quiet until the parade.','What is the opposite of quiet?',['Loud','Slow','Early'],'Think about the sound a parade makes.','Loud means making a lot of sound.'],
    ['Lost label','Something fell out of a backpack.','Which word spells the thing you turn to open a lock?',['Key','Kee','Kye'],'It ends in the letters E and Y.','Key is spelled K-E-Y.'],
    ['Riddle card','I have a face and hands. I cannot clap.','What am I?',['A clock','A shoe','A window'],'Think of the thing that tells time.','An analog clock has a face and hands.']
   ],[
    ['Witness note','The cat was reluctant to cross. It sat back and waited.','Which word could replace reluctant?',['Hesitant','Eager','Proud'],'The cat did not seem ready to cross.','Reluctant and hesitant can both describe holding back.'],
    ['Evidence tag','The box was fragile, so Jay carried it with both hands.','What does fragile mean here?',['Easily broken','Hard to find','Too heavy'],'Look at how carefully Jay carried it.','Something fragile can break easily.'],
    ['Proofreader’s card','The report describes what Jay saw.','Which spelling is correct?',['Evidence','Evedence','Evidance'],'The ending is E-N-C-E.','Evidence can help show whether a claim is true.']
   ],[
    ['Interview transcript','The witness gave an ambiguous answer. It could mean two things.','What does ambiguous mean?',['Open to more than one interpretation','Proven beyond doubt','Written in a hurry'],'Think about how many plausible meanings it has.','An ambiguous statement can reasonably be read more than one way.'],
    ['Case notes','The delivery log agrees with the witness’s timeline.','What does the log do to the account?',['Corroborates it','Contradicts it','Retracts it'],'Look for the verb that means gives supporting evidence.','To corroborate an account is to support it with independent evidence.'],
    ['Draft headline','A UPSURGE in ferry passengers followed the festival.','What does upsurge mean?',['A sudden increase','A slight decrease','A complete stop'],'The first two letters point toward the direction.','An upsurge is a sudden or marked increase.']
   ]
  ],
  science:[
   [
    ['Pond observation','A frog’s young has a tail and lives in water.','What is it called?',['A tadpole','A chick','A pup'],'It starts with T.','A tadpole is the larval stage of most frogs.'],
    ['Sky chart','One object lights and warms Earth during the day.','Which object is it?',['The Sun','The Moon','Mars'],'Earth orbits this star.','The Sun is Earth’s nearest star.'],
    ['Ice experiment','An ice cube sat on a warm windowsill.','What does it become when it melts?',['Liquid water','A rock','Only water vapor'],'Check the puddle under the ice.','Melting changes solid water into liquid water.']
   ],[
    ['Tide pool log','A sea star can be found among the rocks.','Which habitat does it need?',['Salt water','Dry sand','Fresh water only'],'A sea star is a marine animal.','Sea stars live in the ocean, including coastal tide pools.'],
    ['Food web','Grass → grasshopper → bird','Which organism makes its own food using sunlight?',['Grass','Grasshopper','Bird'],'Start at the bottom of this food chain.','Grass uses sunlight to make sugars through photosynthesis.'],
    ['Weather notebook','Warm moist air cools above the harbor.','What forms when water vapor condenses in the air?',['Tiny liquid droplets','Salt grains','Wind alone'],'Condense means a gas becomes liquid.','A cloud can form from many tiny droplets.']
   ],[
    ['Fair-test bench','Same plant, soil, light and water each week','What should change when testing the effect of fertilizer?',['The amount of fertilizer','The fertilizer and the light','The plant species and the light'],'Change just the thing you are testing.','Changing one independent variable helps isolate its effect.'],
    ['Perch count','The harbor gets warmer · The survey records fish gasping','All else equal, how does warming affect oxygen that water can hold?',['It can hold less dissolved oxygen','It can hold more dissolved oxygen','Temperature has no effect'],'Gas escapes warm water more readily.','Warmer water generally has a lower oxygen saturation concentration.'],
    ['Motion lab','Two carts move at the same speed · One has twice the mass','How much momentum does the heavier cart have?',['Twice as much','Half as much','The same amount'],'Momentum is mass × velocity.','Doubling mass while holding velocity constant doubles momentum.']
   ]
  ],
  bible:[
   [
    ['Ark model','A large wooden vessel is shown on the plans.','Who was told to build the ark?',['Noah','Moses','David'],'Look for the name at the start of the story.','In the story, God tells Noah to make an ark.','Genesis 6:13–14'],
    ['Lantern card','A shepherd counts sheep and finds one is missing.','What does the shepherd look for?',['The lost sheep','A new boat','A crown'],'Look at the animal that is missing.','Jesus tells a parable about a shepherd who goes after one lost sheep.','Luke 15:3–7'],
    ['Traveler’s journal','A Samaritan stops to help a wounded traveler.','Who helped the traveler?',['The Samaritan','The innkeeper first','The priest'],'Look for the person who stopped and cared for him.','In Jesus’s parable, the Samaritan tends the traveler’s wounds and takes him to an inn.','Luke 10:30–35']
   ],[
    ['Parable sketch','One house is built on rock and another on sand.','Which foundation stood when the storm came?',['Rock','Sand','Both'],'Which foundation is firm beneath the house?','In Jesus’s parable, the house on rock survives the storm.','Matthew 7:24–27'],
    ['Story map','A shepherd leaves the flock to search.','How many sheep are missing at the start of the parable?',['One','Nine','Ninety-nine'],'He starts with 100 and has 99 left.','One sheep is missing in this parable.','Luke 15:4'],
    ['Beatitudes scroll','Jesus describes those who make peace.','Who are called children of God in this verse?',['Peacemakers','Fast runners','Rich merchants'],'Focus on the people who make peace.','In this Beatitude, Jesus blesses the peacemakers.','Matthew 5:9']
   ],[
    ['Witness accounts','In the parable, two travelers pass by before the Samaritan stops.','How does Jesus shift the question at the end?',['He asks who acted as a neighbor.','He asks who lived nearest.','He asks which traveler was wealthiest.'],'Look at what the helper did.','Jesus asks which person was a neighbor to the wounded man.','Luke 10:36–37'],
    ['Builder’s case file','Two builders hear the same teaching. Only one follows it.','In the parable, what does building on rock represent?',['Hearing and putting the teaching into practice','Hearing the teaching once','Building with the most expensive materials'],'Read the comparison Jesus makes before the storm.','Jesus compares the wise builder to someone who hears and does what he says.','Matthew 7:24–27'],
    ['Discussion card','Two classmates disagree. Compare their choices with this verse.','Which action best fits the advice to listen before speaking?',['Ask what happened and hear both sides.','Interrupt to give your verdict first.','Walk off and spread a rumor.'],'Look for the action that leaves time to listen.','Application: hearing both sides is one way to practice the verse’s advice.','James 1:19']
   ]
  ]
 };
 const fieldBank={
  academy:[
   ['Kit check','Red kit: flashlight + gloves · Blue kit: radio + map','Which kit contains a radio?',['Blue kit','Red kit','Both'],'Read the label beside radio.','The radio is in the blue kit.'],
   ['Formation drill','Lineup: cone, tape, cone, tape, …','Which object comes next?',['Cone','Tape','Radio'],'The two objects alternate.','After every tape comes a cone.'],
   ['Evidence grid','Four tags: A2, B1, B3, C2 · Search row B and an odd column greater than 1.','Which tag fits every clue?',['B3','B1','C2'],'First keep the tags that start with B, then check the number.','B3 is in row B, and 3 is odd and greater than 1.']
  ],
  marina:[
   ['Tide pool picture','A crab has a hard shell on the outside of its body.','What does the shell help the crab do?',['Protect its body','Make sunlight','Count its legs'],'Think of the shell like a suit of armor.','A crab’s hard exoskeleton helps protect its body.'],
   bank.science[1][0],
   ['Marina sampling notes','After heavy rain, freshwater flows from the river into the harbor.','Near the river mouth, what happens to the salt concentration as the freshwater mixes in?',['It decreases','It increases','It cannot change'],'Imagine adding plain water to a cup of salty water.','Mixing in freshwater dilutes the seawater.']
  ],
  freight:[
   ['Yard measure','Yellow cord: 3 meters · Blue cord: 2 meters','How many meters of cord are there altogether?',['5 m','6 m','1 m'],'Add the two lengths.','3 m + 2 m = 5 m.'],
   ['Freight tape measure','A crate is 75 cm wide · Two crates sit side by side','What is their total width in meters?',['1.5 m','15 m','0.75 m'],'Add the centimeters and divide by 100.','75 cm + 75 cm = 150 cm, or 1.5 m.'],
   bank.math[2][1]
  ],
  ecosystem:[
   ['Woodland notebook','Leaves cover the ground. A mushroom grows above them.','Which living thing breaks down old leaves?',['A fungus','A rock','A flashlight'],'A mushroom is part of a fungus.','Many fungi decompose dead material and return nutrients to the ecosystem.'],
   bank.science[1][1],
   ['Creek survey','A new fence keeps deer out of one plot. Plants increase inside it.','Which explanation fits that result?',['Deer were eating some of the plants.','The fence made the Sun brighter.','Deer were producing the plants.'],'Compare what the fence changes between the plots.','If other conditions are comparable, less grazing can allow plants to recover.']
  ],
  checkout:[bank.math[0][1],bank.math[1][2],bank.math[2][2]]
 };
 function question(subject,level,index,fieldId){
  const [object,clue,prompt,options,hint,explanation,reference]=fieldBank[fieldId]?.[level]||bank[subject][level][index%3];
  const answer=(index+level+Object.keys(bank).indexOf(subject))%3;
  const tool=object==='Lock equation'?'keypad':object==='Proofreader’s card'||object==='Lost label'?'type':object==='Ice experiment'?'experiment':object==='Evidence grid'?'grid':null;
  return {object,clue,question:prompt,options:[...options.slice(3-answer),...options.slice(0,3-answer)],answer,hint,explanation,reference,tool};
 }
 function session(puzzle){
  let missed=0,solved=false;
  function tryAnswer(index){
    if(solved||!Number.isInteger(index)||index<0||index>=puzzle.options.length)return null;
    solved=index===puzzle.answer;
    if(!solved)missed++;
    return {correct:solved,missed,explanation:puzzle.explanation};
  }
  return {hint:()=>missed>1?`${puzzle.hint} ${puzzle.explanation}`:puzzle.hint,tryAnswer,
   tryText(text){
    if(!text.trim())return null;
    const guess=text.trim().toLowerCase(),correct=puzzle.options[puzzle.answer].toLowerCase();
    return tryAnswer(guess===correct?puzzle.answer:(puzzle.answer+1)%puzzle.options.length);
   }};
 }
 window.ROOKIE_HARBOR_LEARNING=Object.freeze({levels,question,session,referenceLink:verse=>references+encodeURIComponent(verse)});
})();
