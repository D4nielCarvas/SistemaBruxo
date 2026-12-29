window.CitrusApp = window.CitrusApp || {};

/**
 * Strategy Pattern para cálculos financeiros e de calda de pulverização.
 */
window.CitrusApp.Calculators = (function () {
  'use strict';

  function calculateTravelCost(roundTripKm, ratePerKm) {
    const km = Math.max(0, Number(roundTripKm) || 0);
    const rate = Math.max(0, Number(ratePerKm) || 0);
    return km * rate;
  }

  const doseStrategies = {
    'mL/100L': function (dose, tankL) {
      const totalMl = (dose / 100) * tankL;
      if (totalMl >= 1000) {
        return {
          raw: totalMl / 1000,
          unit: 'L/tanque',
          formatted: window.CitrusApp.Utils.formatNumber(totalMl / 1000, 2) + ' L/tanque (' + window.CitrusApp.Utils.formatNumber(totalMl, 0) + ' mL)'
        };
      }
      return {
        raw: totalMl,
        unit: 'mL/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(totalMl, 0) + ' mL/tanque'
      };
    },
    'g/100L': function (dose, tankL) {
      const totalG = (dose / 100) * tankL;
      if (totalG >= 1000) {
        return {
          raw: totalG / 1000,
          unit: 'kg/tanque',
          formatted: window.CitrusApp.Utils.formatNumber(totalG / 1000, 2) + ' kg/tanque (' + window.CitrusApp.Utils.formatNumber(totalG, 0) + ' g)'
        };
      }
      return {
        raw: totalG,
        unit: 'g/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(totalG, 0) + ' g/tanque'
      };
    },
    'L/ha': function (dose, tankL, sprayVolume, sprayVolumeUnit) {
      if (!sprayVolume || sprayVolume <= 0) {
        return {
          raw: 0,
          unit: 'L/tanque',
          formatted: 'Informe o volume de calda (L/ha)',
          warning: true
        };
      }
      if (sprayVolumeUnit === 'L/1.000 pés') {
        return {
          raw: 0,
          unit: 'L/tanque',
          formatted: 'Para dose em L/ha, use volume em L/ha',
          warning: true
        };
      }
      const haPerTank = tankL / sprayVolume;
      const totalL = haPerTank * dose;
      return {
        raw: totalL,
        unit: 'L/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(totalL, 2) + ' L/tanque (' + window.CitrusApp.Utils.formatNumber(haPerTank, 2) + ' ha/tanque)'
      };
    },
    'mL/tanque': function (dose) {
      return {
        raw: dose,
        unit: 'mL/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(dose, 0) + ' mL/tanque'
      };
    },
    'g/tanque': function (dose) {
      return {
        raw: dose,
        unit: 'g/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(dose, 0) + ' g/tanque'
      };
    },
    'L/tanque': function (dose) {
      return {
        raw: dose,
        unit: 'L/tanque',
        formatted: window.CitrusApp.Utils.formatNumber(dose, 2) + ' L/tanque'
      };
    }
  };

  function calculateTankProductAmount(unit, doseValue, tankCapacityL, sprayVolume, sprayVolumeUnit) {
    const dose = Math.max(0, Number(doseValue) || 0);
    const tankL = Math.max(0, Number(tankCapacityL) || 0);
    const vol = Math.max(0, Number(sprayVolume) || 0);
    const strategy = doseStrategies[unit];
    if (!strategy) {
      return { raw: 0, unit: '', formatted: '—' };
    }
    return strategy(dose, tankL, vol, sprayVolumeUnit);
  }

  return {
    calculateTravelCost: calculateTravelCost,
    calculateTankProductAmount: calculateTankProductAmount
  };
})();
