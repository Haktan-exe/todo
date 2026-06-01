/* =============================================
   SCRIPT2.JS — Kanban Pano (Kalıcı Kayıt)
   ============================================= */

/* =============================================
   DURUM (STATE)
   ============================================= */
   const state = {
    descriptions: JSON.parse(localStorage.getItem('kb-descriptions') || '{}'),
    cards: null,
    activeList: null,
    dragSrc: null,
    modalCard: null,
    isDraggingList: false,
  };
  
  /* =============================================
     KAYIT / YÜKLEMEe
     ============================================= */
     function saveBoardState() {
      const columns = [];
      document.querySelectorAll('#board .column').forEach(colEl => {
        const items = [];
        colEl.children && [...colEl.children].forEach(el => {
          if (el.classList.contains('list')) {
            const cards = [];
            el.querySelectorAll('.card-list .card').forEach(cardEl => {
              cards.push({
                name: cardEl.dataset.name || cardEl.querySelector('.card-name')?.textContent?.trim() || '',
                isDone: cardEl.classList.contains('done'),
              });
            });
            items.push({ type: 'list', listId: el.dataset.listId, title: el.querySelector('.list-title').textContent, cards });
          } else if (el.classList.contains('note-list')) {
            items.push({ type: 'note', noteId: el.dataset.noteId, title: el.querySelector('.list-title').textContent, content: el.querySelector('textarea').value });
          }
        });
        if (items.length > 0) columns.push({ columnId: colEl.dataset.columnId, items });
      });
      localStorage.setItem('kb-board', JSON.stringify(columns));
    }
  
  function saveDescriptions() {
    localStorage.setItem('kb-descriptions', JSON.stringify(state.descriptions));
  }
  
  function getDescKey(listId, cardName) {
    return `${listId}::${cardName}`;
  }
  
  function updateListCount(listEl) {
    const count = listEl.querySelector('.card-list').children.length;
    listEl.querySelector('.card-count').textContent = count;
  }
  function createColumnEl(columnId) {
    if (!columnId) columnId = 'col-' + Date.now();
    const col = document.createElement('div');
    col.className = 'column';
    col.dataset.columnId = columnId;
    return col;
  }
  
  /* =============================================
     KART OLUŞTURMA
     ============================================= */
  function createCardEl(cardName, isDone, listId) {
    const li = document.createElement('li');
    li.className = 'card' + (isDone ? ' done' : '');
    li.draggable = true;
    li.dataset.name = cardName;
  
    const descKey = getDescKey(listId, cardName);
    const hasDesc = !!state.descriptions[descKey];
  
    if (isDone) {
      li.innerHTML = `
        ${createWebSVG()}
        <div class="card-menu">
          <div class="rename-card">↩</div>
          <div class="delete-card">⊘</div>
        </div>
        <span class="done-icon"></span>
        <span class="card-name">${escHtml(cardName)}</span>
        ${hasDesc ? '<span class="badge-desc" title="Açıklama var">☰</span>' : ''}
      `;
    } else {
      li.innerHTML = `
        <div class="card-menu">
          <div class="rename-card">↩</div>
          <div class="delete-card">⊘</div>
        </div>
        <span class="card-circle-btn" title="Tamamlandı olarak işaretle"></span>
        <span class="card-name">${escHtml(cardName)}</span>
        ${hasDesc ? '<span class="badge-desc" title="Açıklama var">☰</span>' : ''}
      `;
    }
  
    bindCardEvents(li, listId);
    return li;
  }
  
  function escHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function createWebSVG() {
    const j = (base, range) => base + (Math.random() - 0.5) * range;
  
    // 4 köşe — hafif random kaymalarla
    const pts = [
      [j(2, 12),  j(2, 12)],   // sol-üst
      [j(98, 12), j(2, 12)],   // sağ-üst
      [j(2, 12),  j(98, 12)],  // sol-alt
      [j(98, 12), j(98, 12)],  // sağ-alt
    ];
  
    // Her zaman X çarpısı (0→3, 1→2)
    const pairs = [[0, 3], [1, 2]];
  
    // Rastgele 1-3 ekstra çizgi
    const extras = [[0,1],[2,3],[0,2],[1,3]];
    extras.sort(() => Math.random() - 0.5);
    const numExtra = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numExtra; i++) pairs.push(extras[i]);
  
    const lines = pairs.map(([a, b]) => {
      const op  = (Math.random() * 0.35 + 0.3).toFixed(2);
      const sw  = (Math.random() * 0.6 + 0.3).toFixed(2);
      return `<line
        x1="${pts[a][0].toFixed(1)}%" y1="${pts[a][1].toFixed(1)}%"
        x2="${pts[b][0].toFixed(1)}%" y2="${pts[b][1].toFixed(1)}%"
        stroke="rgba(255,255,255,${op})" stroke-width="${sw}"/>`;
    }).join('');
  
    return `<svg xmlns="http://www.w3.org/2000/svg"
      style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2;">
      ${lines}
    </svg>`;
  }
  /* =============================================
     KART ETKİNLİKLERİ
     ============================================= */
  function bindCardEvents(li, listId) {

    // Menü açıkken card-menu dışına tıklanınca sadece menüyü kapat
    li.addEventListener('click', (e) => {
      if (li.classList.contains('menu-open')) {
        if (!e.target.closest('.card-menu')) {
          li.classList.remove('menu-open');
          e.stopPropagation();
        }
      }
    }, true); // capture: diğer eventlerden önce çalışır

    const circleBtn = li.querySelector('.card-circle-btn');
    if (circleBtn) {
      circleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDone(li, listId);
      });
    }
  
    const doneIcon = li.querySelector('.done-icon');
    if (doneIcon) {
      doneIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDone(li, listId);
      });
    }
  
    li.querySelector('.card-name').addEventListener('click', () => {
      openModal(li, listId);
    });
  
    const descBadge = li.querySelector('.badge-desc');
    if (descBadge) {
      descBadge.addEventListener('click', () => openModal(li, listId));
    }

    const renameBtn = li.querySelector('.rename-card');
    if (renameBtn) {
      renameBtn.addEventListener('click', (e) => {
       e.stopPropagation();
        const cardName = li.dataset.name;
       const newName  = prompt('Kart adı:', cardName);
       if (!newName || !newName.trim() || newName.trim() === cardName) return;
       const trimmed  = newName.trim();
        const listId2  = li.closest('.list').dataset.listId;
        const oldKey   = getDescKey(listId2, cardName);
       const newKey   = getDescKey(listId2, trimmed);
        if (state.descriptions[oldKey]) {
        state.descriptions[newKey] = state.descriptions[oldKey];
        delete state.descriptions[oldKey];
         saveDescriptions();
        }
        li.dataset.name = trimmed;
       li.querySelector('.card-name').textContent = trimmed;
      saveBoardState();
      });
   }

    const deleteBtn = li.querySelector('.delete-card');
    if (deleteBtn) {
     deleteBtn.addEventListener('click', (e) => {
       e.stopPropagation();
       const listEl = li.closest('.list');
       li.remove();
       updateListCount(listEl);
       saveBoardState();
      });
    }
  
    li.addEventListener('dragstart', onDragStart);
    li.addEventListener('dragend', onDragEnd);
  }
  
  function toggleDone(li, listId) {
    const isDone   = li.classList.contains('done');
    const cardName = li.dataset.name;
    const descKey  = getDescKey(listId, cardName);
    const hasDesc  = !!state.descriptions[descKey];
  
    li.classList.toggle('done');
  
    const webSVG = createWebSVG();

if (!isDone) {
  li.innerHTML = `
    ${webSVG}
    <div class="card-menu">
      <div class="rename-card">↩</div>
      <div class="delete-card">⊘</div>
    </div>
    <span class="done-icon"></span>
    <span class="card-name">${escHtml(cardName)}</span>
    ${hasDesc ? '<span class="badge-desc" title="Açıklama var">☰</span>' : ''}
  `;
} else {
  li.innerHTML = `
    <div class="card-menu">
      <div class="rename-card">↩</div>
      <div class="delete-card">⊘</div>
    </div>
    <span class="card-circle-btn" title="Tamamlandı olarak işaretle"></span>
    <span class="card-name">${escHtml(cardName)}</span>
    ${hasDesc ? '<span class="badge-desc" title="Açıklama var">☰</span>' : ''}
  `;
}
  
    bindCardEvents(li, listId);
    saveBoardState(); // ← kaydet
  }
  
  /* =============================================
     MODAL
     ============================================= */
  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle   = document.getElementById('modal-title');
  const modalListName = document.getElementById('modal-list-name');
  const modalDesc    = document.getElementById('modal-desc');
  const modalClose   = document.getElementById('modal-close');
  const modalSave    = document.getElementById('modal-save');
  const modalCancel  = document.getElementById('modal-cancel');
  
  function openModal(li, listId) {
    const cardName  = li.dataset.name;
    const listEl    = li.closest('.list');
    const listTitle = listEl.querySelector('.list-title').textContent;
    const descKey   = getDescKey(listId, cardName);
  
    state.modalCard = { li, listId, cardName };
  
    modalTitle.textContent    = cardName;
    modalListName.textContent = listTitle;
    modalDesc.value           = state.descriptions[descKey] || '';
  
    modalOverlay.classList.add('active');
    setTimeout(() => modalDesc.focus(), 80);
  }
  
  function closeModal() {
    modalOverlay.classList.remove('active');
    state.modalCard = null;
  }
  
  function saveModal() {
    if (!state.modalCard) return;
    const { li, listId, cardName } = state.modalCard;
    const descKey = getDescKey(listId, cardName);
    const text    = modalDesc.value.trim();
  
    if (text) {
      state.descriptions[descKey] = text;
    } else {
      delete state.descriptions[descKey];
    }
  
    saveDescriptions();
  
    let badge = li.querySelector('.badge-desc');
    if (text && !badge) {
      badge = document.createElement('span');
      badge.className = 'badge-desc';
      badge.title = 'Açıklama var';
      badge.textContent = '☰';
      badge.addEventListener('click', () => openModal(li, listId));
      li.appendChild(badge);
    } else if (!text && badge) {
      badge.remove();
    }
  
    closeModal();
  }
  
  modalClose.addEventListener('click', closeModal);
  modalCancel.addEventListener('click', closeModal);
  modalSave.addEventListener('click', saveModal);
  
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
      closeModal();
    }
  });
  
  /* =============================================
     KART EKLEME FORMU
     ============================================= */
  function openAddCardForm(listId) {
    // Açık başka input varsa kapat
    document.querySelectorAll('.card-inline-input').forEach(el => {
      const list = el.closest('.list');
      if (list) closeAddCardFormFor(list.dataset.listId);
    });
  
    const listEl = document.querySelector(`.list[data-list-id="${listId}"]`);
    const cardList = listEl.querySelector('.card-list');
    const footer = listEl.querySelector('.list-footer');
    const addBtn = footer.querySelector('.add-card-btn');
  
    // Yeni input kartı oluştur
    const inputCard = document.createElement('li');
    inputCard.className = 'card card-adding';
    inputCard.dataset.listId = listId;
    inputCard.innerHTML = `<textarea class="card-inline-input" placeholder="Bir başlık girin veya bir bağlantı yapıştırın" rows="2"></textarea>`;
    cardList.appendChild(inputCard);
    cardList.scrollTop = cardList.scrollHeight;
  
    // Footer'ı dönüştür
    addBtn.style.display = 'none';
    let actions = footer.querySelector('.list-footer-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'list-footer-actions';
      actions.innerHTML = `
        <button class="footer-save-btn">Kart Ekle</button>
        <button class="footer-cancel-btn">✕</button>
      `;
      footer.appendChild(actions);
    }
    actions.classList.add('visible');
  
    const ta = inputCard.querySelector('textarea');
    setTimeout(() => ta.focus(), 40);
  
    // Kaydet
    actions.querySelector('.footer-save-btn').onclick = () => saveInlineCard(listId);
  
    // İptal
    actions.querySelector('.footer-cancel-btn').onclick = () => closeAddCardFormFor(listId);
  
    // Enter kaydet
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveInlineCard(listId); }
      if (e.key === 'Escape') closeAddCardFormFor(listId);
    });
  }
  
  function saveInlineCard(listId) {
    const listEl = document.querySelector(`.list[data-list-id="${listId}"]`);
    const inputCard = listEl.querySelector('.card.card-adding');
    if (!inputCard) return;
    const name = inputCard.querySelector('textarea').value.trim();
    if (name) {
      const newCard = createCardEl(name, false, listId);
      inputCard.replaceWith(newCard);
      updateListCount(listEl);
      saveBoardState();
    } else {
      inputCard.remove();
    }
    closeAddCardFormFor(listId);
  }
  
  function closeAddCardFormFor(listId) {
    const listEl = document.querySelector(`.list[data-list-id="${listId}"]`);
    if (!listEl) return;
    const inputCard = listEl.querySelector('.card.card-adding');
    if (inputCard) inputCard.remove();
    const footer = listEl.querySelector('.list-footer');
    const addBtn = footer.querySelector('.add-card-btn');
    const actions = footer.querySelector('.list-footer-actions');
    if (addBtn) addBtn.style.display = '';
    if (actions) actions.classList.remove('visible');
  }
  
  // Add card butonlarını bağla
  document.querySelectorAll('.add-card-btn').forEach(btn => {
    btn.addEventListener('click', () => openAddCardForm(btn.dataset.list));
  });
  
  /* =============================================
     LİSTE EKLEME
     ============================================= */
  const addListBtn = document.getElementById('add-list-btn');
  
  addListBtn.addEventListener('click', () => {
    const name = prompt('Yeni liste adı:');
    if (!name || !name.trim()) return;
    createList(name.trim());
  });
  
  function createList(title, listId, targetCol) {
    if (!listId) {
      listId = title.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'') + '-' + Date.now();
    }
    const listEl = document.createElement('div');
    listEl.className = 'list';
    listEl.dataset.listId = listId;
    listEl.setAttribute('draggable', 'false');
    listEl.innerHTML = `
      <div class="list-header">
        <h2 class="list-title">${escHtml(title)}</h2>
        <span class="card-count">0</span>
        <button class="list-menu-btn" title="Menü">⋯</button>
      </div>
      <ul class="card-list" id="list-${listId}"></ul>
      <div class="list-footer">
        <button class="add-card-btn" data-list="${listId}">Kart ekle</button>
      </div>
    `;
    listEl.querySelector('.add-card-btn').addEventListener('click', function() {
      openAddCardForm(listId);
    });
  
    if (targetCol) {
      targetCol.appendChild(listEl);
    } else {
      const col = createColumnEl();
      document.getElementById('board').appendChild(col);
      col.appendChild(listEl);
    }
  
    bindListDropZone(listEl.querySelector('.card-list'));
    updateListCount(listEl);
    
    return listEl;
  }
  
  /* =============================================
     DRAG & DROP (KARTLAR)
     ============================================= */
  function onDragStart(e) {
    state.dragSrc = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.name);
    setTimeout(() => this.classList.add('dragging'), 0);
  }
  
  function onDragEnd() {
    if (state.dragSrc) state.dragSrc.classList.remove('dragging');
    document.querySelectorAll('.card-placeholder').forEach(p => p.remove());
    state.dragSrc = null;
  }
  
  function bindListDropZone(cardListEl) {
    cardListEl.addEventListener('dragover', onDragOver);
    cardListEl.addEventListener('dragleave', onDragLeave);
    cardListEl.addEventListener('drop', onDrop);
  }
  
  function onDragOver(e) {
    if (!state.dragSrc || state.isDraggingList) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  
    const cardList = this;
    const afterEl  = getDragAfterElement(cardList, e.clientY);
  
    let ph = cardList.querySelector('.card-placeholder');
    if (!ph) {
      ph = document.createElement('li');
      ph.className = 'card-placeholder';
    }
  
    if (afterEl == null) {
      cardList.appendChild(ph);
    } else {
      cardList.insertBefore(ph, afterEl);
    }
  }
  
  function onDragLeave(e) {
    if (!this.contains(e.relatedTarget)) {
      const ph = this.querySelector('.card-placeholder');
      if (ph) ph.remove();
    }
  }
  
  function onDrop(e) {
    if (state.isDraggingList) return;
    e.stopPropagation();
    e.preventDefault();
    if (!state.dragSrc) return;
  
    const cardList   = this;
    const ph         = cardList.querySelector('.card-placeholder');
    const srcListEl  = state.dragSrc.closest('.list');
    const destListEl = cardList.closest('.list');
  
    if (ph) {
      cardList.insertBefore(state.dragSrc, ph);
      ph.remove();
    } else {
      cardList.appendChild(state.dragSrc);
    }
  
    updateListCount(srcListEl);
    if (srcListEl !== destListEl) updateListCount(destListEl);
  
    saveBoardState(); // ← kaydet
  }
  
  function getDragAfterElement(container, y) {
    const draggableEls = [...container.querySelectorAll('.card:not(.dragging):not(.card-placeholder)')];
    return draggableEls.reduce((closest, child) => {
      const box    = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    }, { offset: Number.NEGATIVE_INFINITY }).element;
  }
  
  document.querySelectorAll('.card-list').forEach(bindListDropZone);
  
  // Mevcut DOM kartlarını bağla
  document.querySelectorAll('.list').forEach(listEl => {
    const listId = listEl.dataset.listId;
    listEl.querySelectorAll('.card').forEach(card => {
      if (!card.dataset.name) {
        const nameEl = card.querySelector('.card-name');
        if (nameEl) card.dataset.name = nameEl.textContent.trim();
      }
      bindCardEvents(card, listId);
    });
  });
  
  /* =============================================
     LİSTE MENÜSÜ
     ============================================= */
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('list-menu-btn')) {
      const listEl = e.target.closest('.list, .note-list');
      showListMenu(e.target, listEl);
    }
  });
  
  let activeMenu = null;
  
  function showListMenu(btn, listEl) {
    if (activeMenu) {
      activeMenu.remove();
      activeMenu = null;
      return;
    }
  
    const menu = document.createElement('div');
    menu.className = 'list-context-menu';
    menu.style.cssText = `
      position: absolute;
      background: #000;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 6px 0;
      min-width: 120px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      z-index: 300;
      font-size: 13px;
      color: #fff;
    `;
  
    const items = [
      { label: ' Rename', action: () => renameList(listEl) },
      { label: ' Delete',  action: () => deleteList(listEl) },
    ];
  
    items.forEach(({ label, action }) => {
      const item = document.createElement('div');
      item.textContent = label;
      item.style.cssText = `padding: 8px 16px; cursor: pointer; transition: background 0.15s;`;
      item.addEventListener('mouseenter', () => item.style.background = 'rgba(255,255,255,0.07)');
      item.addEventListener('mouseleave', () => item.style.background = '');
      item.addEventListener('click', () => { action(); closeListMenu(); });
      menu.appendChild(item);
    });
  
    const rect = btn.getBoundingClientRect();
    menu.style.top  = (rect.bottom + window.scrollY + 4) + 'px';
    menu.style.left = (rect.left + window.scrollX) + 'px';
  
    document.body.appendChild(menu);
    activeMenu = menu;
  
    setTimeout(() => {
      document.addEventListener('click', closeListMenu, { once: true });
    }, 0);
  }
  
  function closeListMenu() {
    if (activeMenu) {
      activeMenu.remove();
      activeMenu = null;
    }
  }
  
  function renameList(listEl) {
    const titleEl = listEl.querySelector('.list-title');
    const current = titleEl.textContent;
    const newName = prompt('Yeni liste adı:', current);
    if (newName && newName.trim()) {
      titleEl.textContent = newName.trim();
      saveBoardState(); // ← kaydet
    }
  }
  
  function deleteList(listEl) {
    const title = listEl.querySelector('.list-title').textContent;
    if (confirm(`"${title}" listesini silmek istediğinizden emin misiniz?`)) {
      const col = listEl.closest('.column');
      listEl.remove();
      if (col && col.querySelectorAll('.list, .note-list').length === 0) col.remove();
      saveBoardState();
    }
  }
  /* =============================================
     KART SAĞ TIKLAMA → SİL
     ============================================= */
  /* =============================================
   KART SAĞ TIKLAMA → KART MENÜSÜ
   ============================================= */


