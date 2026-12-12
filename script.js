    const currency = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
    const configReady = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('COLLE_ICI') && !SUPABASE_PUBLISHABLE_KEY.includes('COLLE_ICI');
    const supabaseClient = configReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
    let state = { clients: [], debts: [] };
    let modalMode = 'debt';
    let currentPage = 'dashboard';
    let activeUser = null;
    let loadedUserId = null;

    async function loadCloudData() {
      const [clientsResult, debtsResult, paymentsResult] = await Promise.all([
        supabaseClient.from('clients').select('*').order('created_at', { ascending: false }),
        supabaseClient.from('debts').select('*').order('debt_date', { ascending: false }),
        supabaseClient.from('payments').select('*').order('payment_date', { ascending: false })
      ]);
      const problem = clientsResult.error || debtsResult.error || paymentsResult.error;
      if (problem) throw problem;
      state.clients = clientsResult.data.map((row) => ({ id: row.id, name: row.name, phone: row.phone || '' }));
      state.debts = debtsResult.data.map((row) => ({
        id: row.id, clientId: row.client_id, description: row.description, amount: Number(row.amount), date: row.debt_date,
        payments: paymentsResult.data.filter((payment) => payment.debt_id === row.id).map((payment) => ({ id: payment.id, amount: Number(payment.amount), date: payment.payment_date }))
      }));
      loadedUserId = activeUser.id;
    }
    function showAuthError(message) { const error = document.querySelector('#auth-error'); error.textContent = message; error.classList.remove('hidden'); }
    async function showSignedInApp(user) {
      if (!user) {
        activeUser = null; loadedUserId = null; state = { clients: [], debts: [] };
        document.querySelector('#app-shell').classList.add('hidden');
        document.querySelector('#auth-screen').classList.replace('hidden', 'flex');
        return;
      }
      activeUser = user;
      document.querySelector('#shop-name').textContent = user.user_metadata?.shop_name || 'Mon commerce';
      document.querySelector('#auth-screen').classList.add('hidden');
      document.querySelector('#app-shell').classList.remove('hidden');
      if (loadedUserId === user.id) return;
      try { await loadCloudData(); render(); }
      catch (error) { showToast(`Impossible de charger les données : ${error.message}`); }
    }
    function money(value) { return `${currency.format(value)} FCFA`; }
    function safeText(value) {
      return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
    }
    function dateLabel(value) {
      if (!value) return '—';
      return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
    }
    function clientName(id) { return state.clients.find((client) => client.id === id)?.name || 'Client supprimé'; }
    function remaining(debt) { return Math.max(0, debt.amount - debt.payments.reduce((sum, payment) => sum + payment.amount, 0)); }
    function initials(name) { return name.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase(); }
    function render() {
      const total = state.debts.reduce((sum, debt) => sum + debt.amount, 0);
      const paid = state.debts.reduce((sum, debt) => sum + debt.payments.reduce((sub, payment) => sub + payment.amount, 0), 0);
      const owingClientIds = new Set(state.debts.filter((debt) => remaining(debt) > 0).map((debt) => debt.clientId));
      document.querySelector('#total-debt').textContent = money(total);
      document.querySelector('#total-paid').textContent = money(paid);
      document.querySelector('#total-remaining').textContent = money(total - paid);
      document.querySelector('#client-count').textContent = currency.format(owingClientIds.size);
      if (currentPage === 'clients') { renderClients(); return; }
      document.querySelector('#empty-state p').textContent = 'Aucune dette pour le moment';
      document.querySelector('#empty-state p + p').textContent = 'Ajoute un client puis enregistre sa première dette.';
      document.querySelector('#empty-add').textContent = 'Ajouter une dette';
      document.querySelector('#add-debt').classList.remove('hidden');
      const query = document.querySelector('#search').value.trim().toLocaleLowerCase('fr');
      const debts = [...state.debts].sort((a, b) => b.date.localeCompare(a.date)).filter((debt) => `${clientName(debt.clientId)} ${debt.description}`.toLocaleLowerCase('fr').includes(query));
      document.querySelector('#row-count').textContent = `${debts.length} dette${debts.length > 1 ? 's' : ''}`;
      document.querySelector('#empty-state').classList.toggle('hidden', debts.length > 0);
      document.querySelector('table').classList.toggle('hidden', debts.length === 0);
      document.querySelector('#debt-rows').innerHTML = debts.map((debt) => {
        const balance = remaining(debt);
        const name = clientName(debt.clientId);
        const badge = balance === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700';
        const status = balance === 0 ? 'Réglée' : 'En cours';
        const action = balance === 0 ? '<span class="text-slate-400">—</span>' : `<button data-pay="${safeText(debt.id)}" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:border-emerald-300 hover:text-emerald-700">＋ Paiement</button>`;
        return `<tr class="hover:bg-slate-50/70"><td class="px-5 py-4"><div class="flex items-center gap-3"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">${safeText(initials(name))}</span><span class="font-medium">${safeText(name)}</span></div></td><td class="px-5 py-4 text-slate-600">${safeText(debt.description || 'Achat')}</td><td class="px-5 py-4 text-slate-500">${dateLabel(debt.date)}</td><td class="px-5 py-4 text-right font-medium">${money(debt.amount)}</td><td class="px-5 py-4 text-right font-semibold">${money(balance)}</td><td class="px-5 py-4 text-center"><span class="rounded-full px-2.5 py-1 text-xs font-medium ${badge}">${status}</span></td><td class="px-5 py-4 text-right">${action}</td></tr>`;
      }).join('');
      document.querySelector('#page-title').textContent = document.querySelector('#table-title').textContent === 'Liste des clients' ? 'Clients' : 'Tableau de bord';
      document.querySelectorAll('[data-page]').forEach((button) => {
        const active = (button.dataset.page === 'clients') === (document.querySelector('#table-title').textContent === 'Liste des clients');
        button.className = `nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${active ? 'bg-emerald-50 font-semibold text-emerald-700' : 'font-medium text-slate-600 hover:bg-slate-50'}`;
      });
    }
    function renderClients() {
      const query = document.querySelector('#search').value.trim().toLocaleLowerCase('fr');
      const clients = state.clients.filter((client) => `${client.name} ${client.phone}`.toLocaleLowerCase('fr').includes(query));
      document.querySelector('#table-title').textContent = 'Liste des clients';
      document.querySelector('#page-title').textContent = 'Clients';
      document.querySelector('#add-debt').classList.add('hidden');
      document.querySelector('thead').innerHTML = '<tr><th class="px-5 py-3 font-medium">Client</th><th class="px-5 py-3 font-medium">Téléphone</th><th class="px-5 py-3 font-medium">Dettes</th><th class="px-5 py-3 text-right font-medium">Solde dû</th><th colspan="3"></th></tr>';
      document.querySelector('#debt-rows').innerHTML = clients.map((client) => {
        const clientDebts = state.debts.filter((debt) => debt.clientId === client.id);
        const balance = clientDebts.reduce((sum, debt) => sum + remaining(debt), 0);
        return `<tr><td class="px-5 py-4"><div class="flex items-center gap-3"><span class="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">${safeText(initials(client.name))}</span><span class="font-medium">${safeText(client.name)}</span></div></td><td class="px-5 py-4 text-slate-600">${safeText(client.phone || '—')}</td><td class="px-5 py-4 text-slate-500">${clientDebts.length} dette${clientDebts.length > 1 ? 's' : ''}</td><td class="px-5 py-4 text-right font-semibold">${money(balance)}</td><td colspan="3" class="px-5 py-4 text-right"><button data-client-debt="${safeText(client.id)}" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:text-emerald-700">＋ Dette</button></td></tr>`;
      }).join('');
      document.querySelector('#row-count').textContent = `${clients.length} client${clients.length > 1 ? 's' : ''}`;
      document.querySelector('#empty-state').classList.toggle('hidden', clients.length > 0);
      document.querySelector('#empty-state p').textContent = 'Aucun client pour le moment';
      document.querySelector('#empty-state p + p').textContent = 'Ajoute un client pour commencer à suivre ses achats à crédit.';
      document.querySelector('#empty-add').textContent = 'Ajouter un client';
      document.querySelector('table').classList.toggle('hidden', clients.length === 0);
      document.querySelectorAll('[data-page]').forEach((button) => {
        const active = button.dataset.page === 'clients';
        button.className = `nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${active ? 'bg-emerald-50 font-semibold text-emerald-700' : 'font-medium text-slate-600 hover:bg-slate-50'}`;
      });
    }
    function showToast(message) {
      const toast = document.querySelector('#toast'); toast.textContent = message; toast.classList.remove('hidden');
      window.setTimeout(() => toast.classList.add('hidden'), 2600);
    }
    function openModal(mode, debtId = '') {
      modalMode = mode; document.querySelector('#form-error').classList.add('hidden');
      const isClient = mode === 'client'; const isPayment = mode === 'payment';
      document.querySelector('#modal-title').textContent = isClient ? 'Ajouter un client' : isPayment ? 'Enregistrer un remboursement' : 'Nouvelle dette';
      document.querySelector('#modal-hint').textContent = isClient ? 'Ajoute un client à ton carnet.' : isPayment ? `Montant restant : ${money(remaining(state.debts.find((debt) => debt.id === debtId)))}` : 'Enregistre un crédit accordé à un client.';
      document.querySelector('#client-field').classList.toggle('hidden', isPayment);
      document.querySelector('#phone-field').classList.toggle('hidden', !isClient);
      document.querySelector('#description-field').classList.toggle('hidden', isClient || isPayment);
      document.querySelector('#amount-field').classList.toggle('hidden', isClient);
      document.querySelector('#date-field').classList.toggle('hidden', isPayment);
      document.querySelector('#client-name').required = !isPayment;
      document.querySelector('#entry-date').required = !isPayment && !isClient;
      document.querySelector('#amount-field label').textContent = isPayment ? 'Montant reçu (FCFA)' : 'Montant (FCFA)';
      document.querySelector('#save-button').textContent = isPayment ? 'Enregistrer le paiement' : 'Enregistrer';
      document.querySelector('#entry-form').dataset.debtId = debtId;
      document.querySelector('#entry-form').reset();
      document.querySelector('#entry-date').value = new Date().toISOString().slice(0, 10);
      const amount = document.querySelector('#amount'); amount.max = isPayment ? remaining(state.debts.find((debt) => debt.id === debtId)) : '';
      document.querySelector('#modal').classList.replace('hidden', 'flex');
      (isClient ? document.querySelector('#client-name') : amount).focus();
    }
    function closeModal() { document.querySelector('#modal').classList.replace('flex', 'hidden'); }

    let authMode = 'login';
    document.querySelector('#auth-toggle').addEventListener('click', () => {
      authMode = authMode === 'login' ? 'signup' : 'login';
      document.querySelector('#auth-title').textContent = authMode === 'login' ? 'Connexion à Comptes' : 'Créer un espace gratuit';
      document.querySelector('#auth-description').textContent = authMode === 'login' ? 'Gère les crédits et remboursements de ton commerce.' : 'Crée ton espace de gestion, sans paiement.';
      document.querySelector('#auth-submit').textContent = authMode === 'login' ? 'Se connecter' : 'Créer mon espace';
      document.querySelector('#auth-toggle').textContent = authMode === 'login' ? 'Créer un compte gratuit' : 'J’ai déjà un compte';
      document.querySelector('#business-field').classList.toggle('hidden', authMode !== 'signup');
      document.querySelector('#business-name').required = authMode === 'signup';
      document.querySelector('#auth-error').classList.add('hidden');
    });
    document.querySelector('#auth-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!configReady) return showAuthError('Configure supabase-config.js et exécute schema.sql dans Supabase avant de te connecter.');
      const email = document.querySelector('#auth-email').value.trim();
      const password = document.querySelector('#auth-password').value;
      const result = authMode === 'login'
        ? await supabaseClient.auth.signInWithPassword({ email, password })
        : await supabaseClient.auth.signUp({ email, password, options: { data: { shop_name: document.querySelector('#business-name').value.trim() } } });
      if (result.error) return showAuthError(result.error.message);
      if (authMode === 'signup' && !result.data.session) showAuthError('Ton espace est créé. Confirme ton adresse e-mail, puis connecte-toi.');
    });
    document.querySelector('#sign-out').addEventListener('click', async () => {
      const result = await supabaseClient.auth.signOut();
      if (result.error) showToast(`Déconnexion impossible : ${result.error.message}`);
    });
    if (configReady) {
      supabaseClient.auth.onAuthStateChange((_event, session) => { setTimeout(() => { void showSignedInApp(session?.user || null); }, 0); });
      supabaseClient.auth.getSession().then(({ data, error }) => {
        if (error) showAuthError(error.message);
        void showSignedInApp(data.session?.user || null);
      });
    } else {
      document.querySelector('#auth-screen').classList.replace('hidden', 'flex');
    }

    document.querySelector('#today').textContent = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    document.querySelector('#add-debt').addEventListener('click', () => openModal('debt'));
    document.querySelector('#add-debt-top').addEventListener('click', () => openModal('debt'));
    document.querySelector('#empty-add').addEventListener('click', () => openModal(currentPage === 'clients' ? 'client' : 'debt'));
    document.querySelector('#add-client').addEventListener('click', () => openModal('client'));
    document.querySelector('#close-modal').addEventListener('click', closeModal);
    document.querySelector('#cancel-modal').addEventListener('click', closeModal);
    document.querySelector('#modal').addEventListener('click', (event) => { if (event.target.id === 'modal') closeModal(); });
    document.querySelector('#search').addEventListener('input', () => {
      if (document.querySelector('#table-title').textContent === 'Liste des clients') {
        document.querySelector('[data-page="clients"]').click();
      } else render();
    });
    document.querySelector('#debt-rows').addEventListener('click', (event) => {
      const button = event.target.closest('[data-pay]'); if (button) openModal('payment', button.dataset.pay);
    });
    document.querySelectorAll('[data-page]').forEach((button) => button.addEventListener('click', () => {
      currentPage = button.dataset.page;
      document.querySelector('#table-title').textContent = currentPage === 'clients' ? 'Liste des clients' : 'Dettes récentes';
      render();
    }));
    document.querySelector('#debt-rows').addEventListener('click', (event) => {
      const button = event.target.closest('[data-client-debt]'); if (!button) return;
      const client = state.clients.find((item) => item.id === button.dataset.clientDebt);
      openModal('debt'); document.querySelector('#client-name').value = client?.name || '';
    });
    document.querySelector('#entry-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(document.querySelector('#amount').value);
      if (!Number.isFinite(amount) || amount <= 0) return showFormError('Entre un montant supérieur à zéro.');
      if (modalMode === 'client') {
        const name = document.querySelector('#client-name').value.trim();
        if (!name) return showFormError('Le nom du client est obligatoire.');
        const result = await supabaseClient.from('clients').insert({ user_id: activeUser.id, name, phone: document.querySelector('#client-phone').value.trim() }).select().single();
        if (result.error) return showFormError(`Erreur de sauvegarde : ${result.error.message}`);
        state.clients.unshift({ id: result.data.id, name: result.data.name, phone: result.data.phone || '' });
        closeModal(); render(); showToast('Client ajouté.'); return;
      }
      if (modalMode === 'payment') {
        const debt = state.debts.find((item) => item.id === event.currentTarget.dataset.debtId);
        if (!debt || amount > remaining(debt)) return showFormError('Le paiement dépasse le montant restant.');
        const date = new Date().toISOString().slice(0, 10);
        const result = await supabaseClient.from('payments').insert({ user_id: activeUser.id, debt_id: debt.id, amount, payment_date: date }).select().single();
        if (result.error) return showFormError(`Erreur de sauvegarde : ${result.error.message}`);
        debt.payments.push({ id: result.data.id, amount, date });
        closeModal(); render(); showToast('Remboursement enregistré.'); return;
      }
      const name = document.querySelector('#client-name').value.trim();
      if (!name) return showFormError('Le nom du client est obligatoire.');
      let client = state.clients.find((item) => item.name.toLocaleLowerCase('fr') === name.toLocaleLowerCase('fr'));
      if (!client) {
        const clientResult = await supabaseClient.from('clients').insert({ user_id: activeUser.id, name, phone: '' }).select().single();
        if (clientResult.error) return showFormError(`Erreur lors de la création du client : ${clientResult.error.message}`);
        client = { id: clientResult.data.id, name: clientResult.data.name, phone: '' };
        state.clients.unshift(client);
      }
      const date = document.querySelector('#entry-date').value;
      const debtResult = await supabaseClient.from('debts').insert({ user_id: activeUser.id, client_id: client.id, description: document.querySelector('#description').value.trim() || 'Achat', amount, debt_date: date }).select().single();
      if (debtResult.error) return showFormError(`Erreur de sauvegarde : ${debtResult.error.message}`);
      state.debts.unshift({ id: debtResult.data.id, clientId: client.id, description: debtResult.data.description, amount: Number(debtResult.data.amount), date: debtResult.data.debt_date, payments: [] });
      closeModal(); render(); showToast('Dette enregistrée.');
    });
    function showFormError(message) { const error = document.querySelector('#form-error'); error.textContent = message; error.classList.remove('hidden'); }

  
