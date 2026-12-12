import {profile,fromNumbers,reduce,themes,mantras} from "./numerology-engine.js";
import {annualReadings} from "./annual-readings.js";
const lifeTitles=["","The Pioneer","The Diplomat","The Creative","The Builder","The Explorer","The Caregiver","The Seeker","The Achiever","The Humanitarian"];
const lifeTexts=["","Your symbolic strengths are initiative and independence. Practice courage alongside patience and collaboration.","Your symbolic strengths are empathy, cooperation and sensitivity. Honor your own needs while building trust.","Your symbolic strengths are expression and imagination. Give your ideas structure and make room for genuine connection.","Your symbolic strengths are dedication, loyalty and discipline. Build lasting foundations and leave room for flexibility.","Your symbolic strengths are curiosity and adaptability. Balance freedom with commitments that matter.","Your symbolic strengths are care and responsibility. Offer support without forgetting your boundaries.","Your symbolic strengths are reflection and curiosity. Make space for learning, quiet and meaningful dialogue.","Your symbolic strengths are organization and ambition. Define success with integrity and balance.","Your symbolic strengths are generosity and perspective. Practice compassion without carrying every burden."];
const tarot=[
["The Fool","✧","Curiosity and new beginnings. Take small, thoughtful steps into the unfamiliar."],
["The Magician","✦","Resourcefulness and intention. Use the skills and resources you already have."],
["The High Priestess","☾","Reflection and intuition. Leave space for quiet and question your assumptions."],
["The Empress","❀","Creativity and nourishment. Cultivate what helps you and others flourish."],
["The Emperor","♜","Structure and responsibility. Create healthy boundaries and practical plans."],
["The Hierophant","♧","Learning and values. Explore which traditions and mentors support your growth."],
["The Lovers","♡","Connection and choice. Align decisions with your values and mutual respect."],
["The Chariot","➶","Direction and determination. Focus your energy on a clear and achievable goal."],
["Strength","∞","Gentle courage. Meet challenges with patience and self-compassion."],
["The Hermit","✧","Introspection. Give yourself space to reflect before choosing a direction."],
["Wheel of Fortune","☸","Change and cycles. Respond thoughtfully to uncertainty rather than trying to control it."],
["Justice","⚖","Fairness and accountability. Weigh evidence and consider the consequences of choices."],
["The Hanged Man","◇","Perspective and pause. Consider alternatives before pushing forward."],
["Death","❧","Symbolic transition, not physical death. Reflect on habits or chapters you may be ready to leave behind."],
["Temperance","⚗","Balance and moderation. Blend priorities with patience and care."],
["The Devil","♢","Awareness of habits and attachments. Notice patterns and consider healthier boundaries."],
["The Tower","ϟ","Reassessment and change. Examine assumptions and strengthen your foundations."],
["The Star","★","Hope, renewal and inspiration. Reconnect with your dreams and nurture confidence through small steps."],
["The Moon","☽","Uncertainty and imagination. Verify facts and give emotions room without treating them as proof."],
["The Sun","☀","Joy and clarity. Celebrate progress and make room for meaningful experiences."],
["Judgement","✴","Reflection and renewal. Review past choices and consider what you want to do differently."],
["The World","◎","Completion and integration. Recognize progress and reflect on the next chapter."]];
const romans=["0","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"];
export function birthdayProfile(dob){const p=profile(dob);const sum=[...dob.slice(5).replace("-","")+"2027"].reduce((a,c)=>a+Number(c),0);let t=sum;while(t>22)t=[...String(t)].reduce((a,c)=>a+Number(c),0);return [p.life,p.year,p.birthday,t===22?0:t]}
export function birthdayReading(numbers){
 if(!Array.isArray(numbers)||numbers.length!==4||!Number.isInteger(numbers[3])||numbers[3]<0||numbers[3]>21)throw Error("Invalid reading");
 const [life,year,day,t]=numbers,p=fromNumbers(life,year,day),l=reduce(life,false),y=reduce(year,false),a=annualReadings[String(y)];
 const monthName=n=>new Intl.DateTimeFormat("en-US",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2027,n-1,1)));
 const power=p.months.find(m=>m.number===8),mindful=p.months.find(m=>m.number===9&&m.month>power.month)||p.months.find(m=>m.number===9);
 return {life,year,lifeTitle:life===11?"The Inspirer":life===22?"The Master Builder":life===33?"The Compassionate Teacher":lifeTitles[l],lifeText:lifeTexts[l],yearTitle:themes[y],yearText:a[1],love:a[2],career:a[3],money:a[4],tarot:{roman:romans[t],name:tarot[t][0],symbol:tarot[t][1],text:tarot[t][2]},power:{month:monthName(power.month),text:"Personal Month 8 — a symbolic focus on goals, organization and responsible use of resources. Not a guarantee of success."},mindful:{month:monthName(mindful.month),text:"Personal Month 9 — a symbolic invitation to reflect, complete unfinished tasks and release unhelpful patterns. Not a prediction of difficulty."},affirmation:mantras[y],disclaimer:"Numerology and tarot are symbolic tools for entertainment and personal reflection. They do not predict or guarantee future events. Tarot method: sum the digits of the birth month, day and 2027; reduce values above 22 by digit sum; 22 maps to the Fool (0)."}}
