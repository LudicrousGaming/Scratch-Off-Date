const DateBudget=(()=>{
 const key='date.budget.v1',valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
 function read(){try{const p=JSON.parse(localStorage.getItem(key));if(valid(p.together)&&valid(p.remote)&&typeof p.paid==='boolean')return p}catch{}return {together:0,remote:0,paid:false}}
 function limit(p,mode){return mode==='Together'?p.together:p.paid?p.remote:0}
 function money(n){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0}).format(n/100)}
 const paid={Together:[
 [[400,'Pick one snack to split. Each give it a movie-critic verdict before the next bite.'],[600,'Pick a postcard for each other and write a one-sentence prediction for tonight.']],
 [[1000,'Thrift-store costume call: find one accessory for Penguin or Lil Dino. Photograph the winning look and buy it only if it fits the allowance.'],[1500,'Bakery jury: choose two treats within the allowance. Split them and give each a verdict on flavor, name, and encore potential.'],[600,'Print a favorite photo together. Each write one line on the back about what happened outside the frame.']],
 [[400,'Choose one sweet to share on the way home. Give tonight’s ticket a title inspired by the wrapper.']]],
 FaceTime:[
 [[600,'Pick movie snacks from your own stores before the call. Split the allowance evenly between you.']],
 [[1000,'Teleparty rental court: pitch one rental each. Check the total for both screens, then let the closest runtime guess choose the movie.'],[800,'Long-distance postcard date: each choose a card, write a tiny story from today, and mail it. Count both cards and stamps.']],
 [[400,'Choose a photo from the call and order one print for your next visit. Include delivery in the allowance.']]]};
 function choose({mode,index,label,ideas,jar,remaining,last,preferJar}){
 const built=ideas.map(text=>({text,cost:0}));
 const priced=paid[mode][index].filter(([cost])=>cost<=remaining).map(([cost,text])=>({text,cost}));
 const personal=jar.filter(i=>i.mode===mode&&(i.section==='First bite'?'Opening act':i.section)===label&&valid(i.cost)&&i.cost<=remaining).map(i=>({text:i.idea+' · Picked by '+i.picker,cost:i.cost}));
 let options=personal.length&&(preferJar||Math.random()<0.5)?personal:built.concat(priced);
 const fresh=options.filter(o=>o.text!==last);if(fresh.length)options=fresh;
 return options[Math.floor(Math.random()*options.length)]
 }
 function snapshot(b){return b&&valid(b.cap)&&Array.isArray(b.costs)&&b.costs.length===3&&b.costs.every(valid)&&b.costs.reduce((a,n)=>a+n,0)<=b.cap?b:null}
 return {key,read,limit,money,choose,snapshot}
})();