/* Estoque 99 — Sincronização entre aparelhos (Fase 1).
 *
 * Como funciona (v1, sincronização de blob):
 * - O app continua salvando primeiro no aparelho, como hoje, e só depois
 *   tenta enviar o MESMO blob criptografado para o Firestore. O servidor
 *   nunca vê dado em claro: a cifra só abre com a senha da conta.
 * - Sem internet, tudo funciona como hoje. Ao voltar online, o envio é
 *   retomado sozinho. O indicador aparece ao lado do status de salvamento
 *   ("● Conta salva neste navegador · ● Sincronizado").
 * - Conflito (dois aparelhos mudaram desde a última sincronização): NUNCA
 *   sobrescreve em silêncio. A cópia da nuvem fica guardada no aparelho e
 *   aparece uma tela para escolher: manter a minha, usar a da nuvem, ou
 *   exportar as duas e decidir depois.
 * - Fotos dos planos: fazem parte do blob. Se o blob passar de ~950 KB
 *   (limite do documento do Firestore é 1 MiB), a sincronização PAUSA com
 *   aviso, em vez de apagar fotos silenciosamente. Para voltar a
 *   sincronizar, remova ou compacte fotos de planos antigos.
 *
 * COMO ATIVAR (o app funciona sem isso, só sem sincronizar):
 * 1. Crie um projeto no Firebase (console.firebase.google.com), plano
 *    Spark (gratuito, sem cartão). Ative o Firestore (modo de produção)
 *    e o login anônimo (Authentication > Sign-in method > Anonymous).
 * 2. Copie a configuração web do projeto e cole em
 *    FIREBASE_CONFIG_PLACEHOLDER abaixo, no lugar de `null`.
 * 3. Publique as regras de firestore.rules (na raiz do repositório) com:
 *        firebase deploy --only firestore:rules
 *    (precisa do Firebase CLI e do projeto selecionado).
 * 4. Faça backup (Exportar conta protegida) em cada aparelho ANTES da
 *    primeira sincronização e entre com a mesma conta em cada aparelho.
 *
 * Decisões pendentes (não adivinhadas): conta Google do projeto, senha
 * compartilhada vs. login por pessoa, e o que fazer quando alguém sai da
 * equipe — ver o plano em workspace/estoque99-plano-sincronizacao.md.
 */
