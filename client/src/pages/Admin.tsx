import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { brandConfig, contractConfig } from '@/config/branding';
import { FileText, Copy, Check, Plus, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import { validateCPF, formatCPF, formatPhone } from '@/lib/validators';
import type { Contract } from '@shared/schema';

interface ContractClause {
  title: string;
  content: string;
}

const Admin = () => {
  const { toast } = useToast();
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientCpf, setClientCpf] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  const [contractTitle, setContractTitle] = useState(contractConfig.title);
  const [clauses, setClauses] = useState<ContractClause[]>(contractConfig.clauses);

  const { data: contracts = [], isLoading: isLoadingContracts } = useQuery<Contract[]>({
    queryKey: ['/api/contracts'],
  });

  const createContractMutation = useMutation({
    mutationFn: async (contractData: {
      client_name: string;
      client_cpf: string;
      client_email: string;
      client_phone: string | null;
      contract_html: string;
      protocol_number: string;
      status: string;
    }) => {
      const response = await apiRequest('POST', '/api/contracts', contractData);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/contracts'] });
      const url = `${window.location.origin}/c/${data.access_token}`;
      setGeneratedUrl(url);
      toast({
        title: 'Contrato criado!',
        description: 'URL gerada com sucesso. Copie e envie ao cliente.',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Nao foi possivel criar o contrato. Tente novamente.',
        variant: 'destructive',
      });
    },
  });

  const handleCpfChange = (value: string) => {
    const formatted = formatCPF(value);
    setClientCpf(formatted);
  };

  const handlePhoneChange = (value: string) => {
    const formatted = formatPhone(value);
    setClientPhone(formatted);
  };

  const addClause = () => {
    setClauses([...clauses, { title: '', content: '' }]);
  };

  const removeClause = (index: number) => {
    setClauses(clauses.filter((_, i) => i !== index));
  };

  const updateClause = (index: number, field: 'title' | 'content', value: string) => {
    const updated = [...clauses];
    updated[index][field] = value;
    setClauses(updated);
  };

  const generateContractHTML = () => {
    const clausesHTML = clauses
      .map(
        (clause) => `
        <div style="margin-bottom: 20px;">
          <h3 style="font-weight: bold; margin-bottom: 8px;">${clause.title}</h3>
          <p style="text-align: justify; line-height: 1.6;">${clause.content}</p>
        </div>
      `
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${contractTitle}</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; }
          h1 { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; }
          h2 { color: #333; margin-top: 30px; }
          .contract-section { margin: 20px 0; }
          .signature-section { margin-top: 50px; padding: 20px; border: 2px solid #333; }
        </style>
      </head>
      <body>
        <h1>${contractTitle}</h1>
        
        <div class="contract-section">
          <h2>${contractConfig.contractorSection}</h2>
          <p><strong>Nome:</strong> {{CLIENT_NAME}}</p>
          <p><strong>CPF:</strong> {{CLIENT_CPF}}</p>
          <p><strong>E-mail:</strong> {{CLIENT_EMAIL}}</p>
          <p><strong>Telefone:</strong> {{CLIENT_PHONE}}</p>
        </div>

        <div class="contract-section">
          <h2>${contractConfig.clausesSection}</h2>
          ${clausesHTML}
        </div>

        <div class="signature-section" id="signature-placeholder">
        </div>
      </body>
      </html>
    `;
  };

  const handleCreateContract = async () => {
    if (!clientName.trim()) {
      toast({ title: 'Erro', description: 'Nome do cliente e obrigatorio', variant: 'destructive' });
      return;
    }

    const cpfNumbers = clientCpf.replace(/\D/g, '');
    if (!validateCPF(cpfNumbers)) {
      toast({ title: 'Erro', description: 'CPF invalido', variant: 'destructive' });
      return;
    }

    if (!clientEmail.trim() || !clientEmail.includes('@')) {
      toast({ title: 'Erro', description: 'E-mail invalido', variant: 'destructive' });
      return;
    }

    const contractHTML = generateContractHTML();
    const protocolNumber = `CONT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    createContractMutation.mutate({
      client_name: clientName.trim(),
      client_cpf: cpfNumbers,
      client_email: clientEmail.trim(),
      client_phone: clientPhone.replace(/\D/g, '') || null,
      contract_html: contractHTML,
      protocol_number: protocolNumber,
      status: 'pending',
    });
  };

  const copyToClipboard = async () => {
    if (generatedUrl) {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: 'Copiado!', description: 'URL copiada para a area de transferencia.' });
    }
  };

  const resetForm = () => {
    setClientName('');
    setClientCpf('');
    setClientEmail('');
    setClientPhone('');
    setContractTitle(contractConfig.title);
    setClauses(contractConfig.clauses);
    setGeneratedUrl(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'signed':
        return <Badge variant="default" className="bg-green-600"><CheckCircle2 className="w-3 h-3 mr-1" />Assinado</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-company-name">{brandConfig.companyName}</h1>
          <p className="text-muted-foreground mt-2">Criar novo contrato para assinatura</p>
        </div>

        {generatedUrl ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Check className="w-6 h-6" />
                Contrato Criado com Sucesso!
              </CardTitle>
              <CardDescription>
                Copie a URL abaixo e envie para o cliente assinar o contrato.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input value={generatedUrl} readOnly className="font-mono text-sm" data-testid="input-generated-url" />
                <Button onClick={copyToClipboard} variant="outline" data-testid="button-copy-url">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              <div className="flex gap-4">
                <Button onClick={resetForm} className="flex-1" data-testid="button-new-contract">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Novo Contrato
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Dados do Cliente</CardTitle>
                <CardDescription>Informacoes de quem vai assinar o contrato</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Nome Completo *</Label>
                    <Input
                      id="clientName"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Nome completo do cliente"
                      data-testid="input-client-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientCpf">CPF *</Label>
                    <Input
                      id="clientCpf"
                      value={clientCpf}
                      onChange={(e) => handleCpfChange(e.target.value)}
                      placeholder="000.000.000-00"
                      maxLength={14}
                      data-testid="input-client-cpf"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientEmail">E-mail *</Label>
                    <Input
                      id="clientEmail"
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="email@exemplo.com"
                      data-testid="input-client-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientPhone">Telefone</Label>
                    <Input
                      id="clientPhone"
                      value={clientPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                      data-testid="input-client-phone"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Conteudo do Contrato</CardTitle>
                <CardDescription>Personalize o titulo e as clausulas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="contractTitle">Titulo do Contrato</Label>
                  <Input
                    id="contractTitle"
                    value={contractTitle}
                    onChange={(e) => setContractTitle(e.target.value)}
                    placeholder="Ex: CONTRATO DE PRESTACAO DE SERVICOS"
                    data-testid="input-contract-title"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Label>Clausulas</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addClause} data-testid="button-add-clause">
                      <Plus className="w-4 h-4 mr-1" />
                      Adicionar Clausula
                    </Button>
                  </div>

                  {clauses.map((clause, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <Label>Clausula {index + 1}</Label>
                        {clauses.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeClause(index)}
                            data-testid={`button-remove-clause-${index}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <Input
                        value={clause.title}
                        onChange={(e) => updateClause(index, 'title', e.target.value)}
                        placeholder="Titulo da clausula"
                        data-testid={`input-clause-title-${index}`}
                      />
                      <Textarea
                        value={clause.content}
                        onChange={(e) => updateClause(index, 'content', e.target.value)}
                        placeholder="Conteudo da clausula"
                        rows={3}
                        data-testid={`input-clause-content-${index}`}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Button
              onClick={handleCreateContract}
              disabled={createContractMutation.isPending}
              className="w-full"
              size="lg"
              data-testid="button-create-contract"
            >
              <FileText className="w-5 h-5 mr-2" />
              {createContractMutation.isPending ? 'Criando...' : 'Criar Contrato e Gerar URL'}
            </Button>
          </div>
        )}

        {contracts.length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Contratos Criados</CardTitle>
              <CardDescription>Historico de contratos gerados</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingContracts ? (
                <p className="text-muted-foreground">Carregando...</p>
              ) : (
                <div className="space-y-3">
                  {contracts.map((contract) => (
                    <div
                      key={contract.id}
                      className="flex items-center justify-between gap-4 p-3 border rounded-md flex-wrap"
                      data-testid={`contract-row-${contract.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate" data-testid={`text-contract-name-${contract.id}`}>
                          {contract.client_name}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-contract-protocol-${contract.id}`}>
                          {contract.protocol_number}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {getStatusBadge(contract.status)}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const url = `${window.location.origin}/c/${contract.access_token}`;
                            navigator.clipboard.writeText(url);
                            toast({ title: 'URL copiada!' });
                          }}
                          data-testid={`button-copy-contract-url-${contract.id}`}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Admin;
