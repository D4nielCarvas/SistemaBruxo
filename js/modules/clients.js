window.CitrusApp = window.CitrusApp || {};
window.CitrusApp.Modules = window.CitrusApp.Modules || {};

window.CitrusApp.Modules.Clients = (function () {
  'use strict';

  let editingFarmId = null;

  async function render(container) {
    const Storage = window.CitrusApp.Storage;
    const Utils = window.CitrusApp.Utils;
    const [farms, history] = await Promise.all([
      Storage.getFarms(),
      Storage.getSprayHistory()
    ]);
    const editingFarm = editingFarmId ? farms.find(function (f) { return f.id === editingFarmId; }) : null;

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">🚜 Clientes, Fazendas & Histórico</h2>' +
          '<p class="page-desc">Cadastre propriedades para preenchimento rápido e acompanhe a rotação de princípios ativos offline.</p>' +
        '</div>' +
      '</div>' +

      '<div class="split-layout">' +
        '<div>' +
          '<form id="farm-form" class="card">' +
            '<h3 class="card-title">' + (editingFarm ? '✏️ Editar Fazenda' : '➕ Nova Fazenda') + '</h3>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label for="farm-producer">Produtor / Empresa *</label>' +
                '<input type="text" id="farm-producer" class="form-control" required value="' + Utils.escapeHtml(editingFarm ? editingFarm.producerName : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-name">Nome da Fazenda *</label>' +
                '<input type="text" id="farm-name" class="form-control" required value="' + Utils.escapeHtml(editingFarm ? editingFarm.farmName : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-city">Município / UF *</label>' +
                '<input type="text" id="farm-city" class="form-control" required placeholder="Ex.: Matão/SP" value="' + Utils.escapeHtml(editingFarm ? editingFarm.cityState : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-km">Distância ida e volta (km)</label>' +
                '<input type="number" step="1" min="0" id="farm-km" class="form-control" value="' + Utils.escapeHtml(editingFarm ? editingFarm.roundTripKm : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-area">Área estimada (ha)</label>' +
                '<input type="number" step="0.1" min="0" id="farm-area" class="form-control" value="' + Utils.escapeHtml(editingFarm ? editingFarm.areaHa : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-crop">Cultura(s) Principal(is)</label>' +
                '<input type="text" id="farm-crop" class="form-control" placeholder="Ex.: Soja, Milho, Café, Citros, Cana..." value="' + Utils.escapeHtml(editingFarm ? (editingFarm.cropType || '') : '') + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label for="farm-plants">Estande / Nº de plantas (opcional)</label>' +
                '<input type="text" id="farm-plants" class="form-control" placeholder="Ex.: 60.000 plantas/ha ou 40.000 pés" value="' + Utils.escapeHtml(editingFarm ? (editingFarm.plantCount || '') : '') + '">' +
              '</div>' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="farm-schedule">Dia/horário preferencial (fotos/vídeos semanais)</label>' +
              '<input type="text" id="farm-schedule" class="form-control" placeholder="Ex.: Quintas-feiras até as 16h" value="' + Utils.escapeHtml(editingFarm ? editingFarm.preferredSchedule : 'Quintas-feiras até as 16h') + '">' +
            '</div>' +
            '<div class="form-group">' +
              '<label for="farm-notes">Observações gerais (opcional)</label>' +
              '<textarea id="farm-notes" class="form-control" placeholder="Cultivares/variedades, talhões críticos, histórico de solo...">' + Utils.escapeHtml(editingFarm ? editingFarm.notes : '') + '</textarea>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="submit" class="btn btn-primary">💾 ' + (editingFarm ? 'Atualizar Fazenda' : 'Cadastrar Fazenda') + '</button>' +
              (editingFarm ? '<button type="button" class="btn btn-outline" id="btn-cancel-farm-edit">Cancelar</button>' : '') +
            '</div>' +
          '</form>' +
        '</div>' +

        '<div>' +
          '<div class="card">' +
            '<h3 class="card-title">Propriedades Cadastradas <span class="badge">' + farms.length + '</span></h3>' +
            '<div id="farms-list"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title" style="flex-wrap:wrap;">' +
          '<span>🧪 Histórico de Aplicações (Rotação de Ativos)</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">⬇️ Exportar CSV (Excel)</button>' +
        '</div>' +
        '<div class="grid-2" style="margin-bottom: 12px;">' +
          '<div class="form-group" style="margin-bottom:0;">' +
            '<label for="filter-history-farm">Filtrar por Fazenda</label>' +
            '<select id="filter-history-farm" class="form-control">' +
              '<option value="">Todas as fazendas</option>' +
              farms.map(function (f) {
                return '<option value="' + Utils.escapeHtml(f.id) + '">' + Utils.escapeHtml(f.farmName) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="form-group" style="margin-bottom:0;">' +
            '<label for="filter-history-product">Buscar Produto / Grupo Químico / Talhão</label>' +
            '<input type="text" id="filter-history-product" class="form-control" placeholder="Ex.: Neonicotinoide, Imidacloprido...">' +
          '</div>' +
        '</div>' +
        '<div class="table-responsive" id="spray-history-table-wrap"></div>' +
      '</div>';

    let currentHistory = history;

    renderFarmsList(farms);
    renderHistoryTable(currentHistory);

    document.getElementById('farm-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const payload = {
        id: editingFarmId || Utils.generateId('farm'),
        producerName: document.getElementById('farm-producer').value.trim(),
        farmName: document.getElementById('farm-name').value.trim(),
        cityState: document.getElementById('farm-city').value.trim(),
        roundTripKm: Number(document.getElementById('farm-km').value) || 0,
        areaHa: Number(document.getElementById('farm-area').value) || 0,
        cropType: document.getElementById('farm-crop').value.trim(),
        plantCount: document.getElementById('farm-plants').value.trim(),
        preferredSchedule: document.getElementById('farm-schedule').value.trim(),
        notes: document.getElementById('farm-notes').value.trim(),
        isMock: false
      };

      await Storage.saveFarm(payload);
      Utils.showToast(editingFarmId ? 'Fazenda atualizada!' : 'Fazenda cadastrada!');
      editingFarmId = null;
      render(container);
    });

    const cancelBtn = document.getElementById('btn-cancel-farm-edit');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        editingFarmId = null;
        render(container);
      });
    }

    document.getElementById('filter-history-farm').addEventListener('change', function () {
      renderHistoryTable(currentHistory);
    });
    document.getElementById('filter-history-product').addEventListener('input', function () {
      renderHistoryTable(currentHistory);
    });

    document.getElementById('btn-export-csv').addEventListener('click', function () {
      const filtered = getFilteredHistory(currentHistory);
      if (!filtered.length) {
        Utils.showToast('Não há registros para exportar.', 'warn');
        return;
      }
      const headers = ['Data', 'Fazenda', 'Talhão', 'Produto', 'Grupo Químico', 'Dose', 'Volume do Tanque', 'Qtd/Tanque'];
      const rows = filtered.map(function (item) {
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
      Utils.showToast('CSV exportado com sucesso!');
    });

    function renderFarmsList(list) {
      const listEl = document.getElementById('farms-list');
      if (!list.length) {
        listEl.innerHTML = '<p class="form-hint">Nenhuma fazenda cadastrada ainda.</p>';
        return;
      }
      listEl.innerHTML = list.map(function (f) {
        return (
          '<div class="list-item">' +
            '<div>' +
              '<strong>' + Utils.escapeHtml(f.farmName) + '</strong> ' +
              (f.isMock ? '<span class="badge badge-amber">Exemplo</span>' : '') +
              '<div class="form-hint">' +
                Utils.escapeHtml(f.producerName) + ' • ' + Utils.escapeHtml(f.cityState) +
              '</div>' +
              '<div class="form-hint">' +
                (f.cropType ? Utils.escapeHtml(f.cropType) + ' • ' : '') +
                (f.areaHa ? Utils.escapeHtml(f.areaHa) + ' ha' : '') +
                (f.plantCount ? ' (' + Utils.escapeHtml(f.plantCount) + ')' : '') +
                ' • ' + Utils.escapeHtml(f.roundTripKm) + ' km ida/volta' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-edit-farm="' + Utils.escapeHtml(f.id) + '">Editar</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-farm="' + Utils.escapeHtml(f.id) + '">Excluir</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      listEl.querySelectorAll('[data-edit-farm]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          editingFarmId = btn.getAttribute('data-edit-farm');
          render(container);
        });
      });

      listEl.querySelectorAll('[data-del-farm]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = btn.getAttribute('data-del-farm');
          if (confirm('Excluir esta fazenda do cadastro?')) {
            await Storage.deleteFarm(id);
            if (editingFarmId === id) editingFarmId = null;
            Utils.showToast('Fazenda removida.');
            render(container);
          }
        });
      });
    }

    function getFilteredHistory(allHistory) {
      const farmFilter = document.getElementById('filter-history-farm').value;
      const textFilter = document.getElementById('filter-history-product').value.trim().toLowerCase();
      return allHistory.filter(function (item) {
        if (farmFilter && item.farmId !== farmFilter && item.farmName !== farmFilter) return false;
        if (textFilter) {
          const haystack = (
            (item.product || '') + ' ' +
            (item.chemicalGroup || '') + ' ' +
            (item.plots || '') + ' ' +
            (item.farmName || '')
          ).toLowerCase();
          if (haystack.indexOf(textFilter) === -1) return false;
        }
        return true;
      });
    }

    function renderHistoryTable(allHistory) {
      const wrap = document.getElementById('spray-history-table-wrap');
      const filtered = getFilteredHistory(allHistory);
      if (!filtered.length) {
        wrap.innerHTML = '<p class="form-hint">Nenhum registro encontrado para os filtros atuais.</p>';
        return;
      }
      wrap.innerHTML =
        '<table class="data-table">' +
          '<thead>' +
            '<tr>' +
              '<th>Data</th>' +
              '<th>Fazenda</th>' +
              '<th>Talhão</th>' +
              '<th>Produto</th>' +
              '<th>Grupo Químico</th>' +
              '<th>Dose</th>' +
              '<th>Tanque</th>' +
              '<th>Qtd/Tanque</th>' +
              '<th></th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' +
            filtered.map(function (item) {
              return (
                '<tr>' +
                  '<td>' + Utils.escapeHtml(Utils.formatDateBR(item.date)) + '</td>' +
                  '<td>' + Utils.escapeHtml(item.farmName) + '</td>' +
                  '<td>' + Utils.escapeHtml(item.plots) + '</td>' +
                  '<td><strong>' + Utils.escapeHtml(item.product) + '</strong></td>' +
                  '<td>' + (item.chemicalGroup ? '<span class="badge">' + Utils.escapeHtml(item.chemicalGroup) + '</span>' : '—') + '</td>' +
                  '<td>' + Utils.escapeHtml(item.dose) + '</td>' +
                  '<td>' + Utils.escapeHtml(item.tankVolume) + '</td>' +
                  '<td><strong>' + Utils.escapeHtml(item.qtyPerTank) + '</strong></td>' +
                  '<td><button type="button" class="btn btn-danger btn-sm" data-del-hist="' + Utils.escapeHtml(item.id) + '" title="Remover">✕</button></td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table>';

      wrap.querySelectorAll('[data-del-hist]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = btn.getAttribute('data-del-hist');
          await Storage.deleteSprayHistoryItem(id);
          currentHistory = await Storage.getSprayHistory();
          renderHistoryTable(currentHistory);
          Utils.showToast('Registro removido.');
        });
      });
    }
  }

  return { render: render };
})();