(function () {
  'use strict';

  /* PLACEHOLDER — cole aqui a configuração web do projeto Firebase.
   * Exemplo (NÃO use estes valores, são só o formato):
   *   { apiKey: "AIza...", authDomain: "estoque99.firebaseapp.com",
   *     projectId: "estoque99", appId: "1:123:web:abc" }
   * Enquanto for `null`, a sincronização fica desligada e o app funciona
   * exatamente como antes, só neste aparelho. */
  var FIREBASE_CONFIG_PLACEHOLDER = null;

  var FIREBASE_SDK_VERSION = '10.14.1';
  var MAX_DOC_BYTES = 950000; // documento do Firestore: 1 MiB; folga p/ metadados
  var SYNC_META_PREFIX = 'lojasg.estoque99.sync.v1.';
  var DEVICE_KEY = 'lojasg.estoque99.sync.device.v1';
  var REMOTE_BACKUP_PREFIX = 'lojasg.estoque99.sync.remote-backup.v1.';
  var UPLOAD_DEBOUNCE_MS = 2000;

  var db = null;
  var docRef = null;
  var lastRemote = null; // { revision, record (string), updatedAt, deviceId, deviceName }
  var uploadTimer = null;
  var wrapped = false;
  var sdkLoading = null;
  var conflictNotified = false;

  var sync = {
    state: 'not-configured', // not-configured|offline|synced|pending|conflict|too-big|error
    detail: '',
    baseRevision: 0,
    remoteRevision: 0,
    lastSyncAt: null
  };

  /* ---------------------------------------------------------- utilidades */
  function $(id) { return document.getElementById(id); }

  function metaKey() {
    return (typeof authSession !== 'undefined' && authSession)
      ? SYNC_META_PREFIX + authSession.storeKey : null;
  }
  function loadMeta() {
    var k = metaKey();
    if (!k) return;
    try {
      var m = JSON.parse(localStorage.getItem(k) || 'null');
      if (m) {
        sync.baseRevision = m.baseRevision || 0;
        sync.remoteRevision = m.remoteRevision || 0;
        sync.lastSyncAt = m.lastSyncAt || null;
      }
    } catch (e) { /* metadados corrompidos: recomeça do zero, sem tocar nos dados */ }
  }
  function saveMeta() {
    var k = metaKey();
    if (!k) return;
    try {
      localStorage.setItem(k, JSON.stringify({
        baseRevision: sync.baseRevision,
        remoteRevision: sync.remoteRevision,
        lastSyncAt: sync.lastSyncAt
      }));
    } catch (e) { /* sem espaço: a sincronização continua; só perde o marcador */ }
  }
  function deviceId() {
    try {
      var id = localStorage.getItem(DEVICE_KEY);
      if (!id) {
        id = 'aparelho-' + Math.random().toString(36).slice(2, 8) +
          Date.now().toString(36).slice(-4);
        localStorage.setItem(DEVICE_KEY, id);
      }
      return id;
    } catch (e) { return 'aparelho-sem-id'; }
  }
  function deviceName() {
    try {
      if (typeof deviceNameFn === 'function') return deviceNameFn();
    } catch (e) { /* usa o fallback abaixo */ }
    return 'este aparelho';
  }
  // deviceName() existe no app (alerts.js); capturado aqui para não
  // depender da ordem de carregamento caso ele mude de arquivo.
  var deviceNameFn = (typeof window !== 'undefined' && typeof window.deviceName === 'function')
    ? window.deviceName : null;

  function setState(state, detail) {
    sync.state = state;
    if (detail !== undefined) sync.detail = detail;
    try { if (typeof renderStorage === 'function') renderStorage(); } catch (e) { /* tela ainda não montada */ }
  }
  function statusLabel() {
    switch (sync.state) {
      case 'not-configured': return 'Sync: não configurada';
      case 'offline': return 'Sync: sem internet';
      case 'synced': return '● Sincronizado';
      case 'pending': return '⏳ Sincronização pendente';
      case 'conflict': return '⚠ Conflito de sincronização';
      case 'too-big': return '⚠ Grande demais p/ sincronizar';
      case 'error': return '⚠ Erro na sincronização';
      default: return '';
    }
  }
  function localRecord() {
    try {
      if (typeof authSession === 'undefined' || !authSession) return null;
      var raw = localStorage.getItem(authSession.storeKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function recordBytes(record) {
    try {
      return new TextEncoder().encode(JSON.stringify(record)).length;
    } catch (e) {
      return JSON.stringify(record).length;
    }
  }

  /* Lógica pura (testável): o que fazer com as três revisões. */
  function compareRevisions(localRev, remoteRev, baseRev) {
    if (remoteRev > baseRev && localRev > baseRev) return 'conflict';
    if (remoteRev > baseRev) return 'download';
    if (localRev > baseRev) return 'upload';
    return 'in-sync';
  }

  /* ------------------------------------------------- descriptografia local
   * O authDecrypt do app precisa da senha; aqui já temos a chave da sessão
   * (authSession.key), então descriptografamos direto com ela. */
  async function decryptWithKey(record, key) {
    var iv = authUn64(record.iv);
    var value = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, additionalData: authBytes(authLoginName(record.login)) },
      key, authUn64(record.cipher));
    return JSON.parse(new TextDecoder().decode(value));
  }

  function applyRemoteRecord(record) {
    return decryptWithKey(record, authSession.key).then(function (payload) {
      if (!payload.seed) {
        payload.state = validate(payload.state);
        payload.ai = aiNormalize(payload.ai);
        payload.learn = learnNormalize(payload.learn);
        if (typeof payload.store !== 'string' || !['gestor', 'estoque'].includes(payload.role)) {
          throw new Error('Conta inválida.');
        }
      }
      localStorage.setItem(authSession.storeKey, JSON.stringify(record));
      authSession.record = record;
      authSession.payload = payload;
      state = payload.state;
      sync.baseRevision = record.revision;
      sync.remoteRevision = record.revision;
      sync.lastSyncAt = new Date().toISOString();
      saveMeta();
      setState('synced', '');
      render();
      notify('Sincronizado: versão mais recente baixada de outro aparelho.');
    });
  }

  /* ------------------------------------------------------------ Firebase */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = function () { reject(new Error('Falha ao carregar ' + src)); };
      document.head.appendChild(el);
    });
  }
  function loadSdk() {
    if (sdkLoading) return sdkLoading;
    var base = 'https://www.gstatic.com/firebasejs/' + FIREBASE_SDK_VERSION + '/';
    sdkLoading = loadScript(base + 'firebase-app-compat.js')
      .then(function () { return loadScript(base + 'firebase-auth-compat.js'); })
      .then(function () { return loadScript(base + 'firebase-firestore-compat.js'); })
      .then(function () {
        if (!window.firebase) throw new Error('SDK do Firebase não carregou.');
        if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG_PLACEHOLDER);
        db = firebase.firestore();
        return db.enablePersistence({ synchronizeTabs: true }).catch(function () {
          /* outra aba já tem a persistência; segue só em memória */
        });
      })
      .then(function () { return firebase.auth().signInAnonymously(); });
    return sdkLoading;
  }
  async function accountId() {
    var digest = await crypto.subtle.digest('SHA-256', authBytes(authLoginName(authSession.record.login)));
    return Array.from(new Uint8Array(digest)).map(function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  }
  async function subscribe() {
    if (!db || !authSession) return;
    try {
      var id = await accountId();
      docRef = db.collection('stores').doc(id).collection('sync').doc('current');
      docRef.onSnapshot(function (snap) {
        if (!snap.exists) { lastRemote = null; return; }
        var d = snap.data() || {};
        lastRemote = {
          revision: d.revision || 0,
          record: d.record || '',
          updatedAt: d.updatedAt || '',
          deviceId: d.deviceId || '',
          deviceName: d.deviceName || ''
        };
        sync.remoteRevision = lastRemote.revision;
        saveMeta();
        checkRemote();
      }, function () { setState('error', 'Não foi possível ouvir a nuvem.'); });
    } catch (e) {
      setState('error', e.message || 'Falha ao assinar a sincronização.');
    }
  }

  /* ------------------------------------------------------------ up/download */
  function scheduleUpload() {
    if (!authSession) return;
    if (!db) { setState(FIREBASE_CONFIG_PLACEHOLDER ? 'pending' : 'not-configured'); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setState('offline', ''); return;
    }
    setState('pending', '');
    if (uploadTimer) clearTimeout(uploadTimer);
    uploadTimer = setTimeout(function () { uploadTimer = null; upload(); }, UPLOAD_DEBOUNCE_MS);
  }

  async function upload() {
    if (!db || !authSession || !docRef) return;
    var local = localRecord();
    if (!local) return;
    var bytes = recordBytes(local);
    if (bytes > MAX_DOC_BYTES) {
      setState('too-big', 'O backup tem ' + Math.round(bytes / 1024) + ' KB (limite ~950 KB). Remova fotos de planos antigos para voltar a sincronizar.');
      if (!conflictNotified) {
        conflictNotified = true;
        notify('Sincronização pausada: a conta está grande demais (fotos). Veja o aviso na tela de salvamento.');
      }
      return;
    }
    conflictNotified = false;
    var action = compareRevisions(local.revision, lastRemote ? lastRemote.revision : 0, sync.baseRevision);
    if (action === 'conflict') {
      enterConflict();
      return;
    }
    if (action === 'download') { checkRemote(); return; }
    if (action === 'in-sync') { setState('synced', ''); return; }
    try {
      await docRef.set({
        record: JSON.stringify(local),
        revision: local.revision,
        updatedAt: new Date().toISOString(),
        deviceId: deviceId(),
        deviceName: deviceName()
      });
      sync.baseRevision = local.revision;
      sync.remoteRevision = local.revision;
      sync.lastSyncAt = new Date().toISOString();
      saveMeta();
      setState('synced', '');
    } catch (e) {
      setState('error', e.message || 'Falha ao enviar.');
    }
  }

  function checkRemote() {
    if (!authSession || !lastRemote) return;
    var local = localRecord();
    if (!local) return;
    var action = compareRevisions(local.revision, lastRemote.revision, sync.baseRevision);
    if (action === 'in-sync') { setState('synced', ''); return; }
    if (action === 'upload') { scheduleUpload(); return; }
    if (action === 'conflict') { enterConflict(); return; }
    // download: só automático se não há alteração local desde a base
    if (typeof dirty !== 'undefined' && dirty) { enterConflict(); return; }
    var record;
    try { record = JSON.parse(lastRemote.record); } catch (e) { setState('error', 'Versão da nuvem inválida.'); return; }
    applyRemoteRecord(record).catch(function (e) {
      setState('error', e.message || 'Falha ao baixar.');
    });
  }

  /* ------------------------------------------------------------- conflito */
  function enterConflict() {
    setState('conflict', '');
    try {
      if (lastRemote && lastRemote.record) {
        localStorage.setItem(REMOTE_BACKUP_PREFIX + authSession.storeKey, lastRemote.record);
      }
    } catch (e) { /* sem espaço: a cópia local continua intacta */ }
    showConflictUI();
  }

  function conflictOverlay() {
    var el = document.getElementById('sync-conflict');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'sync-conflict';
    el.style.cssText = 'position:fixed;inset:0;z-index:20000;display:grid;place-items:center;background:rgba(0,0,0,.55);padding:16px';
    el.innerHTML =
      '<div style="background:#fff;color:#163b31;border-radius:16px;padding:20px;max-width:480px;width:100%">' +
      '<h2 style="margin:0 0 8px">Conflito de sincronização</h2>' +
      '<p style="margin:0 0 8px">Esta conta foi alterada em dois aparelhos ao mesmo tempo. ' +
      'Nada foi apagado: a versão deste aparelho continua salva aqui e a versão ' +
      'da nuvem ficou guardada neste aparelho.</p>' +
      '<p style="margin:0 0 14px"><b>Última mudança na nuvem:</b> ' +
      '<span id="sync-conflict-info"></span></p>' +
      '<div style="display:grid;gap:8px">' +
      '<button id="sync-keep-local" class="primary">Manter a minha versão (enviar)</button>' +
      '<button id="sync-keep-remote">Usar a versão da nuvem (substituir a minha)</button>' +
      '<button id="sync-export-both">Exportar as duas e decidir depois</button>' +
      '<button id="sync-later">Resolver depois</button>' +
      '</div></div>';
    document.body.appendChild(el);
    el.querySelector('#sync-keep-local').addEventListener('click', function () { resolveConflict('local'); });
    el.querySelector('#sync-keep-remote').addEventListener('click', function () { resolveConflict('remote'); });
    el.querySelector('#sync-export-both').addEventListener('click', function () { resolveConflict('export'); });
    el.querySelector('#sync-later').addEventListener('click', function () { hideConflictUI(); });
    return el;
  }
  function showConflictUI() {
    if (typeof authSession === 'undefined' || !authSession) return;
    var el = conflictOverlay();
    var info = el.querySelector('#sync-conflict-info');
    if (info && lastRemote) {
      info.textContent = (lastRemote.deviceName || 'outro aparelho') + ' · ' +
        (lastRemote.updatedAt ? new Date(lastRemote.updatedAt).toLocaleString('pt-BR') : 'data desconhecida');
    }
    el.style.display = 'grid';
  }
  function hideConflictUI() {
    var el = document.getElementById('sync-conflict');
    if (el) el.style.display = 'none';
  }

  async function resolveConflict(choice) {
    if (!authSession) return;
    try {
      if (choice === 'remote') {
        var record = JSON.parse(lastRemote.record);
        hideConflictUI();
        await applyRemoteRecord(record);
        notify('Versão da nuvem aplicada neste aparelho.');
        return;
      }
      if (choice === 'export') {
        try { await authExport(); } catch (e) { /* segue: a cópia local continua salva */ }
        try {
          var blob = new Blob([lastRemote.record], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'estoque99-versao-nuvem.json';
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        } catch (e) { /* a cópia da nuvem continua em localStorage (backup) */ }
        notify('As duas versões foram exportadas. Escolha uma delas quando estiver pronto.');
        return;
      }
      // 'local': re-criptografa o estado atual com revisão acima da nuvem
      var remoteRev = lastRemote ? lastRemote.revision : sync.baseRevision;
      var payload = {
        store: authSession.payload.store,
        role: authSession.payload.role,
        ai: aiNormalize(authSession.payload.ai),
        learn: learnNormalize(authSession.payload.learn),
        state: JSON.parse(JSON.stringify(state))
      };
      var next = await authEncrypt(authSession.key,
        Object.assign({}, authSession.record, { revision: remoteRev + 1 }), payload);
      localStorage.setItem(authSession.storeKey, JSON.stringify(next));
      authSession.record = next;
      authSession.payload.state = payload.state;
      if (typeof dirty !== 'undefined') { try { dirty = false; } catch (e) { /* somente leitura aqui */ } }
      await docRef.set({
        record: JSON.stringify(next),
        revision: next.revision,
        updatedAt: new Date().toISOString(),
        deviceId: deviceId(),
        deviceName: deviceName()
      });
      sync.baseRevision = next.revision;
      sync.remoteRevision = next.revision;
      sync.lastSyncAt = new Date().toISOString();
      saveMeta();
      hideConflictUI();
      setState('synced', '');
      notify('Sua versão foi mantida e enviada para a nuvem.');
    } catch (e) {
      setState('error', e.message || 'Falha ao resolver o conflito.');
    }
  }

  /* ------------------------------------------------------- ganchos no app */
  function afterLogin() {
    loadMeta();
    if (!FIREBASE_CONFIG_PLACEHOLDER) { setState('not-configured', ''); return; }
    setState('pending', '');
    loadSdk().then(function () { return subscribe(); })
      .then(function () { checkRemote(); })
      .catch(function (e) { setState('error', e.message || 'Falha ao ligar a sincronização.'); });
  }

  function wrapApp() {
    if (wrapped) return;
    wrapped = true;
    try {
      if (typeof authPersist === 'function') {
        var _persist = authPersist;
        authPersist = async function (snapshot) {
          var r = await _persist(snapshot);
          try { scheduleUpload(); } catch (e) { /* sincronização é opcional */ }
          return r;
        };
      }
      if (typeof authEnter === 'function') {
        var _enter = authEnter;
        authEnter = function (session) {
          var r = _enter(session);
          try { afterLogin(); } catch (e) { /* sincronização é opcional */ }
          return r;
        };
      }
      if (typeof renderStorage === 'function') {
        var _renderStorage = renderStorage;
        renderStorage = function () {
          _renderStorage();
          var el = $('storage');
          if (el) el.textContent += ' · ' + statusLabel();
        };
      }
    } catch (e) { /* sem os ganchos, o app continua local como antes */ }
  }

  function init() {
    wrapApp();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', function () {
        if (authSession) scheduleUpload();
      });
      window.addEventListener('offline', function () { setState('offline', ''); });
    }
    if (!FIREBASE_CONFIG_PLACEHOLDER) setState('not-configured', '');
  }

  // expõe a API para a interface e para testes
  window.Estoque99Sync = {
    init: init,
    status: function () { return sync.state; },
    statusText: statusLabel,
    syncNow: function () { if (authSession) { checkRemote(); scheduleUpload(); } },
    showConflict: showConflictUI,
    resolveConflict: resolveConflict,
    isConfigured: function () { return !!FIREBASE_CONFIG_PLACEHOLDER; },
    _internals: {
      compareRevisions: compareRevisions,
      isTooBig: function (bytes) { return bytes > MAX_DOC_BYTES; },
      maxBytes: MAX_DOC_BYTES
    }
  };

  init();
})();
