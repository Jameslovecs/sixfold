import { resolveTimeframe } from './timeframe.js';
import { HEX_LENSES } from './hex-lenses.js';

const asserted=(text,pattern)=>{
  for(const m of text.matchAll(new RegExp(pattern.source,'gi'))){
    const before=text.slice(0,m.index).split(/[，。！？;；]|\bbut\b|但是|不过/i).at(-1);
    const after=text.slice(m.index+m[0].length).split(/[，。！？;；]|\bbut\b|但是|不过/i)[0];
    // Conservative clause-level checks: a question, hypothetical, negation or
    // resolved past event is not evidence of the visitor's present situation.
    const sentenceBefore=text.slice(0,m.index).split(/[。！？.!?;；]|\bbut\b|但是|不过/i).at(-1);
    if(/如果|假如|万一|要是|\b(?:if|unless)\b/i.test(sentenceBefore)
      || /难道|是否|不是|并非|没有|并未|不再|去年|过去|\b(?:not|never|haven't|isn't|wasn't|no longer|would|could|might)\b/i.test(before)
      || /\b(?:ended|resolved|lifted|last year|used to|is over|no longer)\b|(?:已经|已)?(?:结束|解除|取消)|不再|没有|不差|不错|吗|是否/i.test(after)
      || /^\s*(?:is|are|was|were|do|does|did)\b/i.test(before))continue;
    return m[0];
  }
  return '';
};
export function knownConditions(entry){
  const c=entry.context||{},text=[entry.question||'',c.conditions||''].join('。');
  let environment='auto',environmentQuote='',progress='auto',progressQuote='';
  const singleIncome=asserted(text,/只有固定工资|only a fixed salary/);
  environmentQuote=asserted(text,/行业(?:下行|低迷|不景气)|招聘冻结|没有招聘名额|订单(?:减少|下滑)|环境(?:不好|很差|受限)|hiring freeze|industry downturn|declining orders|environment is (?:poor|restrictive)/);
  if(environmentQuote)environment='constrained';
  else {environmentQuote=asserted(text,/已有(?:明确)?资源支持|已获得资源支持|客户需求(?:增加|增长)|环境(?:有利|有支持)|confirmed resource support|growing customer demand/);if(environmentQuote)environment='supportive';}
  progressQuote=asserted(text,/尚无(?:已验证的)?(?:新)?收入(?:来源|渠道)|没有(?:其他|新的|已验证的)?收入(?:来源|渠道)|还没有(?:付费客户|新客户|实际收入)|no (?:verified |new |other )?income (?:stream|source|channel)|no paying customers yet/);
  if(progressQuote)progress='none';
  else {progressQuote=asserted(text,/已有持续(?:收入|进展)|已经连续.{1,12}(?:收入增长|有收入|复购)|已有复购客户|sustained verified progress|recurring paying customers|consistent income growth/);if(progressQuote)progress='working';}
  if(c.environment&&c.environment!=='auto'){environment=c.environment;environmentQuote='';}
  if(c.progress&&c.progress!=='auto'){progress=c.progress;progressQuote='';}
  return {environment,environmentQuote,progress,progressQuote,singleIncome};
}
export function savingsProjection(entry,scope){
  const raw=entry.context||{},keys=['goalAmount','currentSaved','monthlyAvailable'];
  if(!scope.valid||scope.months<=0||!keys.every(k=>raw[k]!==''&&raw[k]!==undefined&&Number.isFinite(Number(raw[k]))))return null;
  const goal=Number(raw.goalAmount),current=Number(raw.currentSaved),monthly=Number(raw.monthlyAvailable);
  if(goal<=0||current<0||[goal,current,monthly].some(x=>Math.abs(x)>1e12))return null;
  const required=Math.max(0,goal-current)/scope.months,projected=current+monthly*scope.months,gap=Math.max(0,goal-projected);
  return {goal,current,monthly,required,projected,gap,months:scope.months,met:current>=goal,covered:gap<0.005};
}
export function scopedOutlook(entry,reading,context,locale='en'){
  const zh=locale==='zh-CN',L=(en,cn)=>zh?cn:en,scope=resolveTimeframe(entry,locale),facts=knownConditions(entry),money=context.intent==='wealth'?savingsProjection(entry,scope):null;
  const n=value=>new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(value);
  const reason=(basis,title,detail)=>({basis,title,detail});
  const reasons=[];let status='unknown',verdict,change;
  if(money){
    status=money.met&&money.covered?'met':money.covered?'supported':'gap';
    verdict=money.met&&money.covered?L('Your stated savings already meet this amount.','按你填写的数额，现有目标储蓄已达到这笔金额。'):money.covered?L('The stated saving pace can cover the goal in this window, if it continues.','如果你填写的结余速度能持续，这个期限内的储蓄计划可覆盖目标。'):L(`At the stated pace, this window ends ${n(money.gap)} short of the goal.`,`按目前填写的结余速度，本期目标仍有 ${n(money.gap)} 的缺口。`);
    reasons.push(reason(L('Calculation from your inputs','按你填写的金额计算'),L('The monthly pace versus the target','每月结余速度与目标的差距'),L(`Target ${n(money.goal)}; already saved ${n(money.current)}; available monthly ${n(money.monthly)}. Required monthly saving: ${n(money.required)}.`,`目标 ${n(money.goal)}；已为目标存下 ${n(money.current)}；每月可结余 ${n(money.monthly)}。所需月结余为 ${n(money.required)}。`)));
    reasons.push(reason(L('Calculation assumption','计算前提'),L('No assumed windfall or investment return','不假定意外收入或投资收益'),L(`Projected amount = ${n(money.current)} + ${n(money.monthly)} × ${n(money.months)} months = ${n(money.projected)}. The rate must remain available after expenses and other commitments. Non-month windows use an approximate month length.`,`预计金额 = ${n(money.current)} + ${n(money.monthly)} × ${n(money.months)} 个月 = ${n(money.projected)}。前提是扣除支出和其他安排后，这笔结余能持续。非整月期限按平均月长折算。`)));
    change=money.covered?L('Reassess if the money actually available each month falls below the required pace, or if the goal or deadline changes.','如果实际每月可结余金额低于所需速度，或目标、期限变化，就需要重新评估。'):L('A verified increase in monthly surplus, a lower target, or a later deadline would close this gap. Update the figures after actual income arrives.','实际月结余提高、目标降低或期限延长，才会缩小这个缺口。有真实收入到账后，再更新数字。');
  } else if(context.intent==='relationship'&&context.stage==='boundary'){
    status='boundary';verdict=L('This window does not create permission to resume contact. Respect the stated boundary throughout it.','这个期限不构成重新联系的许可。本期应持续尊重对方已表达的边界。');change=L('Only an explicit, voluntary change from the other person changes the contact boundary; elapsed time or another cast does not.','只有对方明确、自愿改变联系边界，情况才会变化；时间过去或再次起卦不构成许可。');
    reasons.push(reason(L('From your question','来自你的问题'),L('A boundary was already stated','已有明确的联系边界'),L('The question describes a refusal or no-contact request. A deadline cannot establish a change in the other person’s wishes.','问题描述了拒绝或不再联系的要求。设置一个期限，并不能说明对方的意愿会改变。')));
  } else if(context.intent==='sensitive'){
    verdict=L('A deadline does not supply the specialist facts needed for this decision.','有期限也不能补足这个决定所需的专业事实。');change=L('Reassess with verified information from a qualified source, not a stronger-sounding reading.','取得合适专业来源的核实信息后再评估，而不是依靠更肯定的卦象解读。');
  } else if(context.intent==='job'&&context.stage==='offer'){
    status='decision';verdict=L('The offer is already reported as received. Use this window to verify its written terms and decide your next step; follow the employer’s actual reply deadline.','你已说明收到 offer。本期要核实书面条件并决定下一步；回复时间以雇主的实际截止日为准。');change=L('Reassess when written terms, outstanding conditions, your priorities, or the employer’s deadline change.','书面条件、待满足事项、你的优先事项或雇主截止日改变时，再重新评估。');
    reasons.push(reason(L('From your stated stage','来自你说明的阶段'),L('An offer is already present','已有 offer'),L('Receiving an offer is different from accepting it or completing onboarding. Verify any conditions before treating the next step as settled.','收到 offer、接受 offer 和完成入职是不同节点。先核实附带条件，才能判断下一步是否已落实。')));
  } else if(facts.environment==='constrained'&&facts.progress==='none'){
    status='blocked';verdict=context.intent==='wealth'?L('Under the conditions you supplied, use this window to verify an income-growth path; the current evidence does not support expecting a major wealth jump.','按你提供的条件，本期应先验证增收路径；现有依据不足以支持“显著财富跃升”的预期。'):L('With the constraints and unverified path you described, address the bottleneck before treating the goal as achievable in this window.','你提供了外部限制，且路径尚未验证。本期应先解决阻碍，再判断目标是否具备实现条件。');
    change=L('Reassess when the specific external restriction eases and a trial produces observable progress. More optimism or simply waiting is not new evidence.','具体外部限制缓解，且尝试产生可观察的进展时，再重新评估。更乐观或单纯等待，都不算新增证据。');
  } else if(facts.progress==='working'){
    status='progress';verdict=L('There is a basis to keep advancing this goal during the window, provided the progress you reported continues. The final result remains unconfirmed.','你提供的持续进展，是本期继续推进的依据；前提是这种进展能够延续，最终结果仍需验证。');change=L('Reassess if progress stalls, costs change, or the external conditions no longer support the next milestone.','如果进展停滞、成本变化，或外部条件不再支持下一个节点，就重新评估。');
  } else if(facts.environment==='constrained'||facts.progress==='none'){
    status='conditional';verdict=L('Treat this window as a period to remove or test the stated constraint before committing to the full outcome.','本期先处理或验证你提供的限制条件，再对完整目标作承诺。');change=L('A completed trial or a confirmed change in the bottleneck would justify revising this assessment.','一次完成的验证，或阻碍条件得到确认的变化，会构成调整判断的依据。');
  } else {
    verdict=context.intent==='wealth'?L('There is not enough information to judge a wealth or income target in this window. Define the amount and the current income path first.','目前信息不足，不能判断本期能否达成财富或增收目标。先明确金额和当前收入路径。'):L('Use this window to verify the next milestone. The current details do not establish whether the final outcome will happen within it.','本期先验证下一个节点。目前提供的情况，还不能确定最终结果是否会在期限内发生。');
    change=L('Add a concrete goal and observable progress, then reassess against the same dates.','补充具体目标和可观察的进展，再按同一段日期重新评估。');
  }
  const envText={constrained:[L('You marked external conditions as restrictive.','你将外部条件标为受限。'),L('A real access, demand, or resource restriction can delay progress; identify which one applies before treating it as the cause.','实际的机会、需求或资源限制会拖慢推进；需要先确认是哪一项，而不是笼统归因为“环境不好”。')],supportive:[L('You marked external conditions as supportive.','你将外部条件标为有支持。'),L('Support helps only if it is available for the next concrete step; it does not establish the final result.','支持只有在下一步确实能用上时才有意义，并不能证明最终结果。')]};
  if(facts.environment!=='auto')reasons.push(reason(facts.environmentQuote?L('From your wording','从你的表述识别'):L('Your selected condition','你选择的条件'),L('External conditions','外部条件'),(facts.environmentQuote?L(`You wrote “${facts.environmentQuote}”. `,`你提到“${facts.environmentQuote}”。`):envText[facts.environment][0]+' ')+envText[facts.environment][1]));
  const progressText={none:context.intent==='wealth'?L('A new source of income growth has not been verified. A deadline alone will not create it. Existing earnings may still support a savings goal; compare the surplus with the target.','新的增收来源尚未验证，设定期限本身不会让它出现。现有收入仍可能支持储蓄目标，需要对照实际结余和目标金额。'):L('No viable path has been verified yet. A new time window does not itself create an employer response, customer, or agreement.','可行路径尚未验证。设定期限本身，并不会带来招聘反馈、客户或共识。'),early:L('Early progress is a starting point. Check whether it repeats before extending it across the whole window.','初步进展只是起点。需要验证能否重复出现，才有依据将它延伸到整个期限。'),working:L('Sustained progress is a useful basis, but it must continue through the remaining milestones.','持续进展是有用依据，但仍需在剩余节点中继续得到验证。')};
  if(facts.progress!=='auto')reasons.push(reason(facts.progressQuote?L('From your wording','从你的表述识别'):L('Your selected condition','你选择的条件'),L('Evidence of progress','实际进展的证据'),(facts.progressQuote?L(`You wrote “${facts.progressQuote}”. `,`你提到“${facts.progressQuote}”。`):'')+progressText[facts.progress]));
  if(facts.singleIncome)reasons.push(reason(L('From your wording','从你的表述识别'),L('A single stated income source','目前说明了一种收入来源'),L(`You wrote “${facts.singleIncome}”. That is an existing income path; whether it can fund this goal depends on the amount left after expenses and the target size. It does not by itself mean the goal is impossible.`,`你提到“${facts.singleIncome}”。这本身是已有收入路径。能否支持本期目标，取决于扣除支出后的结余和目标大小，不能仅因此判断目标无法实现。`)));
  if(!reasons.length)reasons.push(reason(L('Still unknown','尚未提供'),L('The facts needed for a causal judgment','作出原因判断所需的事实'),context.intent==='wealth'?L('Your current income path, available monthly surplus, and measurable target are missing. The cast cannot fill them in.','目前缺少收入路径、每月可结余金额和可衡量目标，卦象不能补出这些事实。'):L('No confirmed environmental constraint or sustained progress was supplied. The app will not invent an unfavorable environment or a favorable response.','尚未提供确定的外部限制或持续进展；这里不会编造不利环境或有利反馈。')));
  const lens=HEX_LENSES[reading.primary.number-1];
  return {scope,status,verdict,reasons,change,money,goal:entry.context?.goal||'',symbolic:context.intent==='sensitive'?'':L(`Symbolic prompt only: ${lens.en}`,`仅作卦象提醒：${lens.zh}`),review:L('At the first checkpoint, record what actually changed and which reason still holds.','到第一个复盘节点，记录实际发生了什么变化、哪些原因仍然成立。')};
}
export function scopePlan(g,scope,locale='en'){
  if(!scope.valid)return;
  const zh=locale==='zh-CN',L=(en,cn)=>zh?cn:en;
  // Long horizons still start with a short test. Near deadlines compress preparation;
  // they never compress an employer's or another person's decision timetable.
  if(scope.days<=7){
    const labels=[L('At the start of this window','本期开始时'),L('Before the first checkpoint','首次复盘之前'),L('By the end of this window','本期结束前')];
    g.steps=g.steps.map((s,i)=>({...s,when:labels[i]}));
    g.checkpoint=L(`By ${scope.end}, review the observable output of the steps below. If an external reply has not arrived, record it as pending rather than treating the deadline as a prediction.`, `截至 ${scope.end}，检查下列步骤的实际产出。若外部回复尚未到达，就记为待定，不把截止日当成事情一定发生的时间。`)+' '+(g.context.intent==='relationship'&&g.context.stage==='boundary'?L('Continue respecting the no-contact boundary.','继续尊重不再联系的边界。'):'');
  }
  g.assumptions.push(L(`The assessment applies only to ${scope.start}–${scope.end}. The task schedule is a starting plan; it is not a promised date for an offer, income, or someone else’s decision.`,`判断仅针对 ${scope.start} 至 ${scope.end}。行动安排是起步计划，不是 offer、收入或他人决定的保证发生日期。`));
}
