'use client';

import { useMemo, useState } from 'react';
import { applySensitivity, type SensitivityChanges } from '@/lib/mainstream-insights';
import { trackProductEvent } from '@/lib/product-analytics';
import type { DealInputModel, StrategyKey, StrategyOutput } from '@/lib/models/deal';

interface SensitivityProps {
  model: DealInputModel;
  strategy: StrategyKey;
  strategyLabel: string;
  output: StrategyOutput;
}

const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
}).format(value);

export function ProjectionStressTest(props: SensitivityProps) {
  const [open, setOpen] = useState(false);
  return (
    <details className="projection-stress-test" open={open}>
      <summary onClick={(event) => {
        event.preventDefault();
        if (!open) trackProductEvent('downside_compared', props.model, props.strategy);
        setOpen(!open);
      }}>What if income, costs, or sale price change?</summary>
      {open ? <SensitivityPanel key={props.strategy} {...props} /> : null}
    </details>
  );
}

function SensitivityPanel({ model, strategy, strategyLabel, output }: SensitivityProps) {
  const [down,setDown] = useState<SensitivityChanges>({incomePercent:-10,costPercent:10,exitPercent:-10});
  const [up,setUp] = useState<SensitivityChanges>({incomePercent:10,costPercent:-10,exitPercent:10});
  const conservative = useMemo(()=>applySensitivity(model,strategy,down).output,[model,strategy,down]);
  const optimistic = useMemo(()=>applySensitivity(model,strategy,up).output,[model,strategy,up]);
  const outcomes = (result: StrategyOutput) => ({
    sale: (result.cashFlowEvents ?? []).filter(e=>e.category==='sale').reduce((sum,e)=>sum+e.amount,0),
    profit: (result.cashFlowEvents ?? []).reduce((sum,e)=>sum+e.amount,0)
  });
  const period = strategy==='flip' ? `${model.flip.holdingMonths}-month hold` : `${model.assumptions.holdYears}-year hold`;
  const scenarios: [string, StrategyOutput][] = [['Conservative',conservative],['Base',output],['Optimistic',optimistic]];
  const value = (result: StrategyOutput) => strategy==='flip' ? result.calculationBreakdown?.flipMeta?.netProfit ?? 0 : result.monthlyCashFlow;
  return <div className="sensitivity-panel">
    <p><strong>{strategyLabel}</strong> · Illustrative stress tests, not probabilities. Your deal inputs stay unchanged.</p>
    <div className="sensitivity-results">{scenarios.map(([label,result])=>{
      const {sale,profit}=outcomes(result);
      return <div key={label} role="group" aria-label={`${label} scenario outcomes`}>
        <h4>{label}</h4><small>{period}</small>
        <dl>
          <div><dt>{strategy==='flip'?'Profit over the hold':'Monthly cash flow'}</dt><dd>{money(value(result))}</dd></div>
          <div><dt>{sale<0?'Cash required at sale':'Cash returned at sale'}</dt><dd>{money(Math.abs(sale))}</dd></div>
          <div><dt>Total modeled profit</dt><dd>{money(profit)}</dd></div>
        </dl>
      </div>;
    })}</div>
    {([['Conservative',down,setDown],['Optimistic',up,setUp]] as const).map(([name,values,setValues])=><fieldset key={name}>
      <legend>{name} changes</legend>
      <div className="sensitivity-inputs">{([['incomePercent','income'],['costPercent','cost'],['exitPercent','exit value']] as const).map(([key,label])=><label key={key}>{label} change %<input aria-label={`${name} ${label} change %`} type="number" min="-90" max="100" value={values[key]} onChange={e=>setValues({...values,[key]:Math.min(Math.max(Number(e.target.value),-90),100)})}/></label>)}</div>
    </fieldset>)}
    <p className="text-muted">Income changes adjust modeled rent, ancillary income or annual-total overrides. Cost changes adjust recurring monetary expenses, flat management, turnover costs and reserves, plus flip rehab. Occupancy, percentage fee rates and debt terms stay fixed. Setup costs, non-flip rehab and transaction charges are not cost-stressed. Exit changes adjust resale values; BRRRR uses the same ARV for refinance, so its loan proceeds and payments can also change. Sale cash is after selling costs and debt payoff; total profit includes all dated contributions and distributions.</p>
  </div>;
}
