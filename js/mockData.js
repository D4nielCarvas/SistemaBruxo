window.CitrusApp = window.CitrusApp || {};

window.CitrusApp.MockData = (function () {
  'use strict';

  function getDefaultProfile() {
    return {
      fullName: 'Eng. Agr. Ricardo Mendes',
      profession: 'Engenheiro Agrônomo — Especialista em Citricultura',
      registration: 'CREA-SP 5069123456',
      phone: '(16) 99123-4567',
      email: 'ricardo.citros@consultoriaagro.com.br',
      originCity: 'Itápolis/SP',
      defaultVisitFee: 2000,
      defaultKmRate: 0.80,
      defaultPaymentDays: 5,
      logoDataUrl: ''
    };
  }

  function getMockFarms() {
    return [
      {
        id: 'farm_mock_1',
        producerName: 'Agropecuária Santa Clara Ltda.',
        farmName: 'Fazenda Santa Clara Citros',
        cityState: 'Matão/SP',
        areaHa: 85,
        plantCount: '40.000 plantas',
        roundTripKm: 110,
        preferredSchedule: 'Quintas-feiras até as 16h',
        notes: 'Pomar de Pera Rio e Valência em produção; bordadura próxima a pomar vizinho com histórico de HLB.',
        isMock: true
      }
    ];
  }

  function getMockReports() {
    return [
      {
        id: 'rep_mock_1',
        farmId: 'farm_mock_1',
        farmName: 'Fazenda Santa Clara Citros',
        producerName: 'Agropecuária Santa Clara Ltda.',
        cityState: 'Matão/SP',
        areaText: '85 ha (40.000 plantas)',
        visitDate: '2026-12-10',
        phenology: 'Brotação de verão em estágio V2/V3 nos talhões 1 a 4; frutos em fase de chumbinho/bola de gude.',
        climate: 'Chuvas bem distribuídas na última quinzena (78 mm acumulados), umidade relativa elevada pela manhã.',
        vigor: 'Bom enfolhamento geral; leve deficiência pontual de zinco e manganês nas brotações novas do Talhão 3.',
        psyllidHlb: 'Captura de 2 adultos de Diaphorina citri em armadilhas da bordadura norte. Recomendada aplicação imediata com rotação de grupo químico e erradicação de 3 plantas sintomáticas marcadas.',
        mites: 'Baixa incidência de ácaro-da-leprose (< 2% dos frutos avaliados). Manter monitoramento quinzenal nos ramos internos.',
        otherPests: 'Presença moderada de minador-dos-citros nas brotações novas; sem incidência relevante de pinta-preta até o momento.',
        applicationTech: 'Turboatomizador revisado; bicos cônicos vazios substituídos na faixa superior. Pressão calibrada em 180 psi e velocidade de 5,5 km/h.',
        weedAndFert: 'Roçadeira ecológica operando na entrelinha; 2ª parcela da adubação nitrogenada/potássica programada para próxima semana.',
        priority1: 'Pulverização de controle de psilídeo com rotação para neonicotinoide + piretroide na bordadura e área total.',
        priority2: 'Aplicação foliar de Zn + Mn + B aproveitando o fluxo de brotação ativa para máxima absorção.',
        remoteMonitoring: 'Envio de fotos das 12 armadilhas adesivas e vídeos das brotações do Talhão 2 e 3 às quintas-feiras até as 16h.',
        photos: [],
        isMock: true
      }
    ];
  }

  function getMockSprayHistory() {
    return [
      {
        id: 'hist_mock_1',
        date: '2026-12-12',
        farmId: 'farm_mock_1',
        farmName: 'Fazenda Santa Clara Citros',
        plots: 'Talhões 1, 2 e 3 (Bordadura Norte)',
        product: 'Imidacloprido 200 SC',
        chemicalGroup: 'Neonicotinoide (4A)',
        dose: '100 mL/100L',
        tankVolume: '2000 L',
        qtyPerTank: '2,00 L/tanque (2.000 mL)',
        isMock: true
      },
      {
        id: 'hist_mock_2',
        date: '2026-12-12',
        farmId: 'farm_mock_1',
        farmName: 'Fazenda Santa Clara Citros',
        plots: 'Talhões 1, 2 e 3 (Bordadura Norte)',
        product: 'Óleo Mineral Assist',
        chemicalGroup: 'Adjuvante',
        dose: '250 mL/100L',
        tankVolume: '2000 L',
        qtyPerTank: '5,00 L/tanque (5.000 mL)',
        isMock: true
      }
    ];
  }

  return {
    getDefaultProfile: getDefaultProfile,
    getMockFarms: getMockFarms,
    getMockReports: getMockReports,
    getMockSprayHistory: getMockSprayHistory
  };
})();