document.addEventListener('click', (e) => {
  if (!e.target.closest('.card')) {
    document.querySelectorAll('.card.menu-open').forEach(c => c.classList.remove('menu-open'));
  }
});
  
  /* =============================================
     SAYAÇ
     ============================================= */
  function refreshAllCounts() {
    document.querySelectorAll('.list').forEach(listEl => updateListCount(listEl));
  }
  
  
  
  /* =============================================
     NOT ALANI — KAYIT
     ============================================= */
  (function () {
    const noteInput = document.querySelector('.input-note input');
    if (!noteInput) return;
  
    // Kayıtlı notu yükle
    const savedNote = localStorage.getItem('kb-note');
    if (savedNote) noteInput.value = savedNote;
  
    // Her değişiklikte kaydet
    noteInput.addEventListener('input', () => {
      localStorage.setItem('kb-note', noteInput.value);
    });
  })();
  
  /* =============================================
     BOARD DURUMU YÜKLEME (sayfa açılışında)
     ============================================= */
 /* =============================================
   LİSTE & KOLON SÜRÜKLEME
   ============================================= */
   (function() {
    const board = document.getElementById('board');
  
    let draggedList = null;
    let draggedCol  = null;
    let colPh       = null;   // yatay: kolon placeholder
    let listPh      = null;   // dikey: orijinal alanı tutar (HİÇ silinmez moveV'de)
    let dropLine    = null;   // dikey: mavi ekleme çizgisi
    let colDropPh   = null;   // dikey: yeni kolon placeholder
    let dropTarget  = null;   // { col, beforeEl }
  
    let mode = null, active = false;
    let startX = 0, startY = 0;
    let listOffX = 0, listOffY = 0;
    let colOffX  = 0, colOffY  = 0;
  
    board.addEventListener('mousedown', (e) => {
      if (!e.target.closest('.list-header')) return;
      if (e.target.closest('.card'))   return;
      if (e.target.closest('button')) return;
      const list = e.target.closest('.list, .note-list');
      if (!list) return;
      e.preventDefault();
  
      draggedList = list;
      draggedCol  = list.closest('.column');
      startX = e.clientX; startY = e.clientY;
  
      const lr = list.getBoundingClientRect();
      const cr = draggedCol.getBoundingClientRect();
      listOffX = e.clientX - lr.left; listOffY = e.clientY - lr.top;
      colOffX  = e.clientX - cr.left; colOffY  = e.clientY - cr.top;
      active = false; mode = null;
    });
  
    document.addEventListener('mousemove', (e) => {
      if (!draggedList) return;
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (!mode) {
        if (dx < 6 && dy < 6) return;
        mode   = dx >= dy ? 'horizontal' : 'vertical';
        active = true;
        state.isDraggingList = true;
        document.body.style.userSelect = 'none';
        document.body.style.cursor     = 'grabbing';
        initDrag();
      }
      mode === 'horizontal' ? moveH(e) : moveV(e);
    });
  
    function initDrag() {
      if (mode === 'horizontal') {
        const cr = draggedCol.getBoundingClientRect();
        colPh = document.createElement('div');
        colPh.style.cssText = `width:${cr.width}px;min-height:${cr.height}px;flex-shrink:0;background:rgba(255,255,255,0.02);border:1px solid transparent;border-radius:12px;`;
        board.insertBefore(colPh, draggedCol);
        draggedCol.style.cssText = `position:absolute;z-index:500;width:${cr.width}px;top:${cr.top}px;left:${cr.left}px;margin:0;pointer-events:none;opacity:0.85;box-shadow:0 12px 40px rgba(0,0,0,0.7);transition:none;transform:rotate(3deg);`;
      } else {
        const lr = draggedList.getBoundingClientRect();
        listPh = document.createElement('div');
        listPh.style.cssText = `width:${lr.width}px;height:${lr.height}px;flex-shrink:0;background:rgba(255,255,255,0.03);border:1px solid transparent;border-radius:12px;`;
        draggedCol.insertBefore(listPh, draggedList);
        draggedList.style.cssText = `position:absolute;z-index:500;width:${lr.width}px;top:${lr.top}px;left:${lr.left}px;margin:0;pointer-events:none;opacity:0.85;box-shadow:0 12px 40px rgba(0,0,0,0.7);transition:none;transform:rotate(3deg);`;
      }
    }
  
    function moveH(e) {
      draggedCol.style.left = (e.clientX - colOffX) + 'px';
      draggedCol.style.top  = (e.clientY - colOffY) + 'px';
      const cols = [...board.querySelectorAll('.column')].filter(c => c !== draggedCol);
      const wrapper = board.querySelector('.add-list-btn-wrapper');
      let placed = false;
      for (const col of cols) {
        const r = col.getBoundingClientRect();
        if (e.clientX < r.left + r.width / 2) { board.insertBefore(colPh, col); placed = true; break; }
      }
      if (!placed) board.appendChild(colPh);
    }
  
    function moveV(e) {
      draggedList.style.left = (e.clientX - listOffX) + 'px';
      draggedList.style.top  = (e.clientY - listOffY) + 'px';
  
      // Sadece dropLine ve colDropPh temizlenir, listPh ASLA dokunulmaz
      if (dropLine  && dropLine.parentNode)  dropLine.remove();
      if (colDropPh && colDropPh.parentNode) colDropPh.remove();
      dropLine = null; colDropPh = null; dropTarget = null;
  
      // Cursörün üzerinde olduğu kolonu bul
      const allCols = [...board.querySelectorAll('.column')];
      let overCol = null;
      for (const col of allCols) {
        const r = col.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right) { overCol = col; break; }
      }
  
      if (overCol) {
        // Kolon içinde ekleme noktası bul
        const listsInCol = [...overCol.querySelectorAll('.list, .note-list')].filter(l => l !== draggedList);
        let beforeEl = null;
        for (const list of listsInCol) {
          const r = list.getBoundingClientRect();
          if (e.clientY < r.top + r.height / 2) { beforeEl = list; break; }
        }
        dropTarget = { col: overCol, beforeEl };
  
        dropLine = document.createElement('div');
        dropLine.style.cssText = '';
        if (beforeEl) overCol.insertBefore(dropLine, beforeEl);
        else overCol.appendChild(dropLine);
  
      } else {
        // Kolonlar arası boşluk veya dışı → yeni kolon placeholder
        colDropPh = document.createElement('div');
        colDropPh.style.cssText = `width:272px;min-height:60px;flex-shrink:0;background:rgba(255,255,255,0.03);border:1px solid transparent;border-radius:12px;align-self:flex-start;`;
        const wrapper = board.querySelector('.add-list-btn-wrapper');
        let placed = false;
        for (const col of allCols) {
          const r = col.getBoundingClientRect();
          if (e.clientX < r.left + r.width / 2) { board.insertBefore(colDropPh, col); placed = true; break; }
        }
        if (!placed) board.appendChild(colDropPh);
      }
    }
  
    document.addEventListener('mouseup', () => {
      if (!draggedList || !active) { cleanup(); return; }
  
      if (mode === 'horizontal') {
        if (colPh && colPh.parentNode) { board.insertBefore(draggedCol, colPh); colPh.remove(); }
        draggedCol.style.cssText = '';
      } else {
        draggedList.style.cssText = '';
  
        if (dropTarget) {
          const { col, beforeEl } = dropTarget;
          if (beforeEl && beforeEl.parentNode === col) col.insertBefore(draggedList, beforeEl);
          else col.appendChild(draggedList);
        } else if (colDropPh && colDropPh.parentNode) {
          const newCol = createColumnEl();
          board.insertBefore(newCol, colDropPh);
          newCol.appendChild(draggedList);
        } else {
          // Orijinal yere geri dön
          if (listPh && listPh.parentNode) listPh.parentNode.insertBefore(draggedList, listPh);
          else draggedCol.appendChild(draggedList);
        }
  
        // Boş kolonları sil
        board.querySelectorAll('.column').forEach(col => {
          if (col.querySelectorAll('.list, .note-list').length === 0) col.remove();
        });
      }
  
      saveBoardState();
      cleanup();
    });
  
    function cleanup() {
      if (colPh    && colPh.parentNode)    colPh.remove();
      if (listPh   && listPh.parentNode)   listPh.remove();
      if (dropLine && dropLine.parentNode) dropLine.remove();
      if (colDropPh && colDropPh.parentNode) colDropPh.remove();
      if (draggedCol)  draggedCol.style.cssText  = '';
      if (draggedList) draggedList.style.cssText = '';
      document.body.style.userSelect = '';
      document.body.style.cursor     = '';
      draggedList = null; draggedCol = null;
      colPh = null; listPh = null; dropLine = null; colDropPh = null;
      dropTarget = null; mode = null; active = false;
      state.isDraggingList = false;
    }
  
    window.addEventListener('blur', cleanup);
  })();

