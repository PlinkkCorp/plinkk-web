<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	const u = $derived(data.accountUser);
	const pages = $derived(data.pages);
	const connections = $derived(data.connections);
	const stats = $derived(data.stats);

	type TabId = 'profile' | 'security' | 'settings' | 'preferences' | 'developer' | 'subscription' | 'connections';
	let activeTab = $state<TabId>('profile');

	const tabs: { id: TabId; label: string }[] = [
		{ id: 'profile', label: 'Profil' },
		{ id: 'security', label: 'Sécurité' },
		{ id: 'settings', label: 'Paramètres' },
		{ id: 'preferences', label: 'Préférences' },
		{ id: 'developer', label: 'Développeur' },
		{ id: 'subscription', label: 'Abonnement' },
		{ id: 'connections', label: 'Connexions' }
	];

	// Profile edit
	let editProfileOpen = $state(false);
	let editUsername = $state('');
	let savingProfile = $state(false);
	let avatarInput: HTMLInputElement | undefined = $state();
	let uploadingAvatar = $state(false);

	// Privacy per plinkk
	let selectedPrivacyPlinkkId = $state('');
	let plinkkIsPublic = $state(true);
	let plinkkShowEmail = $state(false);
	let loadingPrivacy = $state(false);

	$effect(() => {
		if (!selectedPrivacyPlinkkId && pages.length > 0) {
			selectedPrivacyPlinkkId = pages[0].id;
		}
	});

	$effect(() => {
		if (selectedPrivacyPlinkkId) {
			void loadPrivacyConfig(selectedPrivacyPlinkkId);
		}
	});

	async function loadPrivacyConfig(plinkkId: string) {
		loadingPrivacy = true;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(plinkkId)}/config`);
			if (res.ok) {
				const cfg = await res.json();
				plinkkIsPublic = cfg.isPublic ?? true;
				plinkkShowEmail = Boolean(cfg.settings?.affichageEmail ?? cfg.affichageEmail);
			}
		} catch {
			// Ignore transient error
		} finally {
			loadingPrivacy = false;
		}
	}

	async function togglePlinkkPublic() {
		if (!selectedPrivacyPlinkkId) return;
		const next = !plinkkIsPublic;
		plinkkIsPublic = next;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(selectedPrivacyPlinkkId)}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ isPublic: next })
			});
			if (res.ok) {
				toast.show(next ? 'Page rendue publique' : 'Page rendue privée', 'success');
			} else {
				plinkkIsPublic = !next;
				toast.show('Erreur lors de la mise à jour', 'error');
			}
		} catch {
			plinkkIsPublic = !next;
			toast.show('Erreur réseau', 'error');
		}
	}

	async function togglePlinkkEmail() {
		if (!selectedPrivacyPlinkkId) return;
		const next = !plinkkShowEmail;
		plinkkShowEmail = next;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(selectedPrivacyPlinkkId)}/config/plinkk`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ affichageEmail: next })
			});
			if (res.ok) {
				toast.show('Préférence email mise à jour', 'success');
			} else {
				plinkkShowEmail = !next;
				toast.show('Erreur lors de la mise à jour', 'error');
			}
		} catch {
			plinkkShowEmail = !next;
			toast.show('Erreur réseau', 'error');
		}
	}

	// Avatar upload
	async function handleAvatarChange(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		const fd = new FormData();
		fd.append('avatar', file);
		uploadingAvatar = true;
		try {
			const res = await fetch('/api/me/avatar', { method: 'POST', body: fd });
			if (res.ok) {
				toast.show('Avatar mis à jour', 'success');
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || "Erreur lors de l'envoi", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			uploadingAvatar = false;
			input.value = '';
		}
	}

	async function handleSaveProfile(e: SubmitEvent) {
		e.preventDefault();
		if (!editUsername.trim()) return;
		savingProfile = true;
		try {
			const res = await fetch('/api/me/username', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ userName: editUsername.trim() })
			});
			if (res.ok) {
				toast.show('Nom mis à jour', 'success');
				editProfileOpen = false;
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la mise à jour', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingProfile = false;
		}
	}

	// Email & Password settings
	let emailInput = $state('');
	let emailPassword = $state('');
	let savingEmail = $state(false);
	let resendingVerify = $state(false);

	$effect(() => {
		emailInput = u.email || '';
	});

	async function handleSaveEmail(e: SubmitEvent) {
		e.preventDefault();
		savingEmail = true;
		try {
			const res = await fetch('/api/me/email', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: emailInput.trim(), currentPassword: emailPassword })
			});
			if (res.ok) {
				toast.show('E-mail mis à jour', 'success');
				emailPassword = '';
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || "Erreur lors de la mise à jour de l'e-mail", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingEmail = false;
		}
	}

	async function handleResendVerification() {
		resendingVerify = true;
		try {
			const res = await fetch('/account/verify-email', { method: 'POST' });
			if (res.ok) {
				toast.show('E-mail de vérification envoyé', 'success');
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || "Impossible d'envoyer l'e-mail", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			resendingVerify = false;
		}
	}

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let savingPassword = $state(false);

	async function handleSavePassword(e: SubmitEvent) {
		e.preventDefault();
		if (newPassword.length < 8) {
			toast.show('Le mot de passe doit faire au moins 8 caractères', 'error');
			return;
		}
		if (newPassword !== confirmPassword) {
			toast.show('Les mots de passe ne correspondent pas', 'error');
			return;
		}
		savingPassword = true;
		try {
			const res = await fetch('/api/me/password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ currentPassword, newPassword })
			});
			if (res.ok) {
				toast.show('Mot de passe mis à jour', 'success');
				currentPassword = '';
				newPassword = '';
				confirmPassword = '';
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la mise à jour', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingPassword = false;
		}
	}

	// Preferences
	let showPremiumUi = $state(true);
	$effect(() => {
		showPremiumUi = u.showPremiumUi !== false;
	});

	async function togglePremiumUi() {
		const next = !showPremiumUi;
		showPremiumUi = next;
		try {
			const res = await fetch('/api/me/premium-ui', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ showPremiumUi: next })
			});
			if (res.ok) {
				toast.show('Préférence enregistrée', 'success');
				await invalidateAll();
			} else {
				showPremiumUi = !next;
				toast.show('Erreur lors de la mise à jour', 'error');
			}
		} catch {
			showPremiumUi = !next;
			toast.show('Erreur réseau', 'error');
		}
	}

	// Developer: API Key & Custom Domain
	let apiKey = $state('');
	let regenModalOpen = $state(false);
	let regeneratingKey = $state(false);
	$effect(() => {
		apiKey = u.apiKey || '';
	});

	function copyText(val: string, label = 'Copié') {
		if (!val) return;
		navigator.clipboard
			.writeText(val)
			.then(() => toast.show(label, 'success'))
			.catch(() => toast.show('Erreur copie', 'error'));
	}

	async function regenerateApiKey() {
		regeneratingKey = true;
		try {
			const res = await fetch('/api/me/apikey', { method: 'POST' });
			const d = await res.json().catch(() => ({}));
			if (res.ok && d.apiKey) {
				apiKey = d.apiKey;
				regenModalOpen = false;
				toast.show('Nouvelle clé API générée', 'success');
			} else {
				toast.show(d.error || 'Erreur lors de la génération', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			regeneratingKey = false;
		}
	}

	let domainPlinkkId = $state('');
	let domainHostname = $state('');
	let domainTxt = $state('');
	let domainCname = $state('');
	let showDnsHints = $state(false);
	let savingDomain = $state(false);

	$effect(() => {
		if (!domainPlinkkId && pages.length > 0) {
			domainPlinkkId = pages[0].id;
		}
	});

	async function saveDomain() {
		const host = domainHostname.trim();
		if (!host) {
			toast.show('Entre un nom de domaine', 'error');
			return;
		}
		savingDomain = true;
		try {
			const res = await fetch('/api/me/host', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ hostname: host, plinkkId: domainPlinkkId })
			});
			const j = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.show(j.error || 'Erreur lors de la configuration du domaine', 'error');
				return;
			}
			if (j.token || j.verified === false) {
				showDnsHints = true;
				domainTxt = `_plinkk-verification.${host} IN TXT "plinkk-verify=${j.token || 'TOKEN'}"`;
				domainCname = `${host} CNAME page.plinkk.fr`;
				toast.show('Ajoute les enregistrements DNS puis clique sur Vérifier', 'success');
			} else {
				toast.show('Domaine enregistré', 'success');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingDomain = false;
		}
	}

	async function verifyDomain() {
		savingDomain = true;
		try {
			const res = await fetch('/api/me/host/verify', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ plinkkId: domainPlinkkId })
			});
			const j = await res.json().catch(() => ({}));
			if (j.verified) {
				toast.show('Domaine vérifié ✓', 'success');
			} else {
				toast.show('TXT non détecté, réessaye dans quelques minutes', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingDomain = false;
		}
	}

	async function deleteDomain() {
		savingDomain = true;
		try {
			const res = await fetch('/api/me/host', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ plinkkId: domainPlinkkId })
			});
			const j = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.show(j.error || 'Suppression impossible', 'error');
				return;
			}
			showDnsHints = false;
			domainHostname = '';
			toast.show('Domaine désactivé', 'success');
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			savingDomain = false;
		}
	}

	// 2FA Modals
	let enable2faOpen = $state(false);
	let twoFactorQr = $state('');
	let twoFactorOtpauth = $state('');
	let twoFactorOtp = $state('');
	let twoFactorBusy = $state(false);

	let disable2faOpen = $state(false);
	let disable2faOtp = $state('');
	let disable2faError = $state<string | null>(null);

	async function startEnable2fa() {
		twoFactorBusy = true;
		try {
			const res = await fetch('/api/me/2fa', { method: 'POST' });
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				twoFactorQr = d.qrCodeDataUrl || d.qr || d.qrCode || '';
				twoFactorOtpauth = d.otpauthUrl || d.otpauth || '';
				twoFactorOtp = '';
				enable2faOpen = true;
			} else {
				toast.show(d.error || "Impossible d'initialiser la 2FA", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			twoFactorBusy = false;
		}
	}

	async function confirmEnable2fa(e: SubmitEvent) {
		e.preventDefault();
		twoFactorBusy = true;
		try {
			const res = await fetch('/api/me/2fa/confirm', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ otp: twoFactorOtp.trim() })
			});
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.show('Authentification à deux facteurs activée', 'success');
				enable2faOpen = false;
				await invalidateAll();
			} else {
				toast.show(d.error || 'Code OTP invalide', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			twoFactorBusy = false;
		}
	}

	async function confirmDisable2fa(e: SubmitEvent) {
		e.preventDefault();
		twoFactorBusy = true;
		disable2faError = null;
		try {
			const res = await fetch('/api/me/2fa', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ otp: disable2faOtp.trim() })
			});
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.show('2FA désactivée', 'success');
				disable2faOpen = false;
				await invalidateAll();
			} else {
				disable2faError = d.error || 'Code OTP invalide';
			}
		} catch {
			disable2faError = 'Erreur réseau';
		} finally {
			twoFactorBusy = false;
		}
	}

	// Delete account modal
	let deleteModalOpen = $state(false);
	let deletePassword = $state('');
	let deleteOtp = $state('');
	let deleteError = $state<string | null>(null);
	let deletingAccount = $state(false);

	async function handleDeleteAccount(e: SubmitEvent) {
		e.preventDefault();
		deletingAccount = true;
		deleteError = null;
		try {
			const res = await fetch('/api/me/delete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ password: deletePassword, otp: deleteOtp })
			});
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				window.location.href = '/login';
			} else {
				deleteError = d.error || 'Impossible de supprimer le compte';
			}
		} catch {
			deleteError = 'Erreur réseau';
		} finally {
			deletingAccount = false;
		}
	}

	// Subscription cancel
	let cancelSubModalOpen = $state(false);
	let cancellingSub = $state(false);

	async function handleCancelSubscription() {
		cancellingSub = true;
		try {
			const res = await fetch('/api/stripe/cancel-subscription', { method: 'POST' });
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.show('Abonnement annulé', 'success');
				cancelSubModalOpen = false;
				await invalidateAll();
			} else {
				toast.show(d.error || "Erreur lors de l'annulation", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			cancellingSub = false;
		}
	}

	// Connections unlink
	let unlinkingProvider = $state<string | null>(null);
	async function unlinkProvider(provider: string) {
		unlinkingProvider = provider;
		try {
			const res = await fetch('/account/connections/unlink', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ provider })
			});
			const d = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.show(`${provider} délié`, 'success');
				await invalidateAll();
			} else {
				toast.show(d.message || d.error || 'Impossible de délier', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			unlinkingProvider = null;
		}
	}
