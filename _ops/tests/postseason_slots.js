const fs=require('fs'),vm=require('vm');
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../apps-script/mod_sched.js'),'utf8'),ctx);
const sd=t=>t==null?null:{t,pts:0,adj:0,why:''};
function run(name,slots,games){ // slots [id,tier,home,away]
  const L={games:slots.map(([id,tier,h,a])=>({id,wk:15,tier,home:sd(h),away:sd(a),final:false,win:'UNDECIDED'}))};
  const d=ctx.poDiff_(L,15,games);
  console.log('\n==',name,d.state,d.why||'');
  (d.slots||[]).forEach(s=>console.log('  slot',s.id,s.was[0]+'@'+s.was[1],'->',s.away+'@'+s.home,s.label));
  console.log('  rows',JSON.stringify((d.rows||[]).map(r=>[r.id,r.home&&r.home.teamId,r.away&&r.away.teamId])));
  // checks: every team once
  const seen={};(d.slots||[]).forEach(s=>[s.home,s.away].forEach(t=>{if(t!=null){if(seen[t])console.log('  !! DUP',t);seen[t]=1;}}));
  games.forEach(g=>{if(!(d.slots||[]).some(s=>(s.home===g.a&&s.away===g.b)||(s.home===g.b&&s.away===g.a)))console.log('  !! MISSING',g.label)});
}
// Upper MAFFL seeds: 1..12 -> team ids 1..12 for simplicity
const G=(a,b,home,label,kind)=>({a,b,home,label,kind});
const upper=[G(5,4,4,'WC 4v5','playoff'),G(6,3,3,'WC 3v6','playoff'),G(8,7,7,'Cons 7v8','series'),G(10,9,9,'Rel 9v10','series'),G(12,11,11,'Cons 11v12','series')];
run('Upper: ESPN bracket+2 byes+3 consol (ESPN seeds differ)',[[101,'WINNERS_BRACKET',3,6],[102,'WINNERS_BRACKET',2,5],[103,'WINNERS_BRACKET',1,null],[104,'WINNERS_BRACKET',4,null],[105,'LOSERS_CONSOLATION_LADDER',7,12],[106,'LOSERS_CONSOLATION_LADDER',8,11],[107,'LOSERS_CONSOLATION_LADDER',9,10]],upper);
run('Upper: ESPN bracket same seeds + byes',[[101,'WINNERS_BRACKET',4,5],[102,'WINNERS_BRACKET',3,6],[103,'WINNERS_BRACKET',1,null],[104,'WINNERS_BRACKET',2,null],[105,'LOSERS_CONSOLATION_LADDER',7,10],[106,'LOSERS_CONSOLATION_LADDER',8,9],[107,'LOSERS_CONSOLATION_LADDER',11,12]],upper);
run('Upper: 6 two-team slots',[[101,'WINNERS_BRACKET',4,5],[102,'WINNERS_BRACKET',3,6],[103,'WINNERS_BRACKET',1,2],[105,'LOSERS_CONSOLATION_LADDER',7,10],[106,'LOSERS_CONSOLATION_LADDER',8,9],[107,'LOSERS_CONSOLATION_LADDER',11,12]],upper);
const lower=[G(2,1,1,'Promo cons 1v2','series'),G(4,3,3,'Promo show 3v4','series')];
run('Lower: 2 bracket, 2 consol, 1 bye',[[201,'WINNERS_BRACKET',1,4],[202,'WINNERS_BRACKET',2,3],[203,'LOSERS_CONSOLATION_LADDER',5,8],[204,'LOSERS_CONSOLATION_LADDER',6,7],[205,'LOSERS_CONSOLATION_LADDER',9,null]],lower);
run('Lower: 4 bracket teams w/ byes style',[[201,'WINNERS_BRACKET',3,4],[202,'WINNERS_BRACKET',1,null],[203,'WINNERS_BRACKET',2,null],[204,'LOSERS_CONSOLATION_LADDER',5,8],[205,'LOSERS_CONSOLATION_LADDER',6,7],[206,'LOSERS_CONSOLATION_LADDER',9,null]],lower);