/* =============================================
   BOARD DURUMU YÜKLEME
   ============================================= */
   (function loadBoardState() {
    const board   = document.getElementById('board');
    const saved   = localStorage.getItem('kb-board');
  
    if (!saved) {
      [...board.children].filter(el => el.classList.contains('list')).forEach(listEl => {
        const col = createColumnEl();
        board.insertBefore(col, listEl);
        col.appendChild(listEl);
        bindListDropZone(listEl.querySelector('.card-list'));
      });
      refreshAllCounts();
      saveDescriptions();
      return;
    }
  
    let data;
    try { data = JSON.parse(saved); } catch(e) { refreshAllCounts(); saveDescriptions(); return; }
  
    if (data.length > 0 && !data[0].lists && !data[0].items) {
      data = data.map(list => ({ columnId: 'col-' + list.listId, items: [{ type: 'list', ...list }] }));
    }
  
    [...board.children].filter(el => el.classList.contains('list') || el.classList.contains('column')).forEach(el => el.remove());
  
    data.forEach(({ columnId, lists, items }) => {
      const col = createColumnEl(columnId);
      board.appendChild(col);
  
      // eski format (lists) veya yeni format (items) ikisini de destekle
      const entries = items || (lists || []).map(l => ({ type: 'list', ...l }));
  
      entries.forEach(item => {
        if (!item.type || item.type === 'list') {
          const listEl = createList(item.title, item.listId, col);
          (item.cards || []).forEach(({ name, isDone }) => {
            listEl.querySelector('.card-list').appendChild(createCardEl(name, isDone, item.listId));
          });
          updateListCount(listEl);
        } else if (item.type === 'note') {
          createNoteList(item.title, item.noteId, item.content || '', col);
        }
      });
    });
  
    refreshAllCounts();
    saveDescriptions();
  })();


