/* 纯状态规则；页面与测试共用。行情完全虚构。 */
var Phase2Rules=(function(){
  var paths={
    ANL:[42,43,45,44,39,37,41,43],
    LUC:[18,20,19,21,24,26,23,25],
    MIR:[30,32,35,22,7,2,0,0]
  };
  function initialStats(pill){return pill==='red'?{stamina:85,sanity:15}:{stamina:15,sanity:85}}
  function supplyName(pill){return pill==='red'?'稳定雾化剂':'体力补给贴'}
  function applySupply(stats,pill){return pill==='red'?{stamina:stats.stamina,sanity:60}:{stamina:60,sanity:stats.sanity}}
  function stockPrice(symbol,tick){var p=paths[symbol];return p?p[Math.min(Math.max(0,tick),p.length-1)]:null}
  function equity(book){var total=book.cash;Object.keys(book.holdings).forEach(function(s){total+=book.holdings[s]*stockPrice(s,book.tick)});return total}
  function trade(book,side,symbol,quantity){
    var q=Number(quantity),price=stockPrice(symbol,book.tick);
    if(!Number.isInteger(q)||q<1||q>99||price===null)return {error:'数量需为 1–99 的整数。'};
    var next={tick:book.tick,cash:book.cash,holdings:Object.assign({},book.holdings),costBasis:Object.assign({},book.costBasis||{}),history:book.history.slice(),bought:book.bought,sold:book.sold,selected:symbol};
    if(side==='buy'){
      if(price===0)return {error:'该证券已停牌。'};
      if(next.cash<price*q)return {error:'可用余额不足。'};
      next.cash-=price*q;next.holdings[symbol]=(next.holdings[symbol]||0)+q;next.costBasis[symbol]=(next.costBasis[symbol]||0)+price*q;next.bought++;
    }else if(side==='sell'){
      if((next.holdings[symbol]||0)<q)return {error:'持仓数量不足。'};
      var average=(next.costBasis[symbol]||0)/next.holdings[symbol];next.cash+=price*q;next.holdings[symbol]-=q;next.costBasis[symbol]=Math.max(0,(next.costBasis[symbol]||0)-average*q);next.sold++;
    }else return {error:'交易方向无效。'};
    next.history.unshift({side:side,symbol:symbol,quantity:q,price:price,tick:book.tick});
    return {book:next};
  }
  function passwordClue(date,bookNumber,page,mark){return date==='0314'&&bookNumber===3&&page===14?mark:null}
  function migrateRemaining(seconds,oldLimit,newLimit){var current=Number(seconds),previous=Number(oldLimit),next=Number(newLimit);if(!isFinite(current)||!isFinite(previous)||previous<=0||!isFinite(next)||next<=0)return next>0?next:0;return Math.max(0,Math.min(next,Math.ceil(current/previous*next)))}
  function timeoutEnding(supplyTaken,pill){return supplyTaken?(pill==='red'?2:1):5}
  function timePressure(seconds,total){var remaining=Math.max(0,Number(seconds)||0),ratio=Math.max(0,Math.min(1,remaining/total)),warning=Math.max(0,Math.min(1,(60-remaining)/60)),intensity=Math.pow(warning,2.2);return {ratio:ratio,red:intensity*.58,blur:intensity*4.5}}
  function canComplete(office){return !!(office.supplyUsed&&office.computerUnlocked&&office.medicalViewed.length===4&&office.stockViewed.length===4&&office.stock.bought>0&&office.stock.sold>0&&equity(office.stock)>0)}
  return {initialStats:initialStats,supplyName:supplyName,applySupply:applySupply,stockPrice:stockPrice,equity:equity,trade:trade,passwordClue:passwordClue,migrateRemaining:migrateRemaining,timeoutEnding:timeoutEnding,timePressure:timePressure,canComplete:canComplete};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Phase2Rules;
