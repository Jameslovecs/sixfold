export function wealthGuidance(context,L){
  return {
    headline:L('Make the income goal measurable within your window','把本期的增收目标变成可衡量的结果'),
    answer:L('“Getting rich” needs a concrete meaning: a savings amount, recurring income, or a measurable increase. Use the timeframe below to assess the current path and identify what would need to change.','“发财”需要先明确是存下一笔钱、获得持续收入，还是收入增长到某个程度。下面会在选定期限内评估当前路径，并指出哪些条件需要改变。'),
    steps:[
      {when:L('First session','第一步'),title:L('Write the target and current baseline','写清目标与当前起点'),body:L('Choose one measurable target and keep the units consistent. If it is a savings goal, enter the amount, what is already set aside for it, and the monthly surplus available after expenses and existing commitments.','选一个可衡量的目标，所有金额使用同一币种。如果是储蓄目标，填写目标金额、已为此存下的金额，以及扣除支出和已有安排后每月真正可用的结余。'),done:L('One amount or recurring-income target, with a dated baseline.','一个金额或持续收入目标，以及有日期的当前起点。')},
      {when:L('First small test','第一次小验证'),title:L('Test one realistic income path','验证一条实际可行的增收路径'),body:L('Choose a path that fits your current skills and resources: for example, a role discussion, an existing skill offered as a service, or a customer need you can actually fulfill. Record the cost, time spent, and money actually received.','选择符合当前技能和资源的路径，例如就岗位职责与收入进行沟通、用已有技能提供服务，或满足一个真实客户需求。记录成本、时间，以及实际收到的钱。'),done:L('One completed test with an actual response or payment, not just expected income.','一次完成的验证，有实际回应或到账，而不只是预计收入。')},
      {when:L('At each checkpoint','到每次复盘时'),title:L('Compare results with the required pace','把实际结果与所需速度对照'),body:L('Distinguish one-off receipts from repeatable income. Compare the amount actually available with the pace needed for the goal. If there is a gap, change the target, timeframe, or feasible earning/spending plan and reassess.','区分一次性收入和可重复收入。将真正可用的金额与达标所需速度比较；存在缺口时，调整目标、期限，或可行的收支安排，再重新评估。'),done:L('A recorded gap or surplus, with one specific adjustment.','一个记录清楚的缺口或余量，以及一项具体调整。')}
    ],
    risk:L('Treating hoped-for income or a favorable symbol as money already available can make an unrealistic goal look affordable.','把期待中的收入或吉利卦象当作已经可用的钱，会让不现实的目标显得能够实现。'),
    checkpoint:L('Review money actually received and available after costs. A change in verified monthly surplus or recurring demand is a reason to update the assessment.','复盘实际到账、扣除成本后仍可用的金额。经过验证的月结余或持续需求出现变化，才是更新判断的依据。'),
    followup:L('What amount or income level do you mean, and what part of the current environment or income path is actually limiting it?','你说的目标是多少金额或什么收入水平？现有环境或收入路径中，究竟哪项条件限制了它？'),
    sourceKeys:['moneygoal','cashflow']
  };
}
