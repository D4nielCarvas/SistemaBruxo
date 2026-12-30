window.CitrusApp = window.CitrusApp || {};

/**
 * Repository Pattern 100% IndexedDB para funcionamento offline-first.
 * Tabelas: perfil, fazendas, propostas, relatorios, recomendacoes, historicoAplicacoes, rascunhos, meta.
 */
window.CitrusApp.Storage = (function () {
  'use strict';

  const DB_NAME = 'CitrusGestaoDB';
  const DB_VERSION = 1;

  const STORES = {
    PROFILE: 'perfil',
    FARMS: 'fazendas',
    PROPOSALS: 'propostas',
    REPORTS: 'relatorios',
    RECOMMENDATIONS: 'recomendacoes',
    SPRAY_HISTORY: 'historicoAplicacoes',
    DRAFTS: 'rascunhos',
    META: 'meta'
  };

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = function (event) {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORES.PROFILE)) {
          db.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.FARMS)) {
          db.createObjectStore(STORES.FARMS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.PROPOSALS)) {
          db.createObjectStore(STORES.PROPOSALS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.REPORTS)) {
          db.createObjectStore(STORES.REPORTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.RECOMMENDATIONS)) {
          db.createObjectStore(STORES.RECOMMENDATIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.SPRAY_HISTORY)) {
          db.createObjectStore(STORES.SPRAY_HISTORY, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.DRAFTS)) {
          db.createObjectStore(STORES.DRAFTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.META)) {
          db.createObjectStore(STORES.META, { keyPath: 'key' });
        }
      };

      request.onsuccess = function (event) {
        resolve(event.target.result);
      };

      request.onerror = function () {
        reject(request.error || new Error('Falha ao abrir IndexedDB.'));
      };
    });
    return dbPromise;
  }

  function txRequest(storeName, mode, operation) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = operation(store);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function getAll(storeName) {
    return txRequest(storeName, 'readonly', function (store) {
      return store.getAll();
    }).then(function (items) {
      return (items || []).sort(function (a, b) {
        const ta = a.updatedAt || a.createdAt || a.date || a.visitDate || '';
        const tb = b.updatedAt || b.createdAt || b.date || b.visitDate || '';
        return tb.localeCompare(ta);
      });
    });
  }

  function getOne(storeName, key) {
    return txRequest(storeName, 'readonly', function (store) {
      return store.get(key);
    });
  }

  function putOne(storeName, record) {
    const withTimestamp = Object.assign({}, record, {
      updatedAt: record.updatedAt || new Date().toISOString()
    });
    return txRequest(storeName, 'readwrite', function (store) {
      return store.put(withTimestamp);
    });
  }

  function deleteOne(storeName, key) {
    return txRequest(storeName, 'readwrite', function (store) {
      return store.delete(key);
    });
  }

  function clearStore(storeName) {
    return txRequest(storeName, 'readwrite', function (store) {
      return store.clear();
    });
  }

  async function initIfNeeded() {
    const initMeta = await getOne(STORES.META, 'initialized');
    if (initMeta && initMeta.value === true) return;

    const Mock = window.CitrusApp.MockData;
    const now = new Date().toISOString();

    await putOne(STORES.PROFILE, Object.assign({ id: 'consultant_profile', updatedAt: now }, Mock.getDefaultProfile()));

    const farms = Mock.getMockFarms();
    for (let i = 0; i < farms.length; i++) {
      await putOne(STORES.FARMS, Object.assign({ updatedAt: now }, farms[i]));
    }

    const reports = Mock.getMockReports();
    for (let i = 0; i < reports.length; i++) {
      await putOne(STORES.REPORTS, Object.assign({ updatedAt: now }, reports[i]));
    }

    const history = Mock.getMockSprayHistory();
    for (let i = 0; i < history.length; i++) {
      await putOne(STORES.SPRAY_HISTORY, Object.assign({ updatedAt: now }, history[i]));
    }

    await txRequest(STORES.META, 'readwrite', function (store) {
      return store.put({ key: 'initialized', value: true });
    });
  }

  async function getProfile() {
    const saved = await getOne(STORES.PROFILE, 'consultant_profile');
    return Object.assign({ id: 'consultant_profile' }, window.CitrusApp.MockData.getDefaultProfile(), saved || {});
  }

  function saveProfile(profile) {
    return putOne(STORES.PROFILE, Object.assign({}, profile, {
      id: 'consultant_profile',
      updatedAt: new Date().toISOString()
    }));
  }

  function getFarms() { return getAll(STORES.FARMS); }
  function saveFarm(farm) { return putOne(STORES.FARMS, Object.assign({}, farm, { updatedAt: new Date().toISOString() })); }
  function deleteFarm(id) { return deleteOne(STORES.FARMS, id); }

  function getProposals() { return getAll(STORES.PROPOSALS); }
  function saveProposal(prop) { return putOne(STORES.PROPOSALS, Object.assign({}, prop, { updatedAt: new Date().toISOString() })); }
  function deleteProposal(id) { return deleteOne(STORES.PROPOSALS, id); }

  function getReports() { return getAll(STORES.REPORTS); }
  function saveReport(rep) { return putOne(STORES.REPORTS, Object.assign({}, rep, { updatedAt: new Date().toISOString() })); }
  function deleteReport(id) { return deleteOne(STORES.REPORTS, id); }

  function getRecommendations() { return getAll(STORES.RECOMMENDATIONS); }
  function saveRecommendation(rec) { return putOne(STORES.RECOMMENDATIONS, Object.assign({}, rec, { updatedAt: new Date().toISOString() })); }
  function deleteRecommendation(id) { return deleteOne(STORES.RECOMMENDATIONS, id); }

  function getSprayHistory() { return getAll(STORES.SPRAY_HISTORY); }
  function saveSprayHistoryItem(item) { return putOne(STORES.SPRAY_HISTORY, Object.assign({}, item, { updatedAt: new Date().toISOString() })); }
  function deleteSprayHistoryItem(id) { return deleteOne(STORES.SPRAY_HISTORY, id); }

  function getDraft(draftId) { return getOne(STORES.DRAFTS, draftId); }
  function saveDraft(draftId, payload) {
    return putOne(STORES.DRAFTS, Object.assign({}, payload, {
      id: draftId,
      updatedAt: new Date().toISOString()
    }));
  }
  function clearDraft(draftId) { return deleteOne(STORES.DRAFTS, draftId); }

  async function getLastBackupAt() {
    const rec = await getOne(STORES.META, 'lastBackupAt');
    return rec ? rec.value : null;
  }

  function setLastBackupAt(isoTimestamp) {
    return txRequest(STORES.META, 'readwrite', function (store) {
      return store.put({ key: 'lastBackupAt', value: isoTimestamp });
    });
  }

  async function getTheme() {
    const rec = await getOne(STORES.META, 'theme');
    return rec ? rec.value : null;
  }

  function saveTheme(theme) {
    return txRequest(STORES.META, 'readwrite', function (store) {
      return store.put({ key: 'theme', value: theme });
    });
  }

  async function hasMockData() {
    const [farms, reports, history] = await Promise.all([
      getFarms(),
      getReports(),
      getSprayHistory()
    ]);
    return (
      farms.some(function (f) { return f.isMock; }) ||
      reports.some(function (r) { return r.isMock; }) ||
      history.some(function (h) { return h.isMock; })
    );
  }

  async function clearMockData() {
    const [farms, proposals, reports, recommendations, history] = await Promise.all([
      getFarms(),
      getProposals(),
      getReports(),
      getRecommendations(),
      getSprayHistory()
    ]);
    const deletions = [];
    farms.filter(function (x) { return x.isMock; }).forEach(function (x) { deletions.push(deleteFarm(x.id)); });
    proposals.filter(function (x) { return x.isMock; }).forEach(function (x) { deletions.push(deleteProposal(x.id)); });
    reports.filter(function (x) { return x.isMock; }).forEach(function (x) { deletions.push(deleteReport(x.id)); });
    recommendations.filter(function (x) { return x.isMock; }).forEach(function (x) { deletions.push(deleteRecommendation(x.id)); });
    history.filter(function (x) { return x.isMock; }).forEach(function (x) { deletions.push(deleteSprayHistoryItem(x.id)); });
    await Promise.all(deletions);
  }

  async function serializeReportForBackup(report, includePhotos) {
    const Utils = window.CitrusApp.Utils;
    const copy = Object.assign({}, report);
    if (!includePhotos || !Array.isArray(report.photos)) {
      copy.photos = [];
      return copy;
    }
    const serializedPhotos = [];
    for (let i = 0; i < report.photos.length; i++) {
      const ph = report.photos[i];
      if (ph.blob instanceof Blob) {
        const dataUrl = await Utils.blobToDataUrl(ph.blob);
        serializedPhotos.push({ dataUrl: dataUrl, caption: ph.caption || '' });
      } else if (ph.dataUrl) {
        serializedPhotos.push({ dataUrl: ph.dataUrl, caption: ph.caption || '' });
      }
    }
    copy.photos = serializedPhotos;
    return copy;
  }

  function deserializeReportFromBackup(report) {
    const Utils = window.CitrusApp.Utils;
    const copy = Object.assign({}, report);
    if (Array.isArray(report.photos)) {
      copy.photos = report.photos.map(function (ph) {
        if (ph.dataUrl) {
          return {
            blob: Utils.dataUrlToBlob(ph.dataUrl),
            caption: ph.caption || ''
          };
        }
        return null;
      }).filter(Boolean);
    } else {
      copy.photos = [];
    }
    return copy;
  }

  async function exportAllBackup(includePhotos) {
    const [profile, farms, proposals, reports, recommendations, sprayHistory] = await Promise.all([
      getProfile(),
      getFarms(),
      getProposals(),
      getReports(),
      getRecommendations(),
      getSprayHistory()
    ]);

    const serializedReports = [];
    for (let i = 0; i < reports.length; i++) {
      serializedReports.push(await serializeReportForBackup(reports[i], includePhotos !== false));
    }

    const now = new Date().toISOString();
    await setLastBackupAt(now);

    return {
      version: 2,
      exportedAt: now,
      includesPhotos: includePhotos !== false,
      perfil: profile,
      fazendas: farms,
      propostas: proposals,
      relatorios: serializedReports,
      recomendacoes: recommendations,
      historicoAplicacoes: sprayHistory
    };
  }

  async function mergeStoreRecords(storeName, incomingList, transformFn) {
    const existingList = await getAll(storeName);
    const existingMap = new Map();
    existingList.forEach(function (item) { existingMap.set(item.id, item); });

    let added = 0;
    let updated = 0;
    for (let i = 0; i < incomingList.length; i++) {
      const rawItem = incomingList[i];
      if (!rawItem || !rawItem.id) continue;
      const item = transformFn ? transformFn(rawItem) : rawItem;
      const current = existingMap.get(item.id);
      if (!current) {
        await putOne(storeName, item);
        added++;
      } else {
        const currentTs = current.updatedAt || '';
        const incomingTs = item.updatedAt || '';
        if (incomingTs > currentTs) {
          await putOne(storeName, item);
          updated++;
        }
      }
    }
    return { added: added, updated: updated };
  }

  async function importAllBackup(data, mode) {
    if (!data || typeof data !== 'object') {
      throw new Error('Arquivo de backup inválido.');
    }
    const profileData = data.perfil || data.profile;
    const farmsData = data.fazendas || data.farms || [];
    const proposalsData = data.propostas || data.proposals || [];
    const reportsData = data.relatorios || data.reports || [];
    const recommendationsData = data.recomendacoes || [];
    const historyData = data.historicoAplicacoes || data.sprayHistory || [];

    if (!profileData) {
      throw new Error('Arquivo de backup não contém dados de perfil.');
    }

    if (mode === 'replace') {
      await Promise.all([
        clearStore(STORES.PROFILE),
        clearStore(STORES.FARMS),
        clearStore(STORES.PROPOSALS),
        clearStore(STORES.REPORTS),
        clearStore(STORES.RECOMMENDATIONS),
        clearStore(STORES.SPRAY_HISTORY)
      ]);
      await putOne(STORES.PROFILE, Object.assign({}, profileData, { id: 'consultant_profile' }));
      for (let i = 0; i < farmsData.length; i++) await putOne(STORES.FARMS, farmsData[i]);
      for (let i = 0; i < proposalsData.length; i++) await putOne(STORES.PROPOSALS, proposalsData[i]);
      for (let i = 0; i < reportsData.length; i++) await putOne(STORES.REPORTS, deserializeReportFromBackup(reportsData[i]));
      for (let i = 0; i < recommendationsData.length; i++) await putOne(STORES.RECOMMENDATIONS, recommendationsData[i]);
      for (let i = 0; i < historyData.length; i++) await putOne(STORES.SPRAY_HISTORY, historyData[i]);
      return { mode: 'replace' };
    }

    const currentProfile = await getProfile();
    if (!currentProfile.updatedAt || (profileData.updatedAt && profileData.updatedAt > currentProfile.updatedAt)) {
      await putOne(STORES.PROFILE, Object.assign({}, profileData, { id: 'consultant_profile' }));
    }

    await mergeStoreRecords(STORES.FARMS, farmsData);
    await mergeStoreRecords(STORES.PROPOSALS, proposalsData);
    await mergeStoreRecords(STORES.REPORTS, reportsData, deserializeReportFromBackup);
    await mergeStoreRecords(STORES.RECOMMENDATIONS, recommendationsData);
    await mergeStoreRecords(STORES.SPRAY_HISTORY, historyData);
    return { mode: 'merge' };
  }

  return {
    initIfNeeded: initIfNeeded,
    getProfile: getProfile,
    saveProfile: saveProfile,
    getFarms: getFarms,
    saveFarm: saveFarm,
    deleteFarm: deleteFarm,
    getProposals: getProposals,
    saveProposal: saveProposal,
    deleteProposal: deleteProposal,
    getReports: getReports,
    saveReport: saveReport,
    deleteReport: deleteReport,
    getRecommendations: getRecommendations,
    saveRecommendation: saveRecommendation,
    deleteRecommendation: deleteRecommendation,
    getSprayHistory: getSprayHistory,
    saveSprayHistoryItem: saveSprayHistoryItem,
    deleteSprayHistoryItem: deleteSprayHistoryItem,
    getDraft: getDraft,
    saveDraft: saveDraft,
    clearDraft: clearDraft,
    getLastBackupAt: getLastBackupAt,
    getTheme: getTheme,
    saveTheme: saveTheme,
    hasMockData: hasMockData,
    clearMockData: clearMockData,
    exportAllBackup: exportAllBackup,
    importAllBackup: importAllBackup
  };
})();
