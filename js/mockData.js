window.CitrusApp = window.CitrusApp || {};

window.CitrusApp.MockData = (function () {
  'use strict';

  function getDefaultProfile() {
    return {
      fullName: '',
      profession: 'Engenheiro(a) Agrônomo(a) — Especialista em Citricultura',
      registration: '',
      phone: '',
      email: '',
      originCity: 'Itápolis/SP',
      defaultVisitFee: 2000,
      defaultKmRate: 0.80,
      defaultPaymentDays: 5,
      logoDataUrl: ''
    };
  }

  function getMockFarms() {
    return [];
  }

  function getMockReports() {
    return [];
  }

  function getMockSprayHistory() {
    return [];
  }

  return {
    getDefaultProfile: getDefaultProfile,
    getMockFarms: getMockFarms,
    getMockReports: getMockReports,
    getMockSprayHistory: getMockSprayHistory
  };
})();