/* NOTE LIST */
document.getElementById('add-note-btn').addEventListener('click', () => {
  const title = prompt('Not başlığı:');
  if (!title || !title.trim()) return;
  createNoteList(title.trim());
});

function createNoteList(title, noteId, content = '', targetCol) {
  if (!noteId) noteId = 'note-' + Date.now();

  const noteEl = document.createElement('div');
  noteEl.className = 'note-list';
  noteEl.dataset.noteId = noteId;
  noteEl.innerHTML = `
    <div class="list-header">
      <h2 class="list-title">${escHtml(title)}</h2>
      <button class="list-menu-btn" title="Menü">⋯</button>
    </div>
    <textarea placeholder="Notes"></textarea>
  `;
  noteEl.querySelector('textarea').value = content; // escHtml yok, direkt value
  noteEl.querySelector('textarea').addEventListener('input', saveBoardState);

  if (targetCol) {
    targetCol.appendChild(noteEl);
  } else {
    const col = createColumnEl();
    document.getElementById('board').appendChild(col);
    col.appendChild(noteEl);
  }

  saveBoardState();
  return noteEl;
}










document.getElementById('board').addEventListener('wheel', (e) => {
  if (e.deltaY === 0) return;
  e.preventDefault();
  board.scrollLeft += e.deltaY;
}, { passive: false });










