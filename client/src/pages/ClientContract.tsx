import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ContractProvider, useContract } from '@/contexts/ContractContext';
import { StepIndicator } from '@/components/StepIndicator';
import { GovBRStep } from '@/components/steps/GovBRStep';
import { ContractStep } from '@/components/steps/ContractStep';
import { SuccessStep } from '@/components/steps/SuccessStep';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, FileX } from 'lucide-react';

const steps = [
  { title: 'GOV.BR', description: 'Autenticacao' },
  { title: 'Contrato', description: 'Revisao e assinatura' },
];

interface ContractRecord {
  id: string;
  client_name: string;
  client_cpf: string;
  client_email: string;
  client_phone: string | null;
  contract_html: string;
  protocol_number: string | null;
  status: string | null;
  signed_at: string | null;
  access_token: string | null;
}

const ClientContractFlow = ({ contract }: { contract: ContractRecord }) => {
  const { currentStep, setCurrentStep, setContractData } = useContract();

  useEffect(() => {
    setContractData({
      id: contract.id,
      protocol_number: contract.protocol_number || undefined,
      contract_html: contract.contract_html,
    });
    setCurrentStep(1);
  }, [contract, setContractData, setCurrentStep]);

  const renderStep = () => {
    switch (currentStep) {
      case 0:
      case 1:
        return <GovBRStep clientData={contract} />;
      case 2:
        return <ContractStep clientData={contract} />;
      case 3:
        return <SuccessStep />;
      default:
        return <GovBRStep clientData={contract} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {currentStep > 0 && currentStep < 3 && (
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border">
          <div className="max-w-4xl mx-auto">
            <StepIndicator steps={steps} currentStep={currentStep - 1} />
          </div>
        </header>
      )}

      <main>{renderStep()}</main>
    </div>
  );
};

const ClientContract = () => {
  const { token } = useParams<{ token: string }>();
  const [contract, setContract] = useState<ContractRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchContract = async () => {
      if (!token) {
        setError('Token invalido');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/contracts/${token}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('Contrato nao encontrado');
          } else {
            setError('Erro ao carregar o contrato');
          }
          setLoading(false);
          return;
        }

        const data = await response.json();

        if (data.status === 'signed') {
          setError('Este contrato ja foi assinado');
        } else {
          setContract(data as ContractRecord);
        }
      } catch (err) {
        console.error('Error fetching contract:', err);
        setError('Erro ao carregar o contrato');
      } finally {
        setLoading(false);
      }
    };

    fetchContract();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" data-testid="loading-spinner" />
          <p className="text-muted-foreground">Carregando contrato...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            {error === 'Este contrato ja foi assinado' ? (
              <FileX className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            ) : (
              <AlertCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
            )}
            <CardTitle data-testid="text-error-title">{error}</CardTitle>
            <CardDescription>
              {error === 'Este contrato ja foi assinado'
                ? 'Este contrato ja foi assinado anteriormente. Entre em contato com o remetente se precisar de uma copia.'
                : 'O link que voce acessou pode estar incorreto ou expirado. Verifique com o remetente.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!contract) return null;

  return (
    <ContractProvider>
      <ClientContractFlow contract={contract} />
    </ContractProvider>
  );
};

export default ClientContract;
