window.CitrusApp = window.CitrusApp || {};
window.CitrusApp.Modules = window.CitrusApp.Modules || {};

window.CitrusApp.Modules.Profile = (function () {
  'use strict';

  function isBackupOverdue(lastBackupIso) {
    if (!lastBackupIso) return true;
    const diffMs = Date.now() - new Date(lastBackupIso).getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return diffMs > sevenDaysMs;
  }

  async function render(container) {
    const Storage = window.CitrusApp.Storage;
    const Utils = window.CitrusApp.Utils;
    const [profile, hasMock, lastBackupAt] = await Promise.all([
      Storage.getProfile(),
      Storage.hasMockData(),
      Storage.getLastBackupAt()
    ]);

    const backupOverdue = isBackupOverdue(lastBackupAt);

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">⚙️ Meu Perfil e Configurações</h2>' +
          '<p class="page-desc">Seus dados ficam salvos offline no IndexedDB e preenchem propostas, relatórios e recomendações.</p>' +
        '</div>' +
      '</div>' +

      (hasMock
        ? '<div class="alert-banner">' +
            '<span><strong>Dados de exemplo ativos:</strong> Você pode testar tudo agora e remover os dados fictícios quando quiser.</span>' +
            '<button type="button" class="btn btn-accent btn-sm" id="btn-clear-mock">Limpar Dados de Exemplo</button>' +
          '</div>'
        : '') +

      '<form id="profile-form" class="card">' +
        '<h3 class="card-title">Identificação Profissional</h3>' +
        '<div class="grid-2">' +
          '<div class="form-group">' +
            '<label for="prof-name">Nome Completo do Consultor</label>' +
            '<input type="text" id="prof-name" class="form-control" required value="' + Utils.escapeHtml(profile.fullName) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-title">Profissão</label>' +
            '<input type="text" id="prof-title" class="form-control" placeholder="Ex.: Engenheiro(a) Agrônomo(a)" value="' + Utils.escapeHtml(profile.profession) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-reg">Registro (CREA / CFTA nº)</label>' +
            '<input type="text" id="prof-reg" class="form-control" value="' + Utils.escapeHtml(profile.registration) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-phone">Telefone / WhatsApp</label>' +
            '<input type="text" id="prof-phone" class="form-control" value="' + Utils.escapeHtml(profile.phone) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-email">E-mail</label>' +
            '<input type="email" id="prof-email" class="form-control" value="' + Utils.escapeHtml(profile.email) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-city">Cidade de Origem</label>' +
            '<input type="text" id="prof-city" class="form-control" value="' + Utils.escapeHtml(profile.originCity) + '">' +
          '</div>' +
        '</div>' +

        '<h3 class="card-title" style="margin-top: 18px;">Parâmetros Comerciais Padrão</h3>' +
        '<div class="grid-3">' +
          '<div class="form-group">' +
            '<label for="prof-fee">Valor padrão da visita mensal (R$)</label>' +
            '<input type="number" step="0.01" min="0" id="prof-fee" class="form-control" value="' + Utils.escapeHtml(profile.defaultVisitFee) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-km">Valor padrão do km rodado (R$/km)</label>' +
            '<input type="number" step="0.01" min="0" id="prof-km" class="form-control" value="' + Utils.escapeHtml(profile.defaultKmRate) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="prof-days">Prazo de pagamento (dias úteis)</label>' +
            '<input type="number" step="1" min="1" id="prof-days" class="form-control" value="' + Utils.escapeHtml(profile.defaultPaymentDays) + '">' +
          '</div>' +
        '</div>' +

        '<h3 class="card-title" style="margin-top: 18px;">Logotipo para Cabeçalho dos PDFs (Opcional)</h3>' +
        '<div class="form-group">' +
          '<input type="file" id="prof-logo-input" accept="image/*" class="form-control">' +
          '<span class="form-hint">Redimensionado automaticamente para o cabeçalho A4.</span>' +
          '<div id="prof-logo-preview-wrap" class="logo-preview-box">' +
            (profile.logoDataUrl
              ? '<img src="' + profile.logoDataUrl + '" alt="Logotipo" class="logo-preview-img">' +
                '<button type="button" class="btn btn-danger btn-sm" id="btn-remove-logo">Remover Logo</button>'
              : '<span class="form-hint">Nenhum logotipo carregado.</span>') +
          '</div>' +
        '</div>' +

        '<div class="btn-row" style="margin-top: 16px;">' +
          '<button type="submit" class="btn btn-primary">💾 Salvar Configurações</button>' +
        '</div>' +
      '</form>' +

      '<div class="card">' +
        '<h3 class="card-title">Backup & Sincronização (PC ↔ Celular)</h3>' +
        (backupOverdue
          ? '<div class="alert-banner" style="margin-bottom:12px;">' +
              '<span>⚠️ <strong>Lembrete de segurança:</strong> ' +
                (lastBackupAt
                  ? 'Seu último backup foi em <strong>' + Utils.escapeHtml(Utils.formatDateTimeBR(lastBackupAt)) + '</strong> (há mais de 7 dias).'
                  : 'Você ainda não realizou nenhum backup. Exporte um arquivo JSON para proteger seus dados offline.') +
              '</span>' +
            '</div>'
          : '<p class="form-hint" style="margin-bottom:12px;">Último backup realizado em: <strong>' + Utils.escapeHtml(Utils.formatDateTimeBR(lastBackupAt)) + '</strong></p>') +

        '<div class="form-group">' +
          '<label style="display:flex;align-items:center;gap:8px;font-weight:500;cursor:pointer;">' +
            '<input type="checkbox" id="chk-include-photos" checked>' +
            '<span>Incluir fotos comprimidas dos relatórios no backup (.json)</span>' +
          '</label>' +
          '<span class="form-hint">Desmarque para gerar um arquivo JSON ultraleve ao sincronizar apenas dados pelo Google Drive ou WhatsApp.</span>' +
        '</div>' +

        '<div class="btn-row" style="margin-bottom:16px;">' +
          '<button type="button" class="btn btn-primary" id="btn-export-backup">⬇️ Exportar Backup Completo (.json)</button>' +
          '<button type="button" class="btn btn-secondary" id="btn-export-csv-quick">📊 Exportar Histórico de Pulverizações (.csv)</button>' +
        '</div>' +

        '<div style="border-top:1px solid var(--border);padding-top:14px;">' +
          '<div class="form-group">' +
            '<label>Modo de Importação / Restauração (.json)</label>' +
            '<div class="btn-row" style="gap:16px;">' +
              '<label style="display:flex;align-items:center;gap:6px;font-weight:500;cursor:pointer;">' +
                '<input type="radio" name="import-mode" value="merge" checked>' +
                '<span>Mesclar (mantém atuais e adiciona/atualiza os mais recentes)</span>' +
              '</label>' +
              '<label style="display:flex;align-items:center;gap:6px;font-weight:500;cursor:pointer;">' +
                '<input type="radio" name="import-mode" value="replace">' +
                '<span>Substituir tudo (apaga os dados atuais)</span>' +
              '</label>' +
            '</div>' +
          '</div>' +
          '<label class="btn btn-outline" for="input-import-backup" style="cursor:pointer;">⬆️ Selecionar e Importar Backup (.json)</label>' +
          '<input type="file" id="input-import-backup" accept="application/json,.json" style="display:none;">' +
        '</div>' +
      '</div>';

    let currentLogo = profile.logoDataUrl || '';

    const clearBtn = document.getElementById('btn-clear-mock');
    if (clearBtn) {
      clearBtn.addEventListener('click', async function () {
        if (confirm('Deseja remover a fazenda, relatório e histórico de exemplo?')) {
          await Storage.clearMockData();
          Utils.showToast('Dados de exemplo removidos com sucesso!');
          render(container);
        }
      });
    }

    const logoInput = document.getElementById('prof-logo-input');
    logoInput.addEventListener('change', async function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        currentLogo = await Utils.resizeImageToDataUrl(file, 420, 0.8);
        const wrap = document.getElementById('prof-logo-preview-wrap');
        wrap.innerHTML =
          '<img src="' + currentLogo + '" alt="Logotipo" class="logo-preview-img">' +
          '<button type="button" class="btn btn-danger btn-sm" id="btn-remove-logo">Remover Logo</button>';
        document.getElementById('btn-remove-logo').addEventListener('click', function () {
          currentLogo = '';
          logoInput.value = '';
          wrap.innerHTML = '<span class="form-hint">Nenhum logotipo carregado.</span>';
        });
        Utils.showToast('Logotipo carregado! Clique em Salvar Configurações.');
      } catch (err) {
        Utils.showToast(err.message, 'error');
      }
    });

    const removeLogoBtn = document.getElementById('btn-remove-logo');
    if (removeLogoBtn) {
      removeLogoBtn.addEventListener('click', function () {
        currentLogo = '';
        document.getElementById('prof-logo-preview-wrap').innerHTML = '<span class="form-hint">Nenhum logotipo carregado.</span>';
      });
    }

    document.getElementById('profile-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const updated = {
        fullName: document.getElementById('prof-name').value.trim(),
        profession: document.getElementById('prof-title').value.trim(),
        registration: document.getElementById('prof-reg').value.trim(),
        phone: document.getElementById('prof-phone').value.trim(),
        email: document.getElementById('prof-email').value.trim(),
        originCity: document.getElementById('prof-city').value.trim(),
        defaultVisitFee: Number(document.getElementById('prof-fee').value) || 0,
        defaultKmRate: Number(document.getElementById('prof-km').value) || 0,
        defaultPaymentDays: parseInt(document.getElementById('prof-days').value, 10) || 5,
        logoDataUrl: currentLogo
      };
      await Storage.saveProfile(updated);
      await window.CitrusApp.updateConsultantBadge();
      Utils.showToast('Perfil e parâmetros salvos no IndexedDB!');
    });

    document.getElementById('btn-export-backup').addEventListener('click', async function () {
      const includePhotos = document.getElementById('chk-include-photos').checked;
      const data = await Storage.exportAllBackup(includePhotos);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'citrusgestao_backup_' + Utils.todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      Utils.showToast('Backup JSON exportado com sucesso!');
      render(container);
    });

    document.getElementById('btn-export-csv-quick').addEventListener('click', async function () {
      const history = await Storage.getSprayHistory();
      if (!history.length) {
        Utils.showToast('Não há registros de pulverização para exportar.', 'warn');
        return;
      }
      const headers = ['Data', 'Fazenda', 'Talhão', 'Produto', 'Grupo Químico', 'Dose', 'Volume do Tanque', 'Qtd/Tanque'];
      const rows = history.map(function (item) {
        return [
          Utils.formatDateBR(item.date),
          item.farmName,
          item.plots,
          item.product,
          item.chemicalGroup || '-',
          item.dose,
          item.tankVolume,
          item.qtyPerTank
        ];
      });
      Utils.downloadCsv('historico_aplicacoes_' + Utils.todayISO() + '.csv', headers, rows);
      Utils.showToast('CSV exportado para Excel!');
    });

    document.getElementById('input-import-backup').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const modeEl = document.querySelector('input[name="import-mode"]:checked');
      const mode = modeEl ? modeEl.value : 'merge';

      if (mode === 'replace' && !confirm('ATENÇÃO: O modo "Substituir tudo" apagará todos os registros atuais deste dispositivo antes de restaurar o backup. Deseja continuar?')) {
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = async function (ev) {
        try {
          const parsed = JSON.parse(ev.target.result);
          await Storage.importAllBackup(parsed, mode);
          await window.CitrusApp.updateConsultantBadge();
          Utils.showToast(mode === 'merge' ? 'Backup mesclado com sucesso!' : 'Backup restaurado com sucesso!');
          render(container);
        } catch (err) {
          Utils.showToast(err.message || 'Arquivo JSON inválido ou incompatível.', 'error');
        }
      };
      reader.readAsText(file);
    });
  }

  return { render: render };
})();