const board = document.getElementById('board');
let isDown = false;
let startX, startY;        // ← startY ekle
let scrollLeft, scrollTop; // ← scrollTop ekle

board.addEventListener('mousedown', (e) => {
  if (e.target.closest('.list-header') || e.target.closest('.card')) return;
  isDown = true;
  startX  = e.pageX - board.offsetLeft;
  startY  = e.pageY - board.offsetTop;  // ← ekle
  scrollLeft = board.scrollLeft;
  scrollTop  = board.scrollTop;         // ← ekle
  board.style.cursor = 'grabbing';
});

document.addEventListener('mouseup', () => {
  isDown = false;
  board.style.cursor = '';
});

board.addEventListener('mousemove', (e) => {
  if (!isDown) return;
  e.preventDefault();
  const x = e.pageX - board.offsetLeft;
  const y = e.pageY - board.offsetTop;   // ← ekle
  const walkX = x - startX;
  const walkY = y - startY;              // ← ekle
  board.scrollLeft = scrollLeft - walkX;
  board.scrollTop  = scrollTop  - walkY; // ← ekle
});


(function () {
  const menu = document.createElement('div');
menu.id = 'board-context-menu';
menu.innerHTML = `
  <div id="ctx-add-list">Add List</div>
  <div id="ctx-add-note">Add Note</div>
  <div id="ctx-remove-bg">Remove</div>
`;
  menu.style.display = 'none';
  document.body.appendChild(menu);

  function closeMenu() { menu.style.display = 'none'; }

  document.getElementById('board').addEventListener('contextmenu', (e) => {
    if (e.target.closest('.card') || e.target.closest('.list-header')) return;
    e.preventDefault();
    menu.style.display = 'block';
    menu.style.left = e.clientX + 'px';
    menu.style.top  = e.clientY + 'px';
  });

  document.getElementById('ctx-add-list').addEventListener('click', () => {
    closeMenu();
    document.getElementById('add-list-btn').click();
  });

  document.getElementById('ctx-add-note').addEventListener('click', () => {
    closeMenu();
    document.getElementById('add-note-btn').click();
  });

  document.getElementById('ctx-remove-bg').addEventListener('click', () => {
    closeMenu();
    const board = document.getElementById('board');
    board.style.backgroundImage = '';
    localStorage.removeItem('kb-background');
  });

  document.addEventListener('click',       closeMenu);
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('#board-context-menu')) closeMenu();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
})();



