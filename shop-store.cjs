"use strict";
const skins=["basketball","football","baseball","dartball","8ball","bowling"];
const schema=[
 "CREATE TABLE IF NOT EXISTS up12_balls(golfer TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL CHECK(price=500), PRIMARY KEY(golfer,skin))",
 "CREATE TABLE IF NOT EXISTS up12_equipped(golfer TEXT PRIMARY KEY, skin TEXT NOT NULL)"
];
function shop(ledger, query){
 const net=`(SELECT COALESCE(SUM(coins),0) FROM ${ledger} WHERE golfer=?) -
 (SELECT COALESCE(SUM(price),0) FROM up12_balls WHERE golfer=?)`;
 const balanceSQL="SELECT "+net+" AS coins";
 const read=id=>[balanceSQL+`,
 (SELECT GROUP_CONCAT(skin) FROM up12_balls WHERE golfer=?) AS owned,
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
     if(action==="buy")ops.push([`INSERT INTO up12_balls(golfer,skin,price)
      SELECT ?,?,500 WHERE (${net})>=500 ON CONFLICT(golfer,skin) DO NOTHING`,[id,skin,id,id]]);
     ops.push([`INSERT INTO up12_equipped(golfer,skin)
      SELECT ?,? WHERE ?='classic' OR EXISTS(SELECT 1 FROM up12_balls WHERE golfer=? AND skin=?)
      ON CONFLICT(golfer) DO UPDATE SET skin=excluded.skin`,[id,skin,skin,id,skin]]);
   }
   ops.push(read(id));
   return decode((await query(ops)).at(-1)[0]);
 }
 return {inventory,read,decode,balanceSQL};
}
module.exports={shop,schema,skins};
