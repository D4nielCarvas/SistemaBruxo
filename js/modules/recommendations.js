window.CitrusApp = window.CitrusApp || {};
window.CitrusApp.Modules = window.CitrusApp.Modules || {};

window.CitrusApp.Modules.Recommendations = (function () {
  'use strict';

  const DRAFT_ID = 'recommendation_draft';

  const CATEGORIES = [
    'Redutor de pH / Condicionador',
    'Herbicida',
    'Inseticida',
    'Acaricida',
    'Fungicida',
    'Biológico / Inoculante',
    'Foliar / Nutrição',
    'Espalhante / Adjuvante'
  ];

  const DOSE_UNITS = [
    'mL/100L',
    'g/100L',
    'L/ha',
    'mL/tanque',
    'g/tanque',
    'L/tanque'
  ];

  function getIsoWeekNumber(dateStr) {
    const d = dateStr ? new Date(dateStr + 'T12:00:00') : new Date();
    const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = target.getUTCDay() || 7;
    target.setUTCDate(target.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
    return Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
  }

  async function render(container) {
    const Storage = window.CitrusApp.Storage;
    const Utils = window.CitrusApp.Utils;
    const Calc = window.CitrusApp.Calculators;
    const [farms, profile, draft] = await Promise.all([
      Storage.getFarms(),
      Storage.getProfile(),
      Storage.getDraft(DRAFT_ID)
    ]);

    let mixItems = [
      {
        category: 'Inseticida',
        product: '',
        chemicalGroup: '',
        doseUnit: 'mL/100L',
        doseValue: 100
      },
      {
        category: 'Espalhante / Adjuvante',
        product: '',
        chemicalGroup: 'Adjuvante',
        doseUnit: 'mL/100L',
        doseValue: 250
      }
    ];

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">🧪 Recomendação Rápida de Pulverização</h2>' +
          '<p class="page-desc">Calcule a mistura do tanque offline, gere a mensagem e registre a rotação de ativos.</p>' +
        '</div>' +
        '<span id="rec-draft-status" class="draft-badge" style="display:none;">✓ Rascunho salvo</span>' +
      '</div>' +

      '<div class="split-layout">' +
        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Dados da Operação</h3>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="rec-farm">Fazenda *</label>' +
                '<select id="rec-farm" class="form-control">' +
                  '<option value="">-- Selecionar ou digitar abaixo --</option>' +
                  farms.map(function (f) {
                    return '<option value="' + Utils.escapeHtml(f.id) + '">' + Utils.escapeHtml(f.farmName) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-farm-name">Nome da Fazenda *</label>' +
                '<input type="text" id="rec-farm-name" class="form-control" placeholder="Nome da fazenda">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-week">Nº da Semana</label>' +
                '<input type="number" min="1" max="53" id="rec-week" class="form-control" value="' + getIsoWeekNumber(Utils.todayISO()) + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-date">Data da Recomendação</label>' +
                '<input type="date" id="rec-date" class="form-control" value="' + Utils.todayISO() + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-reading-date">Data Monitoramento / Avaliação</label>' +
                '<input type="date" id="rec-reading-date" class="form-control" value="' + Utils.todayISO() + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-plots">Talhões *</label>' +
                '<input type="text" id="rec-plots" class="form-control" placeholder="Ex.: Talhões 1, 2 e Área Norte">' +
              '</div>' +
            '</div>' +

            '<div class="form-group">' +
              '<label for="rec-target">Alvo Principal *</label>' +
              '<input type="text" id="rec-target" class="form-control" placeholder="Ex.: Percevejo + Ferrugem / Lagartas / Buva / Nutrição Foliar">' +
            '</div>' +

            '<div class="grid-3">' +
              '<div class="form-group">' +
                '<label for="rec-volume">Volume de Calda</label>' +
                '<input type="number" step="1" min="0" id="rec-volume" class="form-control" value="150">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-volume-unit">Unidade do Volume</label>' +
                '<select id="rec-volume-unit" class="form-control">' +
                  '<option value="L/ha">L/ha</option>' +
                  '<option value="L/1.000 pés">L/1.000 pés</option>' +
                '</select>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-tank">Capacidade do Tanque (L)</label>' +
                '<input type="number" step="50" min="50" id="rec-tank" class="form-control" value="2000">' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-title">' +
              '<span>Calculadora de Ordem de Mistura no Tanque</span>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btn-add-mix-item">➕ Adicionar Produto</button>' +
            '</div>' +
            '<div id="mix-items-list"></div>' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">Observações Operacionais</h3>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="rec-speed">Velocidade de trabalho (km/h)</label>' +
                '<input type="text" id="rec-speed" class="form-control" value="5,5 km/h">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rec-pressure">Pressão (psi / bar)</label>' +
                '<input type="text" id="rec-pressure" class="form-control" value="180 psi">' +
              '</div>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rec-restriction">Restrição de Horário / Vento</label>' +
              '<input type="text" id="rec-restriction" class="form-control" value="Evitar pulverizar entre 11h e 15h ou com vento > 10 km/h">' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rec-next-eval">Próxima Avaliação</label>' +
              '<input type="text" id="rec-next-eval" class="form-control" placeholder="Ex.: Quinta-feira até as 16h (fotos e vídeos dos talhões)">' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="card" style="position: sticky; top: 16px;">' +
            '<h3 class="card-title">Pré-visualização WhatsApp</h3>' +
            '<div id="rec-offline-hint" class="alert-banner" style="display:none;margin-bottom:12px;">' +
              '<span>📵 <strong>Sem sinal:</strong> use <strong>Copiar para WhatsApp</strong> para deixar o texto pronto na área de transferência e enviar quando o sinal voltar.</span>' +
            '</div>' +
            '<div class="whatsapp-preview">' +
              '<div class="whatsapp-bubble" id="rec-whatsapp-preview"></div>' +
            '</div>' +
            '<div class="btn-row" style="margin-top: 14px;">' +
              '<button type="button" class="btn btn-primary" id="btn-rec-copy">📋 Copiar para WhatsApp</button>' +
              '<button type="button" class="btn btn-secondary" id="btn-rec-wa">💬 Abrir no WhatsApp</button>' +
              '<button type="button" class="btn btn-accent" id="btn-rec-save-history">💾 Salvar no Histórico</button>' +
            '</div>' +
            '<p class="form-hint" style="margin-top: 8px;">Ao copiar, abrir no WhatsApp ou salvar, os produtos são registrados automaticamente no Histórico de Aplicações da fazenda.</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    function getTankCapacity() {
      return Number(document.getElementById('rec-tank').value) || 0;
    }

    function getSprayVolume() {
      return Number(document.getElementById('rec-volume').value) || 0;
    }

    function getSprayVolumeUnit() {
      return document.getElementById('rec-volume-unit').value;
    }

    function getProductCalc(item) {
      return Calc.calculateTankProductAmount(
        item.doseUnit,
        item.doseValue,
        getTankCapacity(),
        getSprayVolume(),
        getSprayVolumeUnit()
      );
    }

    function collectDraftData() {
      return {
        farmId: document.getElementById('rec-farm').value,
        farmName: document.getElementById('rec-farm-name').value,
        week: document.getElementById('rec-week').value,
        date: document.getElementById('rec-date').value,
        readingDate: document.getElementById('rec-reading-date').value,
        plots: document.getElementById('rec-plots').value,
        target: document.getElementById('rec-target').value,
        volume: document.getElementById('rec-volume').value,
        volumeUnit: document.getElementById('rec-volume-unit').value,
        tank: document.getElementById('rec-tank').value,
        speed: document.getElementById('rec-speed').value,
        pressure: document.getElementById('rec-pressure').value,
        restriction: document.getElementById('rec-restriction').value,
        nextEval: document.getElementById('rec-next-eval').value,
        mixItems: mixItems.map(function (m) { return Object.assign({}, m); })
      };
    }

    const saveDraftDebounced = Utils.debounce(async function () {
      await Storage.saveDraft(DRAFT_ID, collectDraftData());
      const badge = document.getElementById('rec-draft-status');
      if (badge) badge.style.display = 'inline-block';
    }, 350);

    function syncOfflineHint() {
      const hint = document.getElementById('rec-offline-hint');
      if (hint) {
        hint.style.display = navigator.onLine ? 'none' : 'flex';
      }
    }

    function buildWhatsAppMessage() {
      const farmName = document.getElementById('rec-farm-name').value.trim() || '[Fazenda]';
      const week = document.getElementById('rec-week').value || '-';
      const recDate = Utils.formatDateBR(document.getElementById('rec-date').value);
      const readDate = Utils.formatDateBR(document.getElementById('rec-reading-date').value);
      const plots = document.getElementById('rec-plots').value.trim() || 'Área total';
      const target = document.getElementById('rec-target').value.trim() || 'Manejo fitossanitário';
      const sprayVol = getSprayVolume();
      const sprayUnit = getSprayVolumeUnit();
      const tankCap = getTankCapacity();
      const speed = document.getElementById('rec-speed').value.trim();
      const pressure = document.getElementById('rec-pressure').value.trim();
      const restriction = document.getElementById('rec-restriction').value.trim();
      const nextEval = document.getElementById('rec-next-eval').value.trim();

      const mixLines = mixItems.map(function (item, idx) {
        const calc = getProductCalc(item);
        const prodName = item.product.trim() || '[Produto ' + (idx + 1) + ']';
        const groupText = item.chemicalGroup.trim() ? ' [' + item.chemicalGroup.trim() + ']' : '';
        return (
          (idx + 1) + 'º *' + item.category + ':* ' + prodName + groupText + '\n' +
          '   ↳ Dose: ' + (item.doseValue || 0) + ' ' + item.doseUnit + ' → *' + calc.formatted + '*'
        );
      }).join('\n');

      return (
        '*📋 RECOMENDAÇÃO DE PULVERIZAÇÃO – SEMANA ' + week + '*\n' +
        '*Fazenda:* ' + farmName + ' | *Data:* ' + recDate + '\n' +
        '*Leitura / Monitoramento:* ' + readDate + '\n' +
        '*Talhões:* ' + plots + '\n' +
        '*Alvo Principal:* ' + target + '\n' +
        '*Volume de Calda:* ' + sprayVol + ' ' + sprayUnit + ' | *Tanque:* ' + tankCap + ' L\n\n' +
        '*🧪 ORDEM DE MISTURA NO TANQUE:*\n' +
        (mixLines || '_Nenhum produto adicionado_') + '\n\n' +
        '*⚙️ PARÂMETROS OPERACIONAIS:*\n' +
        '• *Velocidade:* ' + (speed || '-') + ' | *Pressão:* ' + (pressure || '-') + '\n' +
        '• *Restrições:* ' + (restriction || '-') + '\n' +
        (nextEval ? '• *Próxima avaliação:* ' + nextEval + '\n' : '') +
        '\n_' + profile.fullName + ' (' + profile.registration + ')_'
      );
    }

    function updatePreview() {
      document.getElementById('rec-whatsapp-preview').textContent = buildWhatsAppMessage();
    }

    function renderMixItems() {
      const listEl = document.getElementById('mix-items-list');
      listEl.innerHTML = mixItems.map(function (item, idx) {
        const calc = getProductCalc(item);
        return (
          '<div class="mix-item">' +
            '<div class="mix-item-header">' +
              '<span class="mix-order-badge">' + (idx + 1) + 'º na Ordem de Mistura</span>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-outline btn-sm" data-move-up="' + idx + '" ' + (idx === 0 ? 'disabled' : '') + ' title="Subir">↑</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-move-down="' + idx + '" ' + (idx === mixItems.length - 1 ? 'disabled' : '') + ' title="Descer">↓</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-del-mix="' + idx + '" title="Remover">✕</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label>Categoria / Tipo</label>' +
                '<select class="form-control" data-mix-field="category" data-idx="' + idx + '">' +
                  CATEGORIES.map(function (cat) {
                    return '<option value="' + Utils.escapeHtml(cat) + '"' + (item.category === cat ? ' selected' : '') + '>' + Utils.escapeHtml(cat) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="form-group">' +
                '<label>Nome Comercial *</label>' +
                '<input type="text" class="form-control" data-mix-field="product" data-idx="' + idx + '" placeholder="Ex.: Produto comercial" value="' + Utils.escapeHtml(item.product) + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label>Grupo Químico / Mecanismo (rotação)</label>' +
                '<input type="text" class="form-control" data-mix-field="chemicalGroup" data-idx="' + idx + '" placeholder="Ex.: Estrobilurina (11) / Neonicotinoide (4A)" value="' + Utils.escapeHtml(item.chemicalGroup) + '">' +
              '</div>' +
              '<div class="grid-2" style="gap:8px;">' +
                '<div class="form-group">' +
                  '<label>Dose</label>' +
                  '<input type="number" step="0.01" min="0" class="form-control" data-mix-field="doseValue" data-idx="' + idx + '" value="' + Utils.escapeHtml(item.doseValue) + '">' +
                '</div>' +
                '<div class="form-group">' +
                  '<label>Unidade</label>' +
                  '<select class="form-control" data-mix-field="doseUnit" data-idx="' + idx + '">' +
                    DOSE_UNITS.map(function (u) {
                      return '<option value="' + Utils.escapeHtml(u) + '"' + (item.doseUnit === u ? ' selected' : '') + '>' + Utils.escapeHtml(u) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="mix-result" id="mix-result-' + idx + '">' +
              '<span>Quantidade Total por Tanque:</span>' +
              '<span>' + Utils.escapeHtml(calc.formatted) + '</span>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      listEl.querySelectorAll('[data-mix-field]').forEach(function (el) {
        const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(eventName, function () {
          const i = parseInt(el.getAttribute('data-idx'), 10);
          const field = el.getAttribute('data-mix-field');
          mixItems[i][field] = field === 'doseValue' ? (Number(el.value) || 0) : el.value;
          const res = getProductCalc(mixItems[i]);
          const resEl = document.getElementById('mix-result-' + i);
          if (resEl) {
            resEl.innerHTML = '<span>Quantidade Total por Tanque:</span><span>' + Utils.escapeHtml(res.formatted) + '</span>';
          }
          updatePreview();
          saveDraftDebounced();
        });
      });

      listEl.querySelectorAll('[data-move-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = parseInt(btn.getAttribute('data-move-up'), 10);
          if (i > 0) {
            const tmp = mixItems[i - 1];
            mixItems[i - 1] = mixItems[i];
            mixItems[i] = tmp;
            renderMixItems();
            updatePreview();
            saveDraftDebounced();
          }
        });
      });

      listEl.querySelectorAll('[data-move-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = parseInt(btn.getAttribute('data-move-down'), 10);
          if (i < mixItems.length - 1) {
            const tmp = mixItems[i + 1];
            mixItems[i + 1] = mixItems[i];
            mixItems[i] = tmp;
            renderMixItems();
            updatePreview();
            saveDraftDebounced();
          }
        });
      });

      listEl.querySelectorAll('[data-del-mix]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = parseInt(btn.getAttribute('data-del-mix'), 10);
          mixItems.splice(i, 1);
          renderMixItems();
          updatePreview();
          saveDraftDebounced();
        });
      });
    }

    function refreshAllCalculations() {
      mixItems.forEach(function (item, idx) {
        const res = getProductCalc(item);
        const resEl = document.getElementById('mix-result-' + idx);
        if (resEl) {
          resEl.innerHTML = '<span>Quantidade Total por Tanque:</span><span>' + Utils.escapeHtml(res.formatted) + '</span>';
        }
      });
      updatePreview();
      saveDraftDebounced();
    }

    async function recordSprayAndRecommendation() {
      const validProducts = mixItems.filter(function (item) {
        return item.product && item.product.trim().length > 0;
      });
      if (!validProducts.length) return 0;

      const farmId = document.getElementById('rec-farm').value;
      const farmName = document.getElementById('rec-farm-name').value.trim() || 'Fazenda';
      const date = document.getElementById('rec-date').value || Utils.todayISO();
      const plots = document.getElementById('rec-plots').value.trim() || 'Área total';
      const tankVolume = getTankCapacity() + ' L';

      await Storage.saveRecommendation(Object.assign({
        id: Utils.generateId('rec'),
        messageText: buildWhatsAppMessage()
      }, collectDraftData()));

      for (let i = 0; i < validProducts.length; i++) {
        const item = validProducts[i];
        const calc = getProductCalc(item);
        await Storage.saveSprayHistoryItem({
          id: Utils.generateId('hist'),
          date: date,
          farmId: farmId,
          farmName: farmName,
          plots: plots,
          product: item.product.trim(),
          chemicalGroup: item.chemicalGroup.trim() || '-',
          dose: (item.doseValue || 0) + ' ' + item.doseUnit,
          tankVolume: tankVolume,
          qtyPerTank: calc.formatted,
          isMock: false
        });
      }
      return validProducts.length;
    }

    document.getElementById('rec-farm').addEventListener('change', function (e) {
      const farm = farms.find(function (f) { return f.id === e.target.value; });
      if (farm) {
        document.getElementById('rec-farm-name').value = farm.farmName || '';
        if (farm.preferredSchedule) {
          document.getElementById('rec-next-eval').value = farm.preferredSchedule + ' (fotos e vídeos dos talhões)';
        }
      }
      updatePreview();
      saveDraftDebounced();
    });

    if (draft) {
      if (draft.farmId) document.getElementById('rec-farm').value = draft.farmId;
      document.getElementById('rec-farm-name').value = draft.farmName || '';
      document.getElementById('rec-week').value = draft.week || getIsoWeekNumber(Utils.todayISO());
      document.getElementById('rec-date').value = draft.date || Utils.todayISO();
      document.getElementById('rec-reading-date').value = draft.readingDate || Utils.todayISO();
      document.getElementById('rec-plots').value = draft.plots || '';
      document.getElementById('rec-target').value = draft.target || '';
      document.getElementById('rec-volume').value = draft.volume || '150';
      document.getElementById('rec-volume-unit').value = draft.volumeUnit || 'L/ha';
      document.getElementById('rec-tank').value = draft.tank || '2000';
      document.getElementById('rec-speed').value = draft.speed || '5,5 km/h';
      document.getElementById('rec-pressure').value = draft.pressure || '180 psi';
      document.getElementById('rec-restriction').value = draft.restriction || 'Evitar pulverizar entre 11h e 15h ou com vento > 10 km/h';
      document.getElementById('rec-next-eval').value = draft.nextEval || '';
      if (Array.isArray(draft.mixItems) && draft.mixItems.length) {
        mixItems = draft.mixItems;
      }
      const badge = document.getElementById('rec-draft-status');
      if (badge) badge.style.display = 'inline-block';
    } else if (farms.length > 0) {
      document.getElementById('rec-farm').value = farms[0].id;
      document.getElementById('rec-farm').dispatchEvent(new Event('change'));
    }

    [
      'rec-farm-name', 'rec-week', 'rec-date', 'rec-reading-date',
      'rec-plots', 'rec-target', 'rec-speed', 'rec-pressure',
      'rec-restriction', 'rec-next-eval'
    ].forEach(function (id) {
      document.getElementById(id).addEventListener('input', function () {
        updatePreview();
        saveDraftDebounced();
      });
    });

    ['rec-volume', 'rec-volume-unit', 'rec-tank'].forEach(function (id) {
      const el = document.getElementById(id);
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', refreshAllCalculations);
    });

    document.getElementById('btn-add-mix-item').addEventListener('click', function () {
      mixItems.push({
        category: 'Foliar / Nutrição',
        product: '',
        chemicalGroup: '',
        doseUnit: 'mL/100L',
        doseValue: 100
      });
      renderMixItems();
      updatePreview();
      saveDraftDebounced();
    });

    document.getElementById('btn-rec-copy').addEventListener('click', async function () {
      const msg = buildWhatsAppMessage();
      await Utils.copyToClipboard(msg, 'Recomendação copiada para WhatsApp!');
      const count = await recordSprayAndRecommendation();
      if (count > 0) {
        Utils.showToast(count + ' produto(s) registrado(s) no Histórico de Aplicações!');
      }
    });

    document.getElementById('btn-rec-wa').addEventListener('click', async function () {
      const msg = buildWhatsAppMessage();
      await recordSprayAndRecommendation();
      if (!navigator.onLine) {
        await Utils.copyToClipboard(msg, 'Modo Offline: texto copiado! Cole no WhatsApp assim que o sinal voltar.');
        return;
      }
      const url = 'https://wa.me/?text=' + encodeURIComponent(msg);
      window.open(url, '_blank', 'noopener');
    });

    document.getElementById('btn-rec-save-history').addEventListener('click', async function () {
      const count = await recordSprayAndRecommendation();
      if (count > 0) {
        Utils.showToast(count + ' produto(s) salvo(s) no Histórico de Aplicações (IndexedDB)!');
      } else {
        Utils.showToast('Preencha o Nome Comercial de pelo menos 1 produto para registrar.', 'warn');
      }
    });

    window.addEventListener('online', syncOfflineHint);
    window.addEventListener('offline', syncOfflineHint);
    syncOfflineHint();
    renderMixItems();
    updatePreview();
  }

  return { render: render };
})();