(function () {
  // Backdrop
  const backdrop = document.createElement('div');
  backdrop.id = 'card-editor-backdrop';
  document.body.appendChild(backdrop);

  // Inline editor
  const editor = document.createElement('div');
  editor.id = 'card-inline-editor';
  editor.innerHTML = `
    <textarea id="card-inline-textarea" rows="3"></textarea>
    <div id="card-inline-editor-actions">
      <button id="card-inline-save">Kaydet</button>
    </div>
  `;
  document.body.appendChild(editor);

  // Side panel
  const side = document.createElement('div');
  side.id = 'card-inline-side';
  side.innerHTML = `
    <button id="card-inline-delete">Delete List</button>
  `;
  document.body.appendChild(side);

  let activeCard = null;

  function openCardEditor(card, rect) {
    activeCard = card;

    const ta = document.getElementById('card-inline-textarea');
    ta.value = card.dataset.name || card.querySelector('.card-name').textContent.trim();

    // Editor konumu — kartın tam üstünde
    editor.style.display = 'flex';
    editor.style.width   = rect.width + 'px';
    editor.style.left    = rect.left + 'px';
    editor.style.top     = rect.top + 'px';

    // Textarea yüksekliğini içeriğe göre ayarla
    ta.style.height = 'auto';
    ta.style.height = Math.max(rect.height, ta.scrollHeight) + 'px';

    // Sağ panel — editor'ın sağına hizala
    side.style.display = 'flex';
    side.style.left    = (rect.left + rect.width + 8) + 'px';
    side.style.top     = rect.top + 'px';

    backdrop.style.display = 'block';

    ta.focus();
    ta.select();
  }

  function closeCardEditor() {
    editor.style.display  = 'none';
    side.style.display    = 'none';
    backdrop.style.display = 'none';
    activeCard = null;
  }

  function saveCardEditor() {
    if (!activeCard) return;
    const ta      = document.getElementById('card-inline-textarea');
    const newName = ta.value.trim();
    if (!newName) { closeCardEditor(); return; }

    const listEl  = activeCard.closest('.list');
    const listId  = listEl?.dataset.listId;
    const oldName = activeCard.dataset.name;

    // Açıklama anahtarını güncelle
    if (listId && oldName !== newName) {
      const oldKey = getDescKey(listId, oldName);
      const newKey = getDescKey(listId, newName);
      if (state.descriptions[oldKey]) {
        state.descriptions[newKey] = state.descriptions[oldKey];
        delete state.descriptions[oldKey];
        saveDescriptions();
      }
    }

    activeCard.dataset.name = newName;
    const nameEl = activeCard.querySelector('.card-name');
    if (nameEl) nameEl.textContent = newName;

    saveBoardState();
    closeCardEditor();
  }

  // Right-click → inline editor aç
  document.getElementById('board').addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    e.preventDefault();
    const rect = card.getBoundingClientRect();
    openCardEditor(card, rect);
  });

  document.getElementById('card-inline-save').addEventListener('click', saveCardEditor);

  document.getElementById('card-inline-delete').addEventListener('click', () => {
    if (!activeCard) return;
    const listEl = activeCard.closest('.list');
    activeCard.remove();
    if (listEl) updateListCount(listEl);
    saveBoardState();
    closeCardEditor();
  });

  // Textarea Enter → kaydet
  document.getElementById('card-inline-textarea').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveCardEditor(); }
    if (e.key === 'Escape') closeCardEditor();
  });

  // Backdrop tıklama → kaydet (Trello davranışı)
  backdrop.addEventListener('click', saveCardEditor);
})();

