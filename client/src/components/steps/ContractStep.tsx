import { useState, useRef } from 'react';
import { ArrowLeft, FileText, PenTool, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useContract } from '@/contexts/ContractContext';
import { useToast } from '@/hooks/use-toast';
import { generateProtocolNumber, formatDate, maskCPF, maskPhone } from '@/lib/validators';
import { apiRequest } from '@/lib/queryClient';
import { brandConfig, contractConfig } from '@/config/branding';

interface ClientData {
  id: string;
  client_name: string;
  client_cpf: string;
  client_email: string;
  client_phone: string | null;
  contract_html: string;
  protocol_number: string | null;
}

interface ContractStepProps {
  clientData?: ClientData;
}

export const ContractStep = ({ clientData }: ContractStepProps) => {
  const { govbrData, contractData, setContractData, setCurrentStep } = useContract();
  const { toast } = useToast();
  const [hasScrolled, setHasScrolled] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      if (scrollTop + clientHeight >= scrollHeight - 50) {
        setHasScrolled(true);
      }
    }
  };

  const generateContractHTML = (signedAt?: Date) => {
    const now = signedAt || new Date();
    const protocol = clientData?.protocol_number || contractData?.protocol_number || generateProtocolNumber();
    
    const clausesHTML = contractConfig.clauses.map(clause => `
      <h3 style="font-weight: bold; margin-top: 25px; margin-bottom: 10px;">${clause.title}</h3>
      <p style="text-align: justify; line-height: 1.6;">${clause.content}</p>
    `).join('');

    const userName = govbrData?.nome || clientData?.client_name || 'N/A';
    const userCpf = govbrData?.cpf || (clientData ? maskCPF(clientData.client_cpf) : 'N/A');
    const userEmail = govbrData?.email || clientData?.client_email || 'N/A';
    const userPhone = clientData?.client_phone ? maskPhone(clientData.client_phone) : '';

    const signatureSection = `
      <div style="margin-top: 50px; padding-top: 30px; border-top: 2px solid #1351B4;">
        <h2 style="color: #333; font-weight: bold; margin-bottom: 20px;">${contractConfig.signature.title}</h2>
        <p style="margin-bottom: 8px;">${contractConfig.signature.signedText} <strong>${formatDate(now)}</strong></p>
        <p style="margin-bottom: 8px;"><strong>${contractConfig.signature.authMethod}</strong> ${contractConfig.signature.authValue}</p>
        <p style="margin-bottom: 30px;"><strong>${contractConfig.signature.securityLevel}</strong> ${govbrData?.nivel_conta?.toLowerCase() || 'prata'}</p>
        
        <div style="margin-top: 30px; padding: 30px; border: 1px solid #ccc; text-align: center; max-width: 400px; margin-left: auto; margin-right: auto; background-color: #fafafa;">
          <p style="font-family: 'Brush Script MT', 'Segoe Script', 'Bradley Hand', cursive; font-size: 32px; color: #1a365d; margin: 0 0 10px 0; line-height: 1.2;">${userName}</p>
          <div style="border-bottom: 1px solid #333; width: 250px; margin: 0 auto 15px auto;"></div>
          <p style="margin: 0; font-weight: bold; font-size: 14px;">${userName}</p>
          <p style="margin: 5px 0; color: #666; font-size: 13px;">CPF: ${userCpf}</p>
          <p style="margin: 5px 0; color: #1351B4; font-size: 12px;">${contractConfig.signature.signedVia}</p>
        </div>
      </div>
    `;

    return {
      html: `
        <div style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; color: #333;">
          <header style="text-align: center; margin-bottom: 40px; border-bottom: 2px solid #1351B4; padding-bottom: 20px;">
            ${brandConfig.logoUrl ? `<img src="${brandConfig.logoUrl}" alt="${brandConfig.companyName}" style="height: 60px; margin-bottom: 20px;" />` : ''}
            <h1 style="color: #1351B4; margin: 0;">${contractConfig.title}</h1>
            <p style="color: #666; margin-top: 10px;">Protocolo: <strong>${protocol}</strong></p>
          </header>
          
          <section style="margin-bottom: 30px;">
            <h2 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 10px;">${contractConfig.contractorSection}</h2>
            <p><strong>Nome:</strong> ${userName}</p>
            <p><strong>CPF:</strong> ${userCpf}</p>
            <p><strong>Email:</strong> ${userEmail}</p>
            ${userPhone ? `<p><strong>Telefone:</strong> ${userPhone}</p>` : ''}
          </section>
          
          <section style="margin-bottom: 30px;">
            <h2 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 10px;">${contractConfig.clausesSection}</h2>
            ${clausesHTML}
          </section>
          
          ${signatureSection}
        </div>
      `,
      protocol,
    };
  };

  const handleSign = async () => {
    if (!hasScrolled || !agreed) {
      toast({
        title: contractConfig.toastScrollTitle,
        description: contractConfig.toastScrollDescription,
        variant: 'destructive',
      });
      return;
    }

    if (!govbrData) {
      toast({
        title: 'Erro',
        description: 'Dados do GOV.BR nao encontrados. Por favor, autentique novamente.',
        variant: 'destructive',
      });
      return;
    }

    setIsSigning(true);
    
    try {
      const { html, protocol } = generateContractHTML();
      const now = new Date().toISOString();
      
      if (clientData) {
        await apiRequest('PATCH', `/api/contracts/${clientData.id}`, {
          contract_html: html,
          status: 'signed',
          signed_at: now,
        });

        await apiRequest('POST', '/api/signature-logs', {
          contract_id: clientData.id,
          ip_address: '0.0.0.0',
          user_agent: navigator.userAgent,
          timestamp: now,
          govbr_token_hash: btoa(govbrData.cpf + now),
          govbr_auth_time: now,
        });

        setContractData({
          id: clientData.id,
          protocol_number: protocol,
          signed_at: now,
          contract_html: html,
        });
      } else {
        const userResponse = await apiRequest('POST', '/api/users', {
          cpf: govbrData.cpf,
          nome_completo: govbrData.nome,
          email: govbrData.email || '',
          govbr_verified: true,
          govbr_nivel_conta: govbrData.nivel_conta,
        });

        const userData = await userResponse.json();

        const contractResponse = await apiRequest('POST', '/api/contracts', {
          user_id: userData.id,
          contract_html: html,
          status: 'signed',
          signed_at: now,
          protocol_number: protocol,
          client_name: govbrData.nome,
          client_cpf: govbrData.cpf.replace(/\D/g, ''),
          client_email: govbrData.email || '',
        });

        const newContractData = await contractResponse.json();

        await apiRequest('POST', '/api/signature-logs', {
          contract_id: newContractData.id,
          ip_address: '0.0.0.0',
          user_agent: navigator.userAgent,
          timestamp: now,
          govbr_token_hash: btoa(govbrData.cpf + now),
          govbr_auth_time: now,
        });

        await apiRequest('POST', '/api/audit-trail', {
          contract_id: newContractData.id,
          action: 'signed',
          user_id: userData.id,
          metadata: {
            signed_via: 'govbr',
            nivel_conta: govbrData.nivel_conta,
          },
        });

        setContractData({
          id: newContractData.id,
          protocol_number: protocol,
          signed_at: now,
          contract_html: html,
        });
      }

      toast({
        title: contractConfig.toastSuccessTitle,
        description: contractConfig.toastSuccessDescription,
      });

      setCurrentStep(3);
    } catch (error: any) {
      console.error('Error signing contract:', error);
      toast({
        title: contractConfig.toastErrorTitle,
        description: contractConfig.toastErrorDescription,
        variant: 'destructive',
      });
    } finally {
      setIsSigning(false);
    }
  };

  const { html, protocol } = generateContractHTML();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
      <div className="text-center mb-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2" data-testid="text-contract-title">
          {contractConfig.pageTitle}
        </h2>
        <p className="text-muted-foreground">
          Protocolo: <span className="font-mono font-semibold text-primary" data-testid="text-protocol">{protocol}</span>
        </p>
      </div>

      <div className="glass-card mb-6">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <FileText className="w-5 h-5 text-primary" />
          <span className="font-medium text-foreground">{contractConfig.title}</span>
        </div>
        
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="h-96 overflow-y-auto p-4 bg-white"
          dangerouslySetInnerHTML={{ __html: html }}
          data-testid="contract-viewer"
        />
        
        {!hasScrolled && (
          <div className="flex items-center gap-2 px-4 py-3 bg-warning/10 border-t border-warning/20">
            <AlertCircle className="w-4 h-4 text-warning" />
            <span className="text-sm text-warning">{contractConfig.scrollWarning}</span>
          </div>
        )}
      </div>

      <div className="glass-card p-4 mb-6">
        <div className="flex items-start gap-3">
          <Checkbox
            id="agreement"
            checked={agreed}
            onCheckedChange={(checked) => setAgreed(checked as boolean)}
            disabled={!hasScrolled}
            className="mt-0.5"
            data-testid="checkbox-agreement"
          />
          <label
            htmlFor="agreement"
            className={`text-sm ${hasScrolled ? 'text-foreground cursor-pointer' : 'text-muted-foreground'}`}
          >
            {contractConfig.agreementText}
          </label>
        </div>
      </div>

      <div className="flex justify-between gap-2 flex-wrap">
        <Button
          variant="outline"
          onClick={() => setCurrentStep(1)}
          className="gap-2"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>
        
        <Button
          onClick={handleSign}
          disabled={!hasScrolled || !agreed || isSigning}
          className="gap-2 h-12 px-6"
          data-testid="button-sign"
        >
          {isSigning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {contractConfig.signButtonLoading}
            </>
          ) : (
            <>
              <PenTool className="w-4 h-4" />
              {contractConfig.signButton}
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
