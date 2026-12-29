window.CitrusApp = window.CitrusApp || {};

window.CitrusApp.Utils = (function () {
  'use strict';

  function generateId(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function nl2brSafe(value) {
    return escapeHtml(value).replace(/\r?\n/g, '<br>');
  }

  function formatCurrency(value) {
    const num = Number(value) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatNumber(value, decimals) {
    const num = Number(value) || 0;
    const d = typeof decimals === 'number' ? decimals : 2;
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function formatDateTimeBR(isoDateTime) {
    if (!isoDateTime) return '';
    const d = new Date(isoDateTime);
    if (isNaN(d.getTime())) return isoDateTime;
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function sanitizeFilenamePart(text) {
    return String(text || 'Fazenda')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Fazenda';
  }

  function debounce(fn, waitMs) {
    let timer = null;
    return function () {
      const ctx = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, waitMs || 350);
    };
  }

  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast-' + type : '');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3600);
  }

  async function copyToClipboard(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(successMsg || 'Texto copiado para a área de transferência!');
      return true;
    } catch (err) {
      showToast('Não foi possível copiar automaticamente.', 'error');
      return false;
    }
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Arquivo selecionado não é uma imagem válida.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Erro ao ler a imagem.')); };
      reader.onload = function (e) {
        const img = new Image();
        img.onerror = function () { reject(new Error('Erro ao processar a imagem.')); };
        img.onload = function () { resolve(img); };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function resizeImageToBlob(file, maxWidth, quality) {
    const img = await loadImageFromFile(file);
    const targetMax = maxWidth || 1280;
    let width = img.width;
    let height = img.height;
    if (width > targetMax) {
      height = Math.round((height * targetMax) / width);
      width = targetMax;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) {
          reject(new Error('Falha ao comprimir imagem.'));
          return;
        }
        resolve(blob);
      }, mime, quality || 0.75);
    });
  }

  async function resizeImageToDataUrl(file, maxWidth, quality) {
    const blob = await resizeImageToBlob(file, maxWidth || 420, quality || 0.8);
    return blobToDataUrl(blob);
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Erro ao converter Blob.')); };
      reader.onload = function () { resolve(reader.result); };
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  function downloadCsv(filename, headers, rows) {
    const escapeCell = function (cell) {
      const str = String(cell === null || cell === undefined ? '' : cell);
      return '"' + str.replace(/"/g, '""') + '"';
    };
    const lines = [headers.map(escapeCell).join(';')];
    rows.forEach(function (row) {
      lines.push(row.map(escapeCell).join(';'));
    });
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function printDocument(htmlContent, suggestedTitle) {
    const printArea = document.getElementById('print-area');
    if (!printArea) return;
    const originalTitle = document.title;
    if (suggestedTitle) document.title = suggestedTitle;
    printArea.innerHTML = htmlContent;
    setTimeout(function () {
      window.print();
      setTimeout(function () {
        document.title = originalTitle;
      }, 400);
    }, 100);
  }

  return {
    generateId: generateId,
    escapeHtml: escapeHtml,
    nl2brSafe: nl2brSafe,
    formatCurrency: formatCurrency,
    formatNumber: formatNumber,
    formatDateBR: formatDateBR,
    formatDateTimeBR: formatDateTimeBR,
    todayISO: todayISO,
    sanitizeFilenamePart: sanitizeFilenamePart,
    debounce: debounce,
    showToast: showToast,
    copyToClipboard: copyToClipboard,
    resizeImageToBlob: resizeImageToBlob,
    resizeImageToDataUrl: resizeImageToDataUrl,
    blobToDataUrl: blobToDataUrl,
    dataUrlToBlob: dataUrlToBlob,
    downloadCsv: downloadCsv,
    printDocument: printDocument
  };
})();