/* =============================================
   ARKA PLAN RESİM — SÜRÜKLE & BIRAK
   ============================================= */







   (function () {
    const board = document.getElementById('board');
  
    // Kayıtlı arka planı yükle
    const savedBg = localStorage.getItem('kb-background');
    if (savedBg) board.style.backgroundImage = `url(${savedBg})`;
  
    board.addEventListener('dragover', (e) => {
      const items = [...(e.dataTransfer?.items || [])];
      const hasImage = items.some(i => i.kind === 'file' && i.type.startsWith('image/'));
      if (!hasImage) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      board.style.outline = '2px dashed #5b9cf6';
      board.style.outlineOffset = '-3px';
    });
  
    board.addEventListener('dragleave', (e) => {
      if (!board.contains(e.relatedTarget)) {
        board.style.outline = '';
        board.style.outlineOffset = '';
      }
    });
  
    board.addEventListener('drop', (e) => {
      board.style.outline = '';
      board.style.outlineOffset = '';
  
      const file = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith('image/'));
      if (!file) return;
  
      // Kart sürükleme işlemiyse çık
      if (state.dragSrc || state.isDraggingList) return;
  
      e.preventDefault();
      e.stopPropagation();
  
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        board.style.backgroundImage = `url(${dataUrl})`;
        board.style.backgroundSize  = 'cover';
        board.style.backgroundPosition = 'center';
        try {
          localStorage.setItem('kb-background', dataUrl);
        } catch {
          // localStorage doluysa (büyük resimler) sessizce geç
          console.warn('Resim localStorage a sığmadı, oturum için uygulandı.');
        }
      };
      reader.readAsDataURL(file);
    });
  })();


  /* =============================================
   COLLAPSE
   ============================================= */
