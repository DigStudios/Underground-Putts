"use strict";
const podiumPrizes=Object.freeze([35,25,15]);
const anime=["flashpoint","riptide","nightfall","sun-koi","frost-moth","ember-wing"];
const skins=["basketball","football","baseball","dartball","8ball","bowling","king-smiley",...anime,"eyeball","tennis","volleyball","cricket"];
const priceOf=skin=>skin==="eyeball"||anime.includes(skin)?750:500;
// Preserve the original 500-only table and existing receipts on both backends.
const sales="(SELECT golfer,skin,price FROM up12_balls UNION ALL SELECT golfer,skin,price FROM up12_anime_balls)";
const schema=[
 "CREATE TABLE IF NOT EXISTS up_admin_grant(golfer TEXT NOT NULL, coins INTEGER NOT NULL, at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS up_admin_dq(week INTEGER NOT NULL, golfer TEXT NOT NULL, PRIMARY KEY(week,golfer))",
 "CREATE TABLE IF NOT EXISTS up_open_award(week INTEGER NOT NULL,golfer TEXT NOT NULL,place INTEGER NOT NULL,coins INTEGER NOT NULL,PRIMARY KEY(golfer,week))",
 "CREATE TABLE IF NOT EXISTS up12_balls(golfer TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL CHECK(price=500), PRIMARY KEY(golfer,skin))",
 "CREATE TABLE IF NOT EXISTS up12_anime_balls(golfer TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL CHECK(price=750), PRIMARY KEY(golfer,skin))",
 "CREATE TABLE IF NOT EXISTS up12_equipped(golfer TEXT PRIMARY KEY, skin TEXT NOT NULL)"
];
// Each verified three-hole group has one immutable event per golfer. The
// final groups of Rookie, Amateur, Professional, Elite and Championship
// also carry the tour bonus. This includes existing finishes without a
// migration, a second claim or a change to the original checkpoint rows.
const tourRewards=[175,400,600,800,1200].map((total,i)=>{
 const groups=i===4?12:3;
 return {end:i===4?24:3*(i+1),total,bonus:total-groups*25};
});
const bonusSQL=tourRewards.map(({end,bonus})=>"WHEN 'trail12-"+(end-1)+"' THEN "+bonus).join(" ");
function shop(ledger, query){
 const net=`(SELECT COALESCE(SUM(coins + CASE event ${bonusSQL} ELSE 0 END),0)
 FROM (SELECT golfer,event,coins FROM ${ledger} UNION ALL SELECT golfer,'open',coins FROM up_open_award UNION ALL SELECT golfer,'admin',coins FROM up_admin_grant) WHERE golfer=?) -
 (SELECT COALESCE(SUM(price),0) FROM ${sales} WHERE golfer=?)`;
 const balanceSQL="SELECT "+net+" AS coins";
 const read=id=>[balanceSQL+`,
 (SELECT GROUP_CONCAT(skin) FROM ${sales} WHERE golfer=?) AS owned,
 (SELECT skin FROM up12_equipped WHERE golfer=?) AS skin`,[id,id,id,id]];
 function decode(row){
   const owned=(row.owned||"").split(",").filter(s=>skins.includes(s));
   return {coins:row.coins,owned,skin:owned.includes(row.skin)?row.skin:"classic"};
 }
 async function inventory(id,action,skin){
   if(!id)throw Error("Missing golfer");
   const ops=[];
   if(action!==undefined){
     if(!["buy","equip"].includes(action)||!(skins.includes(skin)||action==="equip"&&skin==="classic"))throw Error("Invalid ball");
     // The ownership row is also the debit. A single guarded write prevents
     // overdrafts, and the primary key makes duplicate purchases harmless.
     if(action==="buy"){
       const price=priceOf(skin);
       const table=price===750?"up12_anime_balls":"up12_balls";
       ops.push([`INSERT INTO ${table}(golfer,skin,price)
        SELECT ?,?,? WHERE (${net})>=? AND NOT EXISTS(SELECT 1 FROM ${sales} WHERE golfer=? AND skin=?)
        ON CONFLICT(golfer,skin) DO NOTHING`,[id,skin,price,id,id,price,id,skin]]);
     }
     ops.push([`INSERT INTO up12_equipped(golfer,skin)
      SELECT ?,? WHERE ?='classic' OR EXISTS(SELECT 1 FROM ${sales} WHERE golfer=? AND skin=?)
      ON CONFLICT(golfer) DO UPDATE SET skin=excluded.skin`,[id,skin,skin,id,skin]]);
   }
   ops.push(read(id));
   return decode((await query(ops)).at(-1)[0]);
 }
 return {inventory,read,decode,balanceSQL};
}
module.exports={shop,schema,skins,priceOf,tourRewards,podiumPrizes};
