window.CitrusApp = window.CitrusApp || {};
window.CitrusApp.Modules = window.CitrusApp.Modules || {};

window.CitrusApp.Modules.Reports = (function () {
  'use strict';

  const DRAFT_ID = 'report_draft';
  let activeObjectUrls = [];

  function revokeActiveUrls() {
    activeObjectUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });
    activeObjectUrls = [];
  }

  function buildAreaText(farm) {
    if (!farm) return '';
    const parts = [];
    if (farm.cropType) parts.push(farm.cropType);
    if (farm.areaHa) parts.push(farm.areaHa + ' ha');
    if (farm.plantCount) parts.push(farm.plantCount);
    return parts.join(' • ');
  }

  async function render(container) {
    revokeActiveUrls();
    const Storage = window.CitrusApp.Storage;
    const Utils = window.CitrusApp.Utils;
    const [profile, farms, reports, draft] = await Promise.all([
      Storage.getProfile(),
      Storage.getFarms(),
      Storage.getReports(),
      Storage.getDraft(DRAFT_ID)
    ]);

    let photosState = [];

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">📋 Relatório de Visita Técnica Mensal</h2>' +
          '<p class="page-desc">Rascunho salvo automaticamente no IndexedDB — seguro contra falta de sinal no campo.</p>' +
        '</div>' +
        '<span id="rep-draft-status" class="draft-badge" style="display:none;">✓ Rascunho salvo</span>' +
      '</div>' +

      '<div class="split-layout">' +
        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Identificação da Visita</h3>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="rep-farm">Fazenda *</label>' +
                '<select id="rep-farm" class="form-control">' +
                  '<option value="">-- Selecione a fazenda --</option>' +
                  farms.map(function (f) {
                    return '<option value="' + Utils.escapeHtml(f.id) + '">' + Utils.escapeHtml(f.farmName) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rep-date">Data da Visita *</label>' +
                '<input type="date" id="rep-date" class="form-control" value="' + Utils.todayISO() + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rep-farm-name">Nome da Fazenda</label>' +
                '<input type="text" id="rep-farm-name" class="form-control" placeholder="Ou digite o nome">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="rep-area">Cultura / Área</label>' +
                '<input type="text" id="rep-area" class="form-control" placeholder="Ex.: Soja • 250 ha">' +
              '</div>' +
            '</div>' +
            '<input type="hidden" id="rep-producer">' +
            '<input type="hidden" id="rep-city">' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">1. Panorama Geral e Fenologia</h3>' +
            '<div class="form-group">' +
              '<label for="rep-phenology">Estágio Fenológico</label>' +
              '<textarea id="rep-phenology" class="form-control" placeholder="Vegetativo, florescimento, enchimento de grãos, brotação, maturação..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-climate">Condições Climáticas / Umidade</label>' +
              '<textarea id="rep-climate" class="form-control" placeholder="Chuvas acumuladas, déficit hídrico, umidade..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-vigor">Vigor, Estande e Nutrição</label>' +
              '<textarea id="rep-vigor" class="form-control" placeholder="Desenvolvimento vegetativo, estande, sintomas visuais de deficiência..."></textarea>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">2. Diagnóstico Fitossanitário</h3>' +
            '<div class="form-group">' +
              '<label for="rep-psyllid">Pragas-Chave / Insetos</label>' +
              '<textarea id="rep-psyllid" class="form-control" placeholder="Percevejos, lagartas, cigarrinha, psilídeo, broca, bicho-mineiro, ácaros..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-mites">Doenças / Fitopatologia</label>' +
              '<textarea id="rep-mites" class="form-control" placeholder="Ferrugem, mancha-alvo, cercosporiose, antracnose, HLB, podridões..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-other-pests">Plantas Daninhas / Outras Ocorrências</label>' +
              '<textarea id="rep-other-pests" class="form-control" placeholder="Buva, capim-amargoso, nematóides, fitotoxicidade..."></textarea>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">3. Avaliação Operacional</h3>' +
            '<div class="form-group">' +
              '<label for="rep-app-tech">Tecnologia de Aplicação (bicos, pressão, vazão, calibragem)</label>' +
              '<textarea id="rep-app-tech" class="form-control" placeholder="Velocidade, pressão, estado dos bicos, cobertura..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-weed-fert">Manejo de Solo, Plantas Daninhas e Adubação</label>' +
              '<textarea id="rep-weed-fert" class="form-control" placeholder="Dessecação, roçada, cobertura, parcelamento de adubos..."></textarea>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">4. Plano de Ação (Próximos 30 Dias)</h3>' +
            '<div class="form-group">' +
              '<label for="rep-prio1">Prioridade 1 (Fitossanidade)</label>' +
              '<textarea id="rep-prio1" class="form-control" placeholder="Ações urgentes de controle de pragas, doenças ou daninhas..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-prio2">Prioridade 2 (Nutrição e Manejo)</label>' +
              '<textarea id="rep-prio2" class="form-control" placeholder="Adubação de solo, foliar ou tratos culturais programados..."></textarea>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="rep-remote">Monitoramento Remoto (WhatsApp)</label>' +
              '<textarea id="rep-remote" class="form-control" placeholder="Envio de fotos e vídeos dos talhões ou armadilhas..."></textarea>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<h3 class="card-title">Fotos de Campo (até 4 fotos)</h3>' +
            '<div class="form-group">' +
              '<input type="file" id="rep-photo-input" accept="image/*" multiple class="form-control">' +
              '<span class="form-hint">Comprimidas automaticamente (máx. 1280px, JPEG) e salvas como Blob no IndexedDB.</span>' +
            '</div>' +
            '<div id="rep-photos-grid" class="photo-grid"></div>' +

            '<div class="btn-row" style="margin-top: 16px;">' +
              '<button type="button" class="btn btn-primary" id="btn-rep-pdf">🖨️ Gerar / Baixar PDF</button>' +
              '<button type="button" class="btn btn-secondary" id="btn-rep-save">💾 Salvar no Histórico</button>' +
              '<button type="button" class="btn btn-outline" id="btn-rep-clear-draft">Limpar Formulário</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Relatórios Salvos <span class="badge">' + reports.length + '</span></h3>' +
            '<p class="form-hint" style="margin-bottom:12px;">Use "Duplicar" para aproveitar o relatório do mês anterior e agilizar o preenchimento.</p>' +
            '<div id="reports-history-list"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    function getPhotoSrc(ph) {
      if (ph.blob instanceof Blob) {
        const url = URL.createObjectURL(ph.blob);
        activeObjectUrls.push(url);
        return url;
      }
      return ph.dataUrl || '';
    }

    function collectReportData() {
      return {
        farmId: document.getElementById('rep-farm').value,
        farmName: document.getElementById('rep-farm-name').value.trim() || 'Fazenda',
        producerName: document.getElementById('rep-producer').value.trim(),
        cityState: document.getElementById('rep-city').value.trim(),
        areaText: document.getElementById('rep-area').value.trim(),
        visitDate: document.getElementById('rep-date').value || Utils.todayISO(),
        phenology: document.getElementById('rep-phenology').value.trim(),
        climate: document.getElementById('rep-climate').value.trim(),
        vigor: document.getElementById('rep-vigor').value.trim(),
        psyllidHlb: document.getElementById('rep-psyllid').value.trim(),
        mites: document.getElementById('rep-mites').value.trim(),
        otherPests: document.getElementById('rep-other-pests').value.trim(),
        applicationTech: document.getElementById('rep-app-tech').value.trim(),
        weedAndFert: document.getElementById('rep-weed-fert').value.trim(),
        priority1: document.getElementById('rep-prio1').value.trim(),
        priority2: document.getElementById('rep-prio2').value.trim(),
        remoteMonitoring: document.getElementById('rep-remote').value.trim(),
        photos: photosState.slice(),
        isMock: false
      };
    }

    const saveDraftDebounced = Utils.debounce(async function () {
      const data = collectReportData();
      await Storage.saveDraft(DRAFT_ID, data);
      const badge = document.getElementById('rep-draft-status');
      if (badge) badge.style.display = 'inline-block';
    }, 350);

    function syncFarmSelection(farmId) {
      const farm = farms.find(function (f) { return f.id === farmId; });
      if (!farm) return;
      document.getElementById('rep-farm-name').value = farm.farmName || '';
      document.getElementById('rep-area').value = buildAreaText(farm);
      document.getElementById('rep-producer').value = farm.producerName || '';
      document.getElementById('rep-city').value = farm.cityState || '';
      if (!document.getElementById('rep-remote').value.trim()) {
        document.getElementById('rep-remote').value =
          'Envio semanal de fotos e vídeos de monitoramento dos talhões (' + (farm.preferredSchedule || 'conforme combinado') + ').';
      }
    }

    function fillFormFromReport(rep, asDuplicate) {
      if (rep.farmId) document.getElementById('rep-farm').value = rep.farmId;
      document.getElementById('rep-farm-name').value = rep.farmName || '';
      document.getElementById('rep-producer').value = rep.producerName || '';
      document.getElementById('rep-city').value = rep.cityState || '';
      document.getElementById('rep-area').value = rep.areaText || '';
      document.getElementById('rep-date').value = asDuplicate ? Utils.todayISO() : (rep.visitDate || Utils.todayISO());
      document.getElementById('rep-phenology').value = rep.phenology || '';
      document.getElementById('rep-climate').value = rep.climate || '';
      document.getElementById('rep-vigor').value = rep.vigor || '';
      document.getElementById('rep-psyllid').value = rep.psyllidHlb || '';
      document.getElementById('rep-mites').value = rep.mites || '';
      document.getElementById('rep-other-pests').value = rep.otherPests || '';
      document.getElementById('rep-app-tech').value = rep.applicationTech || '';
      document.getElementById('rep-weed-fert').value = rep.weedAndFert || '';
      document.getElementById('rep-prio1').value = rep.priority1 || '';
      document.getElementById('rep-prio2').value = rep.priority2 || '';
      document.getElementById('rep-remote').value = rep.remoteMonitoring || '';
      photosState = asDuplicate ? [] : (Array.isArray(rep.photos) ? rep.photos.map(function (p) { return Object.assign({}, p); }) : []);
      renderPhotosGrid();
    }

    function renderPhotosGrid() {
      revokeActiveUrls();
      const grid = document.getElementById('rep-photos-grid');
      if (!photosState.length) {
        grid.innerHTML = '<p class="form-hint">Nenhuma foto anexada.</p>';
        return;
      }
      grid.innerHTML = photosState.map(function (ph, idx) {
        const src = getPhotoSrc(ph);
        return (
          '<div class="photo-card">' +
            '<img src="' + src + '" alt="Foto ' + (idx + 1) + '">' +
            '<input type="text" class="form-control" data-photo-caption="' + idx + '" placeholder="Legenda curta (opcional)" value="' + Utils.escapeHtml(ph.caption || '') + '" style="margin-bottom:6px;padding:6px 8px;font-size:0.82rem;">' +
            '<button type="button" class="btn btn-danger btn-sm" style="width:100%;" data-remove-photo="' + idx + '">Remover</button>' +
          '</div>'
        );
      }).join('');

      grid.querySelectorAll('[data-photo-caption]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          const i = parseInt(inp.getAttribute('data-photo-caption'), 10);
          if (photosState[i]) photosState[i].caption = inp.value;
          saveDraftDebounced();
        });
      });

      grid.querySelectorAll('[data-remove-photo]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = parseInt(btn.getAttribute('data-remove-photo'), 10);
          photosState.splice(i, 1);
          renderPhotosGrid();
          saveDraftDebounced();
        });
      });
    }

    document.getElementById('rep-farm').addEventListener('change', function (e) {
      syncFarmSelection(e.target.value);
      saveDraftDebounced();
    });

    [
      'rep-date', 'rep-farm-name', 'rep-area', 'rep-phenology', 'rep-climate',
      'rep-vigor', 'rep-psyllid', 'rep-mites', 'rep-other-pests',
      'rep-app-tech', 'rep-weed-fert', 'rep-prio1', 'rep-prio2', 'rep-remote'
    ].forEach(function (id) {
      document.getElementById(id).addEventListener('input', saveDraftDebounced);
    });

    if (draft) {
      fillFormFromReport(draft, false);
      const badge = document.getElementById('rep-draft-status');
      if (badge) badge.style.display = 'inline-block';
    } else if (farms.length > 0) {
      document.getElementById('rep-farm').value = farms[0].id;
      syncFarmSelection(farms[0].id);
    }

    document.getElementById('rep-photo-input').addEventListener('change', async function (e) {
      const files = Array.prototype.slice.call(e.target.files || []);
      if (!files.length) return;
      const available = 4 - photosState.length;
      if (available <= 0) {
        Utils.showToast('Limite máximo de 4 fotos atingido.', 'warn');
        e.target.value = '';
        return;
      }
      const toProcess = files.slice(0, available);
      for (let i = 0; i < toProcess.length; i++) {
        try {
          const blob = await Utils.resizeImageToBlob(toProcess[i], 1280, 0.75);
          photosState.push({ blob: blob, caption: '' });
        } catch (err) {
          Utils.showToast(err.message, 'error');
        }
      }
      if (files.length > available) {
        Utils.showToast('Apenas 4 fotos podem ser anexadas por relatório.', 'warn');
      }
      e.target.value = '';
      renderPhotosGrid();
      saveDraftDebounced();
    });

    function buildPrintHtml(r) {
      const logoHtml = profile.logoDataUrl
        ? '<img src="' + profile.logoDataUrl + '" alt="Logo" class="print-logo">'
        : '';

      const photosHtml = r.photos && r.photos.length
        ? '<div class="print-section">' +
            '<h3>5. Registros Fotográficos de Campo</h3>' +
            '<div class="print-photos-grid">' +
              r.photos.map(function (ph, i) {
                const src = getPhotoSrc(ph);
                return (
                  '<div class="print-photo-item">' +
                    '<img src="' + src + '" alt="Foto ' + (i + 1) + '">' +
                    '<div class="print-photo-caption">' + Utils.escapeHtml(ph.caption || ('Foto ' + (i + 1))) + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      return (
        '<div class="print-doc">' +
          '<div class="print-header">' +
            '<div class="print-header-left">' +
              logoHtml +
              '<div>' +
                '<h1 class="print-title">Relatório de Visita Técnica Mensal</h1>' +
                '<p class="print-subtitle">' + Utils.escapeHtml(profile.fullName) + ' • ' + Utils.escapeHtml(profile.registration) + '</p>' +
              '</div>' +
            '</div>' +
            '<div style="text-align:right;font-size:9pt;">' +
              '<strong>Visita:</strong> ' + Utils.escapeHtml(Utils.formatDateBR(r.visitDate)) +
            '</div>' +
          '</div>' +

          '<div class="print-meta-box">' +
            '<div class="print-meta-grid">' +
              '<div><strong>Fazenda:</strong> ' + Utils.escapeHtml(r.farmName) + '</div>' +
              '<div><strong>Cultura / Área:</strong> ' + Utils.escapeHtml(r.areaText || '—') + '</div>' +
              (r.producerName ? '<div><strong>Produtor:</strong> ' + Utils.escapeHtml(r.producerName) + '</div>' : '') +
              (r.cityState ? '<div><strong>Município/UF:</strong> ' + Utils.escapeHtml(r.cityState) + '</div>' : '') +
              '<div><strong>Consultor:</strong> ' + Utils.escapeHtml(profile.fullName) + '</div>' +
              '<div><strong>Contato:</strong> ' + Utils.escapeHtml(profile.phone) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>1. Panorama Geral e Fenologia</h3>' +
            '<p><strong>Estágio Fenológico:</strong> ' + (Utils.nl2brSafe(r.phenology) || '—') + '</p>' +
            '<p><strong>Condições Climáticas / Umidade:</strong> ' + (Utils.nl2brSafe(r.climate) || '—') + '</p>' +
            '<p><strong>Vigor, Estande e Nutrição:</strong> ' + (Utils.nl2brSafe(r.vigor) || '—') + '</p>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>2. Diagnóstico Fitossanitário</h3>' +
            '<p><strong>Pragas-Chave / Insetos:</strong> ' + (Utils.nl2brSafe(r.psyllidHlb) || '—') + '</p>' +
            '<p><strong>Doenças / Fitopatologia:</strong> ' + (Utils.nl2brSafe(r.mites) || '—') + '</p>' +
            '<p><strong>Plantas Daninhas / Outras Ocorrências:</strong> ' + (Utils.nl2brSafe(r.otherPests) || '—') + '</p>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>3. Avaliação Operacional</h3>' +
            '<p><strong>Tecnologia de Aplicação:</strong> ' + (Utils.nl2brSafe(r.applicationTech) || '—') + '</p>' +
            '<p><strong>Manejo de Solo, Plantas Daninhas e Adubação:</strong> ' + (Utils.nl2brSafe(r.weedAndFert) || '—') + '</p>' +
          '</div>' +

          '<div class="print-section">' +
            '<h3>4. Plano de Ação (Próximos 30 Dias)</h3>' +
            '<p><strong>Prioridade 1 (Fitossanidade):</strong> ' + (Utils.nl2brSafe(r.priority1) || '—') + '</p>' +
            '<p><strong>Prioridade 2 (Nutrição e Manejo):</strong> ' + (Utils.nl2brSafe(r.priority2) || '—') + '</p>' +
            '<p><strong>Monitoramento Remoto (WhatsApp):</strong> ' + (Utils.nl2brSafe(r.remoteMonitoring) || '—') + '</p>' +
          '</div>' +

          photosHtml +
        '</div>'
      );
    }

    document.getElementById('btn-rep-pdf').addEventListener('click', function () {
      const r = collectReportData();
      const yyyyMm = (r.visitDate || Utils.todayISO()).slice(0, 7);
      const suggestedFilename = yyyyMm + '_Relatorio_' + Utils.sanitizeFilenamePart(r.farmName);
      Utils.printDocument(buildPrintHtml(r), suggestedFilename);
    });

    document.getElementById('btn-rep-save').addEventListener('click', async function () {
      const r = collectReportData();
      await Storage.saveReport(Object.assign({ id: Utils.generateId('rep') }, r));
      await Storage.clearDraft(DRAFT_ID);
      const badge = document.getElementById('rep-draft-status');
      if (badge) badge.style.display = 'none';
      Utils.showToast('Relatório salvo no histórico (IndexedDB)!');
      renderHistoryList(await Storage.getReports());
    });

    document.getElementById('btn-rep-clear-draft').addEventListener('click', async function () {
      await Storage.clearDraft(DRAFT_ID);
      render(container);
      Utils.showToast('Formulário limpo.');
    });

    function renderHistoryList(list) {
      const el = document.getElementById('reports-history-list');
      if (!list.length) {
        el.innerHTML = '<p class="form-hint">Nenhum relatório salvo ainda.</p>';
        return;
      }
      el.innerHTML = list.map(function (rep) {
        return (
          '<div class="list-item">' +
            '<div>' +
              '<strong>' + Utils.escapeHtml(rep.farmName) + '</strong> ' +
              (rep.isMock ? '<span class="badge badge-amber">Exemplo</span>' : '') +
              '<div class="form-hint">' + Utils.escapeHtml(Utils.formatDateBR(rep.visitDate)) + ' • ' + (rep.photos ? rep.photos.length : 0) + ' foto(s)</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary btn-sm" data-dup-rep="' + Utils.escapeHtml(rep.id) + '">Duplicar</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-load-rep="' + Utils.escapeHtml(rep.id) + '">Abrir</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-rep="' + Utils.escapeHtml(rep.id) + '">✕</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      el.querySelectorAll('[data-dup-rep]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const all = await Storage.getReports();
          const found = all.find(function (x) { return x.id === btn.getAttribute('data-dup-rep'); });
          if (found) {
            fillFormFromReport(found, true);
            saveDraftDebounced();
            Utils.showToast('Relatório duplicado com a data de hoje!');
          }
        });
      });

      el.querySelectorAll('[data-load-rep]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const all = await Storage.getReports();
          const found = all.find(function (x) { return x.id === btn.getAttribute('data-load-rep'); });
          if (found) {
            fillFormFromReport(found, false);
            saveDraftDebounced();
            Utils.showToast('Relatório carregado!');
          }
        });
      });

      el.querySelectorAll('[data-del-rep]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = btn.getAttribute('data-del-rep');
          await Storage.deleteReport(id);
          renderHistoryList(await Storage.getReports());
          Utils.showToast('Relatório removido.');
        });
      });
    }

    renderPhotosGrid();
    renderHistoryList(reports);
  }

  return { render: render };
})();