function addCollapseBtn(listEl) {
  if (listEl.querySelector('.list-collapse-btn')) return;
  const btn = document.createElement('button');
  btn.className = 'list-collapse-btn';
  btn.textContent = '˅';
  btn.title = 'Daralt / Genişlet';
  btn.addEventListener('click', () => {
    const isCollapsed = listEl.querySelector('.card-list').classList.toggle('collapsed');
    btn.textContent = isCollapsed ? '^' : '˅';
  });
  listEl.querySelector('.list-footer').appendChild(btn);
}

document.querySelectorAll('.list').forEach(addCollapseBtn);

/* =============================================
   TEMA DEĞİŞTİRME (DARK / LIGHT MODE)
   ============================================= */
(function () {
  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  if (!themeToggle) return;

  const updateLabel = (isLight) => {
    if (themeLabel) {
      themeLabel.textContent = isLight ? 'Dark' : 'Light';
    }
  };

  // Kayıtlı temayı yükle
  const savedTheme = localStorage.getItem('kb-theme') || 'dark';
  const isLight = savedTheme === 'light';
  if (isLight) {
    document.body.classList.add('light-theme');
  }
  updateLabel(isLight);

  // Tıklanınca değiştir
  themeToggle.addEventListener('click', () => {
    const activeLight = document.body.classList.toggle('light-theme');
    localStorage.setItem('kb-theme', activeLight ? 'light' : 'dark');
    updateLabel(activeLight);
  });
})();