import { render, screen, within } from '@testing-library/react';
import { it, expect } from 'vitest';
import PrintPage from '@/app/print/page';
import { buildSampleDealPayload } from '@/lib/deal-templates';
import { defaultDealInput } from '@/lib/models/deal';
import { normalizeDealInput, encodeDealToShareParam, decodeDealFromShareParam } from '@/lib/share-link';
import { createScenarioRecord, encodeScenario } from '@/lib/scenario-storage';

const fixture = () => {
  const model = structuredClone(defaultDealInput);
  model.purchase.dealName = 'Audit property';
  model.longTerm.grossRentMonthly = 3000;
  return model;
};

it('explains estimated inputs and gives the numerical goal in the deal PDF', async () => {
  const model = buildSampleDealPayload();
  model.analysis = { kind: 'sample', minMonthlyCashFlow: 900 };
  model.purchase.propertyTaxAnnualOverride = null;
  model.purchase.insuranceAnnualOverride = 1720;
  render(await PrintPage({searchParams: Promise.resolve({scenario: encodeScenario(createScenarioRecord(model)), strategy:'longTerm'})}));
  const notes = screen.getByRole('region',{name:'Assumptions and goals'});
  expect(notes).toHaveTextContent('Property tax: estimated');
  expect(notes).toHaveTextContent('Insurance: entered');
  expect(notes).toHaveTextContent('Fictional sample');
  expect(notes).toHaveTextContent('See Executive Summary');
  const summary = screen.getByRole('heading', { name: 'Executive Summary' }).parentElement!;
  expect(within(summary).getByText('Monthly cash-flow goal').parentElement).toHaveTextContent(/Actual: .*Goal: \$900/);
});

it('share round trips strip extra undo fields and reject invalid snapshot ranges',()=>{
 const m=fixture();m.analysis={lastWorkout:{purchasePrice:250000,downPaymentPercent:.2,loanTermYears:1000} as NonNullable<typeof m.analysis>['lastWorkout']};
 const decoded=decodeDealFromShareParam(encodeDealToShareParam(m));
 expect(decoded?.analysis?.lastWorkout).toEqual({purchasePrice:250000,downPaymentPercent:.2});
 m.analysis.lastWorkout!.downPaymentPercent=2;
 expect(normalizeDealInput(m)).toBeNull();
});
it('malformed report tokens never silently display a default sample',async()=>{
 render(await PrintPage({searchParams:Promise.resolve({scenario:'invalid-token',strategy:'longTerm'})}));
 expect(screen.getByRole('heading',{name:'Unable to open this report'})).toBeInTheDocument();
 expect(screen.queryByText('Tampa Duplex - Sample Deal')).not.toBeInTheDocument();
});

it('report strategy selection cannot bypass validation of its active refinance loan',async()=>{
 const m=fixture();m.brrrr.arvOverride=300000;m.brrrr.refinanceTermYears=0;
 const token=encodeScenario(createScenarioRecord(m));
 render(await PrintPage({searchParams:Promise.resolve({scenario:token,strategy:'brrrr'})}));
 expect(screen.getByRole('heading',{name:'Unable to open this report'})).toBeInTheDocument();
});

it('full report and backup scenario codecs also whitelist undo metadata',async()=>{
 const {createScenarioRecord,encodeScenario,decodeScenario}=await import('@/lib/scenario-storage');
 const m=fixture();m.analysis={lastWorkout:{purchasePrice:250000,downPaymentPercent:.2,loanTermYears:1000} as NonNullable<typeof m.analysis>['lastWorkout']};
 const decoded=decodeScenario(encodeScenario(createScenarioRecord(m)));
 expect(decoded?.payload.analysis?.lastWorkout).toEqual({purchasePrice:250000,downPaymentPercent:.2});
});
