import { render,screen,within,fireEvent } from '@testing-library/react';
import {it,expect,vi} from 'vitest';
import {StrategyComparison} from '@/components/dashboard/strategy-comparison';
import {defaultDealInput} from '@/lib/models/deal';
import {calculateDeal} from '@/lib/engine/deal-engine';
import {getDealReadiness} from '@/lib/deal-readiness';
it('does not show a loss for an unentered nightly rate beside a ready rental; accepts a valid revenue override',()=>{
 const m=structuredClone(defaultDealInput);m.purchase.dealName='Fictional test';m.purchase.purchasePrice=285000;m.longTerm.grossRentMonthly=1850;m.airbnb.adr=0;m.airbnb.annualRevenueOverride=null;
 expect(getDealReadiness(m,'longTerm').ready).toBe(true);expect(getDealReadiness(m,'airbnb').missing).toEqual(['ADR']);
 const open=vi.fn();const props={input:m,data:calculateDeal(m),holdYears:10,visibleStrategies:['longTerm','airbnb'] as ('longTerm'|'airbnb')[],inlineModelingViews:true,onToggleVisibleStrategy:vi.fn(),onCompleteStrategy:open};
 const tree=render(<StrategyComparison {...props}/>);const board=screen.getByRole('region',{name:'Strategy comparison board'});
 expect(within(board).getAllByText('Monthly operating result')).toHaveLength(1);expect(within(board).getByRole('button',{name:'Airbnb / STR'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(within(board).getByRole('button',{name:'Add nightly rate'}));expect(open).toHaveBeenCalledWith('airbnb');
 const next=structuredClone(m);next.airbnb.annualRevenueOverride=36000;tree.rerender(<StrategyComparison {...props} input={next} data={calculateDeal(next)}/>);
 expect(within(board).getAllByText('Monthly operating result')).toHaveLength(2);expect(within(board).queryByRole('button',{name:'Add nightly rate'})).toBeNull();
});