</script>

<svelte:head>
	<title>Mon Compte — Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader title="Mon Compte" subtitle="Gérez votre profil, sécurité, préférences et intégrations." />

	<!-- Tabs Navigation (horizontally scrollable on mobile) -->
	<div class="bg-slate-900/70 border border-slate-800 rounded-2xl p-1.5 overflow-x-auto no-scrollbar">
		<div class="flex items-center gap-1 min-w-max">
			{#each tabs as tab (tab.id)}
				<button
					type="button"
					onclick={() => (activeTab = tab.id)}
					class="px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap {activeTab === tab.id
						? 'bg-violet-600 text-white shadow-lg shadow-violet-900/20'
						: 'text-slate-400 hover:text-white hover:bg-slate-800/60'}"
				>
					{tab.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Tab: Profile -->
	{#if activeTab === 'profile'}
		<div class="space-y-6">
			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
				<div class="flex items-center gap-5 min-w-0">
					<div class="relative shrink-0">
						<div class="h-20 w-20">
							<Avatar user={u} />
						</div>
						<input
							bind:this={avatarInput}
							type="file"
							accept="image/*"
							class="hidden"
							onchange={handleAvatarChange}
						/>
						<button
							type="button"
							disabled={uploadingAvatar}
							onclick={() => avatarInput?.click()}
							class="mt-2 w-full text-xs font-medium text-violet-400 hover:text-violet-300 transition-colors disabled:opacity-50"
						>
							{uploadingAvatar ? 'Envoi...' : 'Changer'}
						</button>
					</div>

					<div class="min-w-0">
						<h2 class="text-xl sm:text-2xl font-bold text-white truncate">{u.userName}</h2>
						<p class="text-sm text-slate-400 truncate">{u.email}</p>
						<div class="mt-2 flex flex-wrap items-center gap-2">
							{#if u.emailVerified}
								<span class="px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
									E-mail vérifié
								</span>
							{:else}
								<span class="px-2.5 py-0.5 rounded-full text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20">
									E-mail non vérifié
								</span>
							{/if}
							{#if u.isPremium}
								<span class="px-2.5 py-0.5 rounded-full text-xs bg-violet-500/10 text-violet-300 border border-violet-500/20">
									Premium
								</span>
							{/if}
						</div>
					</div>
				</div>

				<button
					type="button"
					onclick={() => {
						editUsername = u.userName || '';
						editProfileOpen = true;
					}}
					class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium border border-slate-700 transition-colors shrink-0"
				>
					Modifier le nom
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
				<StatCard label="Rang créateur" value="#{stats.rank}" subtext="Parmi tous les utilisateurs" />
				<StatCard label="Vues totales" value={stats.totalViews} subtext="Sur toutes vos pages" />
				<StatCard label="Clics sur liens" value={stats.totalLinkClicks} subtext="CTR global : {stats.ctr}%" />
				<StatCard label="Clics redirections" value={stats.totalRedirectClicks} />
				<StatCard label="Pages Plinkk" value={pages.length} />
				<StatCard label="Sessions actives" value={stats.sessionCount} />
			</div>
		</div>

	<!-- Tab: Security -->
	{:else if activeTab === 'security'}
		<div class="space-y-6">
			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h3 class="text-lg font-bold text-white">Confidentialité par page</h3>
						<p class="text-sm text-slate-400">Contrôlez la visibilité de vos Plinkks.</p>
					</div>
					{#if pages.length > 0}
						<select
							bind:value={selectedPrivacyPlinkkId}
							class="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
						>
							{#each pages as p (p.id)}
								<option value={p.id}>{p.name || p.slug} ({p.slug})</option>
							{/each}
						</select>
					{/if}
				</div>

				{#if pages.length === 0}
					<p class="text-sm text-slate-500">Aucune page Plinkk disponible.</p>
				{:else}
					<div class="space-y-3 {loadingPrivacy ? 'opacity-60 pointer-events-none' : ''}">
						<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
							<div>
								<p class="text-sm font-medium text-white">Page publique</p>
								<p class="text-xs text-slate-400">Autoriser l'accès public à cette page Plinkk.</p>
							</div>
							<input type="checkbox" checked={plinkkIsPublic} onchange={togglePlinkkPublic} class="w-5 h-5 accent-violet-600" />
						</label>

						<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
							<div>
								<p class="text-sm font-medium text-white">Afficher l'e-mail sur la page</p>
								<p class="text-xs text-slate-400">Rendre votre adresse publique visible aux visiteurs.</p>
							</div>
							<input type="checkbox" checked={plinkkShowEmail} onchange={togglePlinkkEmail} class="w-5 h-5 accent-violet-600" />
						</label>
					</div>
				{/if}
			</div>

			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div>
					<h3 class="text-lg font-bold text-white">Double authentification (2FA)</h3>
					<p class="text-sm text-slate-400">
						{u.twoFactorEnabled ? 'La protection par application TOTP est activée.' : 'Ajoutez une couche de sécurité avec une application TOTP.'}
					</p>
				</div>
				{#if u.twoFactorEnabled}
					<button
						type="button"
						onclick={() => {
							disable2faOtp = '';
							disable2faError = null;
							disable2faOpen = true;
						}}
						class="px-4 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-sm font-medium transition-colors shrink-0"
					>
						Désactiver la 2FA
					</button>
				{:else}
					<button
						type="button"
						disabled={twoFactorBusy}
						onclick={startEnable2fa}
						class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors shrink-0 disabled:opacity-50"
					>
						Activer la 2FA
					</button>
				{/if}
			</div>

			<div class="bg-slate-900 border border-rose-500/30 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div>
					<h3 class="text-lg font-bold text-rose-400">Zone dangereuse</h3>
					<p class="text-sm text-slate-400">Supprimer définitivement votre compte et toutes vos pages.</p>
				</div>
				<button
					type="button"
					onclick={() => {
						deletePassword = '';
						deleteOtp = '';
						deleteError = null;
						deleteModalOpen = true;
					}}
					class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors shrink-0"
				>
					Supprimer mon compte
				</button>
			</div>
		</div>

	<!-- Tab: Settings -->
	{:else if activeTab === 'settings'}
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<form onsubmit={handleSaveEmail} class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
				<div class="flex items-center justify-between gap-2">
					<h3 class="text-lg font-bold text-white">Adresse e-mail</h3>
					{#if !u.emailVerified}
						<button
							type="button"
							disabled={resendingVerify}
							onclick={handleResendVerification}
							class="text-xs font-medium text-violet-400 hover:text-violet-300 underline disabled:opacity-50"
						>
							{resendingVerify ? 'Envoi...' : 'Renvoyer la vérification'}
						</button>
					{/if}
				</div>
				<div>
					<label for="acc-email" class="block text-sm text-slate-400 mb-1.5">Nouvel e-mail</label>
					<input
						id="acc-email"
						type="email"
						bind:value={emailInput}
						required
						class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
					/>
				</div>
				{#if u.hasPassword}
					<div>
						<label for="acc-email-pwd" class="block text-sm text-slate-400 mb-1.5">Mot de passe actuel</label>
						<input
							id="acc-email-pwd"
							type="password"
							bind:value={emailPassword}
							required
							class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
						/>
					</div>
				{/if}
				<button
					type="submit"
					disabled={savingEmail}
					class="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
				>
					{savingEmail ? 'Enregistrement...' : "Mettre à jour l'e-mail"}
				</button>
			</form>

			<form onsubmit={handleSavePassword} class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
				<h3 class="text-lg font-bold text-white">{u.hasPassword ? 'Changer le mot de passe' : 'Définir un mot de passe'}</h3>
				{#if u.hasPassword}
					<div>
						<label for="acc-cur-pwd" class="block text-sm text-slate-400 mb-1.5">Mot de passe actuel</label>
						<input
							id="acc-cur-pwd"
							type="password"
							bind:value={currentPassword}
							required
							class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
						/>
					</div>
				{/if}
				<div>
					<label for="acc-new-pwd" class="block text-sm text-slate-400 mb-1.5">Nouveau mot de passe</label>
					<input
						id="acc-new-pwd"
						type="password"
						bind:value={newPassword}
						required
						minlength="8"
						class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
					/>
				</div>
				<div>
					<label for="acc-conf-pwd" class="block text-sm text-slate-400 mb-1.5">Confirmer</label>
					<input
						id="acc-conf-pwd"
						type="password"
						bind:value={confirmPassword}
						required
						minlength="8"
						class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
					/>
				</div>
				<button
					type="submit"
					disabled={savingPassword}
					class="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
				>
					{savingPassword ? 'Enregistrement...' : 'Enregistrer'}
				</button>
			</form>
		</div>

	<!-- Tab: Preferences -->
	{:else if activeTab === 'preferences'}
		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
			<h3 class="text-lg font-bold text-white">Interface</h3>
			<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
				<div>
					<p class="text-sm font-medium text-white">Afficher les badges Premium</p>
					<p class="text-xs text-slate-400">Affiche les indications visuelles Premium dans votre tableau de bord.</p>
				</div>
				<input type="checkbox" checked={showPremiumUi} onchange={togglePremiumUi} class="w-5 h-5 accent-violet-600" />
			</label>
		</div>

	<!-- Tab: Developer -->
	{:else if activeTab === 'developer'}
		<div class="space-y-6">
			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
				<h3 class="text-lg font-bold text-white">Clé API</h3>
				<div class="flex flex-col sm:flex-row gap-3">
					<input
						type="text"
						readonly
						value={apiKey || 'Aucune clé générée'}
						class="flex-1 min-w-0 px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs sm:text-sm outline-none"
					/>
					<div class="flex gap-2 shrink-0">
						<button
							type="button"
							onclick={() => copyText(apiKey, 'Clé API copiée')}
							class="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium border border-slate-700 transition-colors"
						>
							Copier
						</button>
						<button
							type="button"
							onclick={() => (regenModalOpen = true)}
							class="px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
						>
							Générer
						</button>
					</div>
				</div>
				<p class="text-xs text-slate-500">Cette clé donne accès complet à votre compte via l'API. Ne la partagez jamais.</p>
			</div>

			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
				<div>
					<h3 class="text-lg font-bold text-white">Domaines personnalisés</h3>
					<p class="text-sm text-slate-400">Associez un nom de domaine à l'un de vos Plinkks.</p>
				</div>

				<div class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
					<div>
						<label for="dom-plinkk" class="block text-xs text-slate-400 mb-1.5">Plinkk cible</label>
						<select
							id="dom-plinkk"
							bind:value={domainPlinkkId}
							class="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm outline-none"
						>
							{#if pages.length === 0}
								<option value="">Aucun plinkk</option>
							{:else}
								{#each pages as p (p.id)}
									<option value={p.id}>{p.name || p.slug} ({p.slug})</option>
								{/each}
							{/if}
						</select>
					</div>

					<div>
						<label for="dom-host" class="block text-xs text-slate-400 mb-1.5">Nom de domaine</label>
						<input
							id="dom-host"
							type="text"
							bind:value={domainHostname}
							placeholder="liens.mondomaine.fr"
							class="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm outline-none"
						/>
					</div>

					<div class="md:col-span-2 flex flex-wrap gap-2">
						<button
							type="button"
							disabled={savingDomain}
							onclick={saveDomain}
							class="px-3.5 py-2 text-xs font-medium rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50"
						>
							Activer / Mettre à jour
						</button>
						<button
							type="button"
							disabled={savingDomain}
							onclick={verifyDomain}
							class="px-3.5 py-2 text-xs font-medium rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50"
						>
							Vérifier DNS
						</button>
						<button
							type="button"
							disabled={savingDomain}
							onclick={deleteDomain}
							class="px-3.5 py-2 text-xs font-medium rounded-xl bg-amber-600 hover:bg-amber-500 text-white transition-colors disabled:opacity-50"
						>
							Désactiver
						</button>
					</div>

					{#if showDnsHints}
						<div class="md:col-span-2 space-y-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
							<div>
								<label for="dom-txt" class="block text-xs text-slate-400 mb-1">Enregistrement TXT (vérification)</label>
								<div class="flex gap-2">
									<input id="dom-txt" readonly value={domainTxt} class="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300" />
									<button type="button" onclick={() => copyText(domainTxt, 'TXT copié')} class="px-3 py-2 rounded-lg bg-slate-800 text-xs text-white">Copier</button>
								</div>
							</div>
							<div>
								<label for="dom-cname" class="block text-xs text-slate-400 mb-1">Enregistrement CNAME</label>
								<div class="flex gap-2">
									<input id="dom-cname" readonly value={domainCname} class="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300" />
									<button type="button" onclick={() => copyText(domainCname, 'CNAME copié')} class="px-3 py-2 rounded-lg bg-slate-800 text-xs text-white">Copier</button>
								</div>
							</div>
						</div>
					{/if}
				</div>
			</div>
		</div>

	<!-- Tab: Subscription -->
	{:else if activeTab === 'subscription'}
		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div>
					<h3 class="text-xl font-bold text-white">
						{u.isPremium ? 'Plinkk Premium actif' : 'Offre Gratuite'}
					</h3>
					<p class="text-sm text-slate-400 mt-1">
						{#if u.isPremium && u.premiumUntil}
							Renouvellement / fin le {new Date(u.premiumUntil).toLocaleDateString('fr-FR')}
						{:else if u.isPremium}
							Votre compte dispose des avantages Premium.
						{:else}
							Passez Premium pour débloquer plus de pages, des thèmes exclusifs et l'historique complet.
						{/if}
					</p>
				</div>

				<div class="flex flex-wrap gap-3 shrink-0">
					{#if u.isPremium}
						<button
							type="button"
							onclick={() => (cancelSubModalOpen = true)}
							class="px-4 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-sm font-medium transition-colors"
						>
							Annuler l'abonnement
						</button>
					{:else}
						<a
							href="/premium"
							class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-semibold shadow-lg shadow-violet-900/20"
						>
							Passer à Premium →
						</a>
					{/if}
				</div>
			</div>
		</div>

	<!-- Tab: Connections -->
	{:else if activeTab === 'connections'}
		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
			<div>
				<h3 class="text-lg font-bold text-white">Comptes liés</h3>
				<p class="text-sm text-slate-400">Gérez vos fournisseurs d'authentification externes.</p>
			</div>

			{#if connections.length === 0}
				<p class="text-sm text-slate-500">Aucun compte externe lié pour le moment.</p>
			{:else}
				<div class="divide-y divide-slate-800 rounded-2xl border border-slate-800 overflow-hidden">
					{#each connections as conn (conn.provider)}
						<div class="p-4 bg-slate-950/60 flex items-center justify-between gap-4">
							<div class="min-w-0">
								<p class="text-sm font-semibold text-white capitalize">{conn.provider}</p>
								<p class="text-xs text-slate-400 truncate">{conn.email || conn.name || 'Connecté'}</p>
							</div>
							<button
								type="button"
								disabled={unlinkingProvider === conn.provider}
								onclick={() => unlinkProvider(conn.provider)}
								class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 border border-slate-700 text-xs font-medium transition-colors shrink-0 disabled:opacity-50"
							>
								{unlinkingProvider === conn.provider ? 'Dissociation...' : 'Délier'}
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Edit Profile Modal -->
<Modal open={editProfileOpen} title="Modifier le nom d'utilisateur" onclose={() => !savingProfile && (editProfileOpen = false)}>
	<form onsubmit={handleSaveProfile} class="space-y-4">
		<div>
			<label for="edit-uname" class="block text-sm font-medium text-slate-300 mb-1.5">Nom d'utilisateur</label>
			<input
				id="edit-uname"
				type="text"
				bind:value={editUsername}
				required
				class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none focus:border-violet-500"
			/>
		</div>
		<div class="flex justify-end gap-3 pt-2">
			<button type="button" onclick={() => (editProfileOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Annuler</button>
			<button type="submit" disabled={savingProfile} class="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium">
				{savingProfile ? 'Enregistrement...' : 'Enregistrer'}
			</button>
		</div>
	</form>
</Modal>

<!-- Regenerate API Key Modal -->
<Modal
	open={regenModalOpen}
	title="Générer une nouvelle clé API"
	subtitle="Générer une nouvelle clé invalidera immédiatement l'ancienne."
	onclose={() => !regeneratingKey && (regenModalOpen = false)}
>
	<div class="flex justify-end gap-3 pt-2">
		<button type="button" onclick={() => (regenModalOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Annuler</button>
		<button type="button" disabled={regeneratingKey} onclick={regenerateApiKey} class="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium">
			{regeneratingKey ? 'Génération...' : 'Confirmer'}
		</button>
	</div>
</Modal>

<!-- Enable 2FA Modal -->
<Modal open={enable2faOpen} title="Activer la 2FA" subtitle="Scannez ce QR code avec votre application d'authentification." onclose={() => !twoFactorBusy && (enable2faOpen = false)}>
	<form onsubmit={confirmEnable2fa} class="space-y-4">
		{#if twoFactorQr}
			<div class="flex justify-center p-4 bg-white rounded-2xl">
				<img src={twoFactorQr} alt="QR Code 2FA" class="w-44 h-44" />
			</div>
		{/if}
		{#if twoFactorOtpauth}
			<input type="text" readonly value={twoFactorOtpauth} class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300" />
		{/if}
		<div>
			<label for="confirm-2fa-otp" class="block text-sm text-slate-300 mb-1.5">Code à 6 chiffres</label>
			<input
				id="confirm-2fa-otp"
				type="text"
				inputmode="numeric"
				maxlength="6"
				bind:value={twoFactorOtp}
				required
				placeholder="000000"
				class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-center tracking-widest font-mono outline-none focus:border-violet-500"
			/>
		</div>
		<div class="flex justify-end gap-3 pt-2">
			<button type="button" onclick={() => (enable2faOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Annuler</button>
			<button type="submit" disabled={twoFactorBusy} class="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium">
				{twoFactorBusy ? 'Vérification...' : 'Confirmer'}
			</button>
		</div>
	</form>
</Modal>

<!-- Disable 2FA Modal -->
<Modal open={disable2faOpen} title="Désactiver la 2FA" subtitle="Entrez un code de votre application pour confirmer." onclose={() => !twoFactorBusy && (disable2faOpen = false)}>
	<form onsubmit={confirmDisable2fa} class="space-y-4">
		{#if disable2faError}
			<p class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">{disable2faError}</p>
		{/if}
		<input
			type="text"
			inputmode="numeric"
			maxlength="6"
			bind:value={disable2faOtp}
			required
			placeholder="000000"
			class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-center tracking-widest font-mono outline-none focus:border-violet-500"
		/>
		<div class="flex justify-end gap-3 pt-2">
			<button type="button" onclick={() => (disable2faOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Annuler</button>
			<button type="submit" disabled={twoFactorBusy} class="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium">
				{twoFactorBusy ? 'Désactivation...' : 'Désactiver'}
			</button>
		</div>
	</form>
</Modal>

<!-- Cancel Subscription Modal -->
<Modal
	open={cancelSubModalOpen}
	title="Annuler l'abonnement"
	subtitle="Vous conserverez vos avantages jusqu'à la fin de la période en cours."
	onclose={() => !cancellingSub && (cancelSubModalOpen = false)}
>
	<div class="flex justify-end gap-3 pt-2">
		<button type="button" onclick={() => (cancelSubModalOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Retour</button>
		<button type="button" disabled={cancellingSub} onclick={handleCancelSubscription} class="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium">
			{cancellingSub ? 'Annulation...' : "Confirmer l'annulation"}
		</button>
	</div>
</Modal>

<!-- Delete Account Modal -->
<Modal open={deleteModalOpen} title="Supprimer le compte" subtitle="Cette action est définitive et irréversible." onclose={() => !deletingAccount && (deleteModalOpen = false)}>
	<form onsubmit={handleDeleteAccount} class="space-y-4">
		{#if deleteError}
			<p class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">{deleteError}</p>
		{/if}
		{#if u.hasPassword}
			<div>
				<label for="del-pwd" class="block text-sm text-slate-300 mb-1.5">Mot de passe</label>
				<input id="del-pwd" type="password" bind:value={deletePassword} required class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none" />
			</div>
		{/if}
		<div>
			<label for="del-otp" class="block text-sm text-slate-300 mb-1.5">Code OTP</label>
			<input id="del-otp" type="text" inputmode="numeric" maxlength="6" bind:value={deleteOtp} required class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm outline-none" />
		</div>
		<div class="flex justify-end gap-3 pt-2">
			<button type="button" onclick={() => (deleteModalOpen = false)} class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm">Annuler</button>
			<button type="submit" disabled={deletingAccount} class="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium">
				{deletingAccount ? 'Suppression...' : 'Supprimer définitivement'}
			</button>
		</div>
	</form>
</Modal>
