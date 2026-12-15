/* Daily indicators. Each observation uses only its own bar and preceding bars. */
(function installTechnicalIndicators() {
  "use strict";
  // id, group, display name, default period, output lines, additional fields, calculation, reading
  const specs = [
    ["ma","趋势","MA 简单均线",20,["MA"],[],"最近 N 日收盘价的算术平均。","价格持续站上均线，可作为趋势过滤条件。"],
    ["ema","趋势","EMA 指数均线",20,["EMA"],[],"权重 2/(N+1)，从首个有效价格递推。","比同周期 MA 更快响应价格变化。"],
    ["wma","趋势","WMA 加权均线",20,["WMA"],[],"窗口内按 1 至 N 线性加权，最近一日权重最大。","与慢均线比较，衡量近期趋势。"],
    ["bbi","趋势","BBI 多空指标",0,["BBI"],[],"3、6、12、24 日简单均线的均值。","收盘价穿越 BBI 可作为多周期趋势信号。"],
    ["macd","趋势","MACD 趋势动量",9,["DIF","DEA","柱"],[],"DIF = EMA12 − EMA26；DEA 是 DIF 的 N 日 EMA；柱 = 2 × (DIF − DEA)。","DIF 上穿 DEA 是动量转强信号，横盘时交叉会更频繁。"],
    ["trix","趋势","TRIX 三重指数",12,["TRIX"],[],"收盘价连续三次 EMA(N)，计算其单期百分比变化。","零轴附近的交叉可判断平滑趋势转折。"],
    ["rsi","动量","RSI 相对强弱",14,["RSI"],[],"使用 Wilder 平滑的上涨与下跌额计算，区间 0–100。","强趋势中可长期超买，70/30 阈值宜配合趋势方向。"],
    ["roc","动量","ROC 变动率",12,["ROC"],[],"(收盘价 / N 日前收盘价 − 1) × 100。","适合判断固定持有周期内的价格动量。"],
    ["mom","动量","MTM 动量",12,["MTM"],[],"收盘价减 N 日前的收盘价，单位与价格相同。","观察零轴穿越；不同价格水平之间不宜直接比大小。"],
    ["bias","动量","BIAS 均线乖离",20,["BIAS"],[],"(收盘价 / MA(N) − 1) × 100。","可衡量偏离均线的程度，供回归型策略设阈值。"],
    ["cmo","动量","CMO 钱德动量",14,["CMO"],[],"窗口内上涨额减下跌额，除以两者之和，再乘 100。","区间 −100 至 100，衡量买卖力量的不平衡。"],
    ["kdj","摆动","KDJ 随机指标",9,["K","D","J"],["high","low"],"RSV 取 N 日高低区间位置；K、D 各按 1/3 递推，初值 50，J=3K−2D。","低位 K 上穿 D 可作为反弹候选信号。"],
    ["wr","摆动","Williams %R",14,["%R"],["high","low"],"−100 × (N 日最高价 − 收盘价) / N 日高低价差。","本库使用 −100 至 0 口径，−80 附近表示接近区间低端。"],
    ["cci","摆动","CCI 顺势指标",14,["CCI"],["high","low"],"典型价格取高、低、收盘均值，偏离均值后按 0.015 倍平均绝对离差标准化。","穿越 ±100 可用于识别方向性扩张。"],
    ["boll","通道与风险","BOLL 布林带",20,["中轨","上轨","下轨","带宽%"],[],"MA(N) ± 2 倍收盘价总体标准差；带宽按中轨归一化。","区分碰轨后的回归与带宽扩张时的趋势突破。"],
    ["don","通道与风险","Donchian 前期通道",20,["上轨","下轨","中轨"],["high","low"],"取截至昨日的 N 日最高与最低价，通道排除当日。","收盘突破前期上轨才构成入场信号。"],
    ["atr","通道与风险","ATR 真实波幅",14,["ATR","ATR%"],["high","low"],"真实波幅取日内振幅及高低点对昨收差值的最大值，以 Wilder 法平滑。","ATR% 可比较不同价格水平下的波动强弱。"],
    ["hv","通道与风险","HV 历史波动率",20,["HV%"],[],"N 个日对数收益的样本标准差 × √252 × 100。","使用 252 日年化口径，适合做波动过滤。"],
    ["dd","通道与风险","滚动回撤",60,["回撤%"],[],"(收盘价 / N 日最高收盘价 − 1) × 100。","表示相对近期峰值的损失，用于限制入场时机。"],
    ["obv","量价","OBV 能量潮",0,["OBV"],["volume"],"从零起算，收盘上涨加当日成交量、下跌扣除、持平不变。","观察成交量方向是否支持价格趋势。"],
    ["vma","量价","成交量比率",20,["量比"],["volume"],"当日成交量 / 此前 N 日成交量均值。","超过 1 表示高于近期均量，盘中未完成的量要谨慎比较。"],
    ["mfi","量价","MFI 资金流量",14,["MFI"],["high","low","volume"],"按典型价格涨跌区分正负资金流，N 日金流比转换到 0–100。","可与 RSI 对照，检查成交量是否支持价格变化。"]
  ];
  const catalog=specs.map(([id,group,name,n,lines,fields,formula,guide])=>({id,group,name,n,lines,fields,formula,guide}));
  const byId = new Map(catalog.map(s=>[s.id,s]));
  const valid=Number.isFinite;
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const std=(a,sample=false)=>{const m=mean(a);return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-(sample?1:0)));};
  const zip=(a,b,f)=>a.map((v,i)=>valid(v)&&valid(b[i])?f(v,b[i]):null);
  const shift=(a,n=1)=>a.map((_,i)=>i>=n?a[i-n]:null);
  function roll(a,n,fn) {
    let streak=0;
    return a.map((v,i)=>{streak=valid(v)?streak+1:0;return streak>=n?fn(a.slice(i+1-n,i+1)):null;});
  }
  function smooth(a,n,wilder=false) {
    let count=0, last=0, accum=0;
    return a.map(v=>{
      if(!valid(v)){count=0;last=0;accum=0;return null;}
      count++;
      if(wilder && count<=n){accum+=v;last=accum/count;}
      else last=count===1?v:last+(wilder?1/n:2/(n+1))*(v-last);
      return count>=n?last:null;
    });
  }
  function unpack(e) {
    const s=byId.get(e.id),line=e.line ?? s?.lines[0],n=e.n ?? s?.n;
    if(!s || !s.lines.includes(line) || (s.n ? !Number.isInteger(n)||n<2||n>500 : n!==0)) throw Error("指标名称、输出线或周期无效。");
    return {s,line,n};
  }
  function bars(e) {
    const {s,n}=unpack(e);
    if(s.id==="bbi")return 24;
    if(s.id==="macd")return e.line==="DIF"?26:26+n-1;
    if(s.id==="trix")return 3*(n-1)+2;
    return Math.max(1,n+(["rsi","roc","mom","cmo","don","hv","vma","mfi"].includes(s.id)?1:0));
  }
  function series(e,prices) {
    const {s,line,n}=unpack(e);
    for (const f of s.fields) if (!prices.some(p=>valid(p[f]) && (f!=="volume" || p[f]>0))) throw Error(s.name+" 需要真实"+({high:"最高价",low:"最低价",volume:"成交量"})[f]+"；可更换标的或导入含该列的日线。");
    const c=prices.map(p=>p.close),h=prices.map(p=>p.high),l=prices.map(p=>p.low),v=prices.map(p=>p.volume);
    const ma=(a,k)=>roll(a,k,mean), difference=(a,b)=>zip(a,b,(x,y)=>x-y);
    const delta=difference(c,shift(c));
    switch(s.id){
      case "ma":return ma(c,n);
      case "ema":return smooth(c,n);
      case "wma":return roll(c,n,a=>a.reduce((t,x,i)=>t+x*(i+1),0)/(n*(n+1)/2));
      case "bbi":{const m=[3,6,12,24].map(k=>ma(c,k));return c.map((_,i)=>m.every(x=>valid(x[i]))?mean(m.map(x=>x[i])):null);}
      case "macd":{const dif=difference(smooth(c,12),smooth(c,26)),dea=smooth(dif,n);return line==="DIF"?dif:line==="DEA"?dea:zip(dif,dea,(a,b)=>2*(a-b));}
      case "trix":{const t=smooth(smooth(smooth(c,n),n),n);return zip(t,shift(t),(a,b)=>100*(a/b-1));}
      case "roc":return zip(c,shift(c,n),(a,b)=>(a/b-1)*100);
      case "mom":return difference(c,shift(c,n));
      case "bias":return zip(c,ma(c,n),(a,b)=>(a/b-1)*100);
      case "rsi":{const gains=smooth(delta.map(d=>valid(d)?Math.max(0,d):null),n,true),loss=smooth(delta.map(d=>valid(d)?Math.max(0,-d):null),n,true);return zip(gains,loss,(a,b)=>a+b?100*a/(a+b):50);}
      case "cmo":return roll(delta,n,a=>{const total=a.reduce((t,x)=>t+Math.abs(x),0);return total?100*a.reduce((t,x)=>t+x,0)/total:0;});
      case "boll":{const m=ma(c,n),sd=roll(c,n,a=>std(a));return line==="中轨"?m:zip(m,sd,(a,b)=>line==="上轨"?a+2*b:line==="下轨"?a-2*b:400*b/a);}
      case "don":{const hi=shift(roll(h,n,a=>Math.max(...a))),lo=shift(roll(l,n,a=>Math.min(...a)));return line==="上轨"?hi:line==="下轨"?lo:zip(hi,lo,(a,b)=>(a+b)/2);}
      case "hv":return roll(zip(c,shift(c),(a,b)=>Math.log(a/b)),n,a=>std(a,true)*Math.sqrt(252)*100);
      case "dd":return zip(c,roll(c,n,a=>Math.max(...a)),(a,b)=>100*(a/b-1));
      case "wr":
      case "kdj":{const hi=roll(h,n,a=>Math.max(...a)),lo=roll(l,n,a=>Math.min(...a));let k=50,d=50;
        return c.map((p,i)=>{if(!valid(hi[i])||!valid(lo[i])){k=d=50;return null;}const r=hi[i]===lo[i]?50:100*(p-lo[i])/(hi[i]-lo[i]);
          if(s.id==="wr")return r-100;k=(2*k+r)/3;d=(2*d+k)/3;return line==="K"?k:line==="D"?d:3*k-2*d;});}
      case "atr":{const tr=c.map((_,i)=>valid(h[i])&&valid(l[i])?Math.max(h[i]-l[i],i?Math.abs(h[i]-c[i-1]):0,i?Math.abs(l[i]-c[i-1]):0):null);
        const a=smooth(tr,n,true);return line==="ATR"?a:zip(a,c,(x,y)=>100*x/y);}
      case "cci":{const tp=c.map((x,i)=>valid(h[i])&&valid(l[i])?(x+h[i]+l[i])/3:null);return roll(tp,n,a=>{const m=mean(a),dev=mean(a.map(x=>Math.abs(x-m)));return dev?(a.at(-1)-m)/(0.015*dev):0;});}
      case "obv":{let sum=0,started=false;return c.map((_,i)=>{if(!valid(v[i])){started=false;return null;}sum=started?sum+Math.sign(delta[i])*v[i]:0;started=true;return sum;});}
      case "vma":return zip(v,shift(ma(v,n)),(a,b)=>b?a/b:null);
      case "mfi":{const tp=c.map((p,i)=>valid(h[i])&&valid(l[i])?(p+h[i]+l[i])/3:null);
        const flow=tp.map((p,i)=>i && valid(p)&&valid(tp[i-1])&&valid(v[i])?Math.sign(p-tp[i-1])*p*v[i]:null);
        return roll(flow,n,a=>{const plus=a.reduce((t,x)=>t+Math.max(0,x),0),total=a.reduce((t,x)=>t+Math.abs(x),0);return total?100*plus/total:50;});}
    }
  }
  const expr=(id,line,n)=>({op:"ta",id,...(line?{line}:{}),...(n?{n}:{})});
  function describe(e){const {s,line,n}=unpack(e);return s.name.split(" ")[0]+(n?"("+n+")":"")+" · "+line;}
  globalThis.FinTechnical=Object.freeze({catalog,expr,series,describe,bars,workerSource:'('+installTechnicalIndicators.toString()+')()'});
})();
