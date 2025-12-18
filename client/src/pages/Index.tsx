import { ContractProvider, useContract } from '@/contexts/ContractContext';
import { StepIndicator } from '@/components/StepIndicator';
import { LandingStep } from '@/components/steps/LandingStep';
import { GovBRStep } from '@/components/steps/GovBRStep';
import { ContractStep } from '@/components/steps/ContractStep';
import { SuccessStep } from '@/components/steps/SuccessStep';
import { brandConfig } from '@/config/branding';

const steps = [
  { title: 'Início', description: 'Bem-vindo' },
  { title: 'GOV.BR', description: 'Autenticação' },
  { title: 'Contrato', description: 'Revisão e assinatura' },
  { title: 'Conclusão', description: 'Sucesso' },
];

const ContractFlow = () => {
  const { currentStep } = useContract();

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <LandingStep />;
      case 1:
        return <GovBRStep />;
      case 2:
        return <ContractStep />;
      case 3:
        return <SuccessStep />;
      default:
        return <LandingStep />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Step Indicator - only show on steps 1-2 */}
      {currentStep > 0 && currentStep < 3 && (
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border">
          <div className="max-w-4xl mx-auto">
            <StepIndicator steps={steps.slice(1, 3)} currentStep={currentStep - 1} />
          </div>
        </header>
      )}

      {/* Main Content */}
      <main>{renderStep()}</main>

      {/* Footer */}
      {currentStep === 0 && (
        <footer className="py-6 px-4 border-t border-border bg-card">
          <div className="max-w-4xl mx-auto text-center text-sm text-muted-foreground">
            <p>{brandConfig.footerText}</p>
            <p className="mt-1">
              Autenticação segura via{' '}
              <a 
                href="https://www.gov.br/pt-br" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                GOV.BR
              </a>
            </p>
          </div>
        </footer>
      )}
    </div>
  );
};

const Index = () => {
  return (
    <ContractProvider>
      <ContractFlow />
    </ContractProvider>
  );
};

export default Index;
