window.CitrusApp = window.CitrusApp || {};
window.CitrusApp.Modules = window.CitrusApp.Modules || {};

window.CitrusApp.Modules.Proposals = (function () {
  'use strict';

  function buildAreaText(areaHa, plantCount, cropType) {
    const parts = [];
    if (cropType) parts.push(cropType);
    if (areaHa) parts.push(areaHa + ' ha');
    if (plantCount) parts.push(plantCount);
    return parts.join(' / ') || 'A informar';
  }

  async function render(container) {
    const Storage = window.CitrusApp.Storage;
    const Utils = window.CitrusApp.Utils;
    const Calc = window.CitrusApp.Calculators;
    const [profile, farms, proposals] = await Promise.all([
      Storage.getProfile(),
      Storage.getFarms(),
      Storage.getProposals()
    ]);

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">📄 Proposta Comercial e Termo de Prestação de Serviços</h2>' +
          '<p class="page-desc">Gere propostas padronizadas 100% offline com cálculo automático de deslocamento.</p>' +
        '</div>' +
      '</div>' +

      '<div class="split-layout">' +
        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Dados da Proposta</h3>' +
            '<div class="form-group">' +
              '<label for="prop-farm-select">Selecionar Fazenda Cadastrada (opcional)</label>' +
              '<select id="prop-farm-select" class="form-control">' +
                '<option value="">-- Preencher manualmente --</option>' +
                farms.map(function (f) {
                  return '<option value="' + Utils.escapeHtml(f.id) + '">' + Utils.escapeHtml(f.farmName) + ' (' + Utils.escapeHtml(f.producerName) + ')</option>';
                }).join('') +
              '</select>' +
            '</div>' +

            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="prop-producer">Produtor / Contratante *</label>' +
                '<input type="text" id="prop-producer" class="form-control" required>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-farm-name">Nome da Fazenda *</label>' +
                '<input type="text" id="prop-farm-name" class="form-control" required>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-city">Município / UF *</label>' +
                '<input type="text" id="prop-city" class="form-control" required>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-area">Cultura / Área</label>' +
                '<input type="text" id="prop-area" class="form-control" placeholder="Ex.: Soja e Milho / 250 ha">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-date">Data da Proposta</label>' +
                '<input type="date" id="prop-date" class="form-control" value="' + Utils.todayISO() + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-schedule">Envio Remoto Semanal</label>' +
                '<input type="text" id="prop-schedule" class="form-control" value="Quintas-feiras até as 16h">' +
              '</div>' +
            '</div>' +

            '<h3 class="card-title" style="margin-top:14px;">Valores e Condições</h3>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="prop-fee">Honorários Mensais (R$)</label>' +
                '<input type="number" step="0.01" min="0" id="prop-fee" class="form-control" value="' + Utils.escapeHtml(profile.defaultVisitFee) + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-km">Distância ida e volta (km)</label>' +
                '<input type="number" step="1" min="0" id="prop-km" class="form-control" value="0">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-km-rate">Valor por km (R$/km)</label>' +
                '<input type="number" step="0.01" min="0" id="prop-km-rate" class="form-control" value="' + Utils.escapeHtml(profile.defaultKmRate) + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="prop-pay-days">Prazo de pagamento (dias úteis)</label>' +
                '<input type="number" step="1" min="1" id="prop-pay-days" class="form-control" value="' + Utils.escapeHtml(profile.defaultPaymentDays) + '">' +
              '</div>' +
            '</div>' +

            '<div class="summary-box" id="prop-summary-box"></div>' +

            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="btn-prop-pdf">🖨️ Gerar / Baixar PDF</button>' +
              '<button type="button" class="btn btn-secondary" id="btn-prop-copy">📋 Copiar para WhatsApp / E-mail</button>' +
              '<button type="button" class="btn btn-outline" id="btn-prop-save">💾 Salvar no Histórico</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Histórico de Propostas <span class="badge">' + proposals.length + '</span></h3>' +
            '<div id="proposals-history-list"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    function getFormData() {
      const fee = Number(document.getElementById('prop-fee').value) || 0;
      const km = Number(document.getElementById('prop-km').value) || 0;
      const kmRate = Number(document.getElementById('prop-km-rate').value) || 0;
      const travelCost = Calc.calculateTravelCost(km, kmRate);
      return {
        producerName: document.getElementById('prop-producer').value.trim() || '[Produtor]',
        farmName: document.getElementById('prop-farm-name').value.trim() || '[Fazenda]',
        cityState: document.getElementById('prop-city').value.trim() || '[Município/UF]',
        areaText: document.getElementById('prop-area').value.trim() || '[Área / Nº de plantas]',
        date: document.getElementById('prop-date').value || Utils.todayISO(),
        schedule: document.getElementById('prop-schedule').value.trim() || 'dia e horário combinados',
        visitFee: fee,
        roundTripKm: km,
        kmRate: kmRate,
        travelCost: travelCost,
        totalMonthly: fee + travelCost,
        paymentDays: parseInt(document.getElementById('prop-pay-days').value, 10) || profile.defaultPaymentDays || 5
      };
    }

    function updateSummary() {
      const d = getFormData();
      document.getElementById('prop-summary-box').innerHTML =
        '<div class="summary-row"><span>Honorários Técnicos Mensais</span><span>' + Utils.formatCurrency(d.visitFee) + '</span></div>' +
        '<div class="summary-row"><span>Reembolso de Deslocamento (' + Utils.formatNumber(d.roundTripKm, 0) + ' km × ' + Utils.formatCurrency(d.kmRate) + ')</span><span>' + Utils.formatCurrency(d.travelCost) + '</span></div>' +
        '<div class="summary-row total"><span>Investimento Total Mensal</span><span>' + Utils.formatCurrency(d.totalMonthly) + '</span></div>';
    }

    document.getElementById('prop-farm-select').addEventListener('change', function (e) {
      const farm = farms.find(function (f) { return f.id === e.target.value; });
      if (!farm) return;
      document.getElementById('prop-producer').value = farm.producerName || '';
      document.getElementById('prop-farm-name').value = farm.farmName || '';
      document.getElementById('prop-city').value = farm.cityState || '';
      document.getElementById('prop-area').value = buildAreaText(farm.areaHa, farm.plantCount, farm.cropType);
      document.getElementById('prop-km').value = farm.roundTripKm || 0;
      document.getElementById('prop-schedule').value = farm.preferredSchedule || 'Quintas-feiras até as 16h';
      updateSummary();
    });

    ['prop-fee', 'prop-km', 'prop-km-rate', 'prop-pay-days'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', updateSummary);
    });

    if (farms.length > 0) {
      document.getElementById('prop-farm-select').value = farms[0].id;
      document.getElementById('prop-farm-select').dispatchEvent(new Event('change'));
    } else {
      updateSummary();
    }

    function buildWhatsAppText(d) {
      return (
        '*PROPOSTA COMERCIAL E TERMO DE PRESTAÇÃO DE SERVIÇOS*\n' +
        '*Consultoria Agronômica Especializada*\n\n' +
        '*De:* ' + profile.fullName + ' (' + profile.registration + ') | ' + profile.phone + ' | ' + profile.email + '\n' +
        '*Para:* ' + d.producerName + '\n' +
        '*Propriedade:* ' + d.farmName + ' — ' + d.cityState + ' (' + d.areaText + ')\n' +
        '*Data:* ' + Utils.formatDateBR(d.date) + '\n\n' +
        '*1. OBJETIVO DA CONSULTORIA*\n' +
        'Prestação de serviços técnicos especializados no manejo integrado das culturas da propriedade, com foco no controle estratégico de pragas, doenças e plantas daninhas, equilíbrio nutricional, eficiência operacional das pulverizações e maximização da rentabilidade por hectare.\n\n' +
        '*2. ESCOPO DOS SERVIÇOS INCLUSOS*\n' +
        '• *Visitas Técnicas Presenciais Mensais:* Inspeção de campo, avaliação fenológica, fitossanitária e regulagem operacional.\n' +
        '• *Relatório Técnico Mensal:* Documento formal com diagnóstico completo, registros fotográficos e plano de ação para os próximos 30 dias.\n' +
        '• *Acompanhamento Remoto Semanal via WhatsApp:* Orientação contínua e recomendações semanais de pulverização.\n\n' +
        '*3. DINÂMICA DE ATENDIMENTO REMOTO*\n' +
        'Para garantir agilidade nas tomadas de decisão, a propriedade deverá enviar semanalmente fotos de monitoramento de campo/armadilhas e vídeos dos talhões no horário combinado (*' + d.schedule + '*). Todas as recomendações técnicas serão formalizadas por escrito no grupo da fazenda.\n\n' +
        '*4. INVESTIMENTO E CONDIÇÕES DE PAGAMENTO*\n' +
        '• *Honorários Técnicos Mensais:* ' + Utils.formatCurrency(d.visitFee) + '\n' +
        '• *Reembolso de Deslocamento:* Origem em ' + profile.originCity + ' — ' + Utils.formatNumber(d.roundTripKm, 0) + ' km (ida e volta) × ' + Utils.formatCurrency(d.kmRate) + '/km = *' + Utils.formatCurrency(d.travelCost) + '*\n' +
        '• *Total Mensal Estimado:* *' + Utils.formatCurrency(d.totalMonthly) + '*\n' +
        '• *Forma de Pagamento:* Em até *' + d.paymentDays + ' dias úteis* após a visita/emissão, via PIX ou transferência bancária.\n\n' +
        '*5. DISPOSIÇÕES GERAIS*\n' +
        '• *Custos Operacionais e Insumos:* Despesas com defensivos, fertilizantes, mão de obra e maquinário são de responsabilidade exclusiva do Contratante.\n' +
        '• *Responsabilidade Técnica / ART:* Quando aplicável emissão de ART junto ao conselho, as taxas correspondentes serão acordadas à parte.\n' +
        '• *Vigência:* Prazo indeterminado, podendo ser rescindido por qualquer das partes mediante aviso prévio de 30 dias.'
      );
    }

    function buildPrintHtml(d) {
      const logoHtml = profile.logoDataUrl
        ? '<img src="' + profile.logoDataUrl + '" alt="Logo" class="print-logo">'
        : '';
      return (
        '<div class="print-doc">' +
          '<div class="print-header">' +
            '<div class="print-header-left">' +
              logoHtml +
              '<div>' +
                '<h1 class="print-title">Proposta Comercial e Termo de Prestação de Serviços</h1>' +
                '<p class="print-subtitle">Consultoria Agronômica Especializada</p>' +
              '</div>' +
            '</div>' +
            '<div style="text-align:right;font-size:9pt;">' +
              '<strong>Data:</strong> ' + Utils.escapeHtml(Utils.formatDateBR(d.date)) +
            '</div>' +
          '</div>' +

          '<div class="print-meta-box">' +
            '<div class="print-meta-grid">' +
              '<div><strong>De:</strong> ' + Utils.escapeHtml(profile.fullName) + ' (' + Utils.escapeHtml(profile.registration) + ')</div>' +
              '<div><strong>Para:</strong> ' + Utils.escapeHtml(d.producerName) + '</div>' +
              '<div><strong>Contato:</strong> ' + Utils.escapeHtml(profile.phone) + ' | ' + Utils.escapeHtml(profile.email) + '</div>' +
              '<div><strong>Propriedade:</strong> ' + Utils.escapeHtml(d.farmName) + ' — ' + Utils.escapeHtml(d.cityState) + ' (' + Utils.escapeHtml(d.areaText) + ')</div>' +
            '</div>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>1. Objetivo da Consultoria</h3>' +
            '<p>Prestação de serviços técnicos especializados no manejo integrado das culturas da propriedade, com foco no controle estratégico de pragas, doenças e plantas daninhas, equilíbrio nutricional, eficiência operacional das pulverizações e maximização da rentabilidade por hectare.</p>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>2. Escopo dos Serviços Inclusos</h3>' +
            '<ul>' +
              '<li><strong>Visitas Técnicas Presenciais Mensais:</strong> Inspeção de campo, avaliação fenológica, diagnóstico fitossanitário e acompanhamento de tecnologia de aplicação.</li>' +
              '<li><strong>Relatório Técnico Mensal:</strong> Entrega de relatório estruturado com diagnóstico, registros fotográficos e plano de ação para os próximos 30 dias.</li>' +
              '<li><strong>Acompanhamento Remoto Semanal via WhatsApp:</strong> Suporte contínuo à equipe da fazenda e emissão das recomendações semanais de pulverização.</li>' +
            '</ul>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>3. Dinâmica de Atendimento Remoto</h3>' +
            '<p>Para agilidade no controle fitossanitário, a propriedade compromete-se a enviar semanalmente fotos de monitoramento de campo/armadilhas e vídeos dos talhões no dia e horário acordados (<strong>' + Utils.escapeHtml(d.schedule) + '</strong>). Todas as recomendações técnicas serão formalizadas por escrito no grupo de WhatsApp da fazenda.</p>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>4. Investimento e Condições de Pagamento</h3>' +
            '<ul>' +
              '<li><strong>Honorários Técnicos Mensais:</strong> ' + Utils.escapeHtml(Utils.formatCurrency(d.visitFee)) + '</li>' +
              '<li><strong>Reembolso de Deslocamento:</strong> Saída de ' + Utils.escapeHtml(profile.originCity) + ' — ' + Utils.escapeHtml(Utils.formatNumber(d.roundTripKm, 0)) + ' km (ida e volta) × ' + Utils.escapeHtml(Utils.formatCurrency(d.kmRate)) + '/km = <strong>' + Utils.escapeHtml(Utils.formatCurrency(d.travelCost)) + '</strong></li>' +
              '<li><strong>Investimento Total Mensal:</strong> <strong>' + Utils.escapeHtml(Utils.formatCurrency(d.totalMonthly)) + '</strong></li>' +
              '<li><strong>Forma de Pagamento:</strong> Em até <strong>' + Utils.escapeHtml(d.paymentDays) + ' dias úteis</strong> após a visita/emissão, via PIX ou transferência bancária.</li>' +
            '</ul>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>5. Disposições Gerais</h3>' +
            '<ul>' +
              '<li><strong>Custos Operacionais e Insumos:</strong> Todos os custos com insumos, defensivos, fertilizantes, mão de obra e maquinário são de responsabilidade exclusiva do Contratante.</li>' +
              '<li><strong>Responsabilidade Técnica / ART:</strong> Caso haja necessidade de emissão de Anotação de Responsabilidade Técnica (ART), os custos de taxa serão tratados à parte.</li>' +
              '<li><strong>Vigência:</strong> O presente termo vigora por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante aviso prévio de 30 (trinta) dias.</li>' +
            '</ul>' +
          '</div>' +

          '<div class="print-signatures">' +
            '<div class="print-sig-line">' +
              '<strong>' + Utils.escapeHtml(profile.fullName) + '</strong><br>' +
              'Consultor(a) Técnico(a) • ' + Utils.escapeHtml(profile.registration) +
            '</div>' +
            '<div class="print-sig-line">' +
              '<strong>' + Utils.escapeHtml(d.producerName) + '</strong><br>' +
              'Contratante • ' + Utils.escapeHtml(d.farmName) +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    document.getElementById('btn-prop-pdf').addEventListener('click', function () {
      const d = getFormData();
      const title = d.date.slice(0, 7) + '_Proposta_' + Utils.sanitizeFilenamePart(d.farmName);
      Utils.printDocument(buildPrintHtml(d), title);
    });

    document.getElementById('btn-prop-copy').addEventListener('click', function () {
      const d = getFormData();
      Utils.copyToClipboard(buildWhatsAppText(d), 'Proposta copiada no formato WhatsApp!');
    });

    document.getElementById('btn-prop-save').addEventListener('click', async function () {
      const d = getFormData();
      await Storage.saveProposal(Object.assign({ id: Utils.generateId('prop') }, d));
      Utils.showToast('Proposta salva no histórico!');
      renderProposalsList(await Storage.getProposals());
    });

    function renderProposalsList(list) {
      const el = document.getElementById('proposals-history-list');
      if (!list.length) {
        el.innerHTML = '<p class="form-hint">Nenhuma proposta salva ainda.</p>';
        return;
      }
      el.innerHTML = list.map(function (p) {
        return (
          '<div class="list-item">' +
            '<div>' +
              '<strong>' + Utils.escapeHtml(p.farmName) + '</strong>' +
              '<div class="form-hint">' + Utils.escapeHtml(p.producerName) + ' • ' + Utils.escapeHtml(Utils.formatDateBR(p.date)) + '</div>' +
              '<div class="form-hint">Total: <strong>' + Utils.escapeHtml(Utils.formatCurrency(p.totalMonthly)) + '</strong></div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-load-prop="' + Utils.escapeHtml(p.id) + '">Carregar</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-prop="' + Utils.escapeHtml(p.id) + '">✕</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      el.querySelectorAll('[data-load-prop]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const all = await Storage.getProposals();
          const item = all.find(function (p) { return p.id === btn.getAttribute('data-load-prop'); });
          if (!item) return;
          document.getElementById('prop-producer').value = item.producerName;
          document.getElementById('prop-farm-name').value = item.farmName;
          document.getElementById('prop-city').value = item.cityState;
          document.getElementById('prop-area').value = item.areaText;
          document.getElementById('prop-date').value = item.date;
          document.getElementById('prop-schedule').value = item.schedule;
          document.getElementById('prop-fee').value = item.visitFee;
          document.getElementById('prop-km').value = item.roundTripKm;
          document.getElementById('prop-km-rate').value = item.kmRate;
          document.getElementById('prop-pay-days').value = item.paymentDays;
          updateSummary();
          Utils.showToast('Proposta carregada no formulário!');
        });
      });

      el.querySelectorAll('[data-del-prop]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = btn.getAttribute('data-del-prop');
          await Storage.deleteProposal(id);
          renderProposalsList(await Storage.getProposals());
          Utils.showToast('Proposta removida.');
        });
      });
    }

    renderProposalsList(proposals);
  }

  return { render: render };
})();
