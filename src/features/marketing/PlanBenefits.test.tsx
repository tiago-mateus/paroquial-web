import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { plans } from './offer';
import { PlanBenefits } from './PlanBenefits';
import { getPlanDetails } from './planPresentation';

describe('Apresentação dos recursos dos planos', () => {
  it('lists the official confirmed resources for Essencial with no pending placeholders', () => {
    render(<PlanBenefits plan={plans.find(({ id }) => id === 'premium')!} />);
    const included = screen.getByRole('list', { name: 'Recursos incluídos no plano Essencial' });
    expect(within(included).getByText('Até 15 igrejas e capelas')).toBeInTheDocument();
    expect(within(included).getByText('Mural de Orações com moderação')).toBeInTheDocument();
    expect(screen.queryByText('Fora da contratação atual.')).not.toBeInTheDocument();
  });

  it('keeps legacy basic aligned with Essencial resources', () => {
    render(<PlanBenefits plan={plans.find(({ id }) => id === 'basic')!} />);
    expect(screen.getByText('Até 15 igrejas e capelas')).toBeInTheDocument();
    expect(screen.getByText('Mural de Orações com moderação')).toBeInTheDocument();
    expect(screen.queryByText('Fora da contratação atual.')).not.toBeInTheDocument();
  });

  it('exposes unlimited capacities and assisted onboarding in Pro', () => {
    const pro = plans.find(({ id }) => id === 'pro')!;
    expect(getPlanDetails(pro).capacities.length).toBeGreaterThan(0);
    render(<PlanBenefits plan={pro} />);
    expect(screen.getByText('Igrejas e capelas ilimitadas')).toBeInTheDocument();
    expect(screen.getByText('Implantação assistida e suporte prioritário')).toBeInTheDocument();
  });
});
