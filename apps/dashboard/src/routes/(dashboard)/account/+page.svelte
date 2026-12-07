<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import {
		Button,
		ConfirmModal,
		EmptyState,
		FormInput,
		FormSelect,
		InlineFeedback,
		Modal,
		SectionCard,
		SettingsGroup,
		SettingsRow,
		StatTile,
		Tabs,
		ToggleSwitch
	} from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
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

<div class="space-y-6 min-w-0">
	<PageHeader title="Mon Compte" subtitle="Gérez votre profil, sécurité, préférences et intégrations." />

	<!-- Tabs Navigation -->
	<Tabs
		{tabs}
		active={activeTab}
		onchange={(id) => (activeTab = id as TabId)}
		label="Sections du compte"
	/>

	<!-- Tab: Profile -->
	{#if activeTab === 'profile'}
		<div class="space-y-6 min-w-0">
			<SectionCard>
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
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

					<Button
						variant="secondary"
						onclick={() => {
							editUsername = u.userName || '';
							editProfileOpen = true;
						}}
					>
						Modifier le nom
					</Button>
				</div>
			</SectionCard>

			<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
				<StatTile icon="Award" variant="warning" value="#{stats.rank}" label="Rang créateur" />
				<StatTile icon="visibility" variant="primary" value={stats.totalViews} label="Vues totales" />
				<StatTile icon="MousePointerClick" variant="success" value={stats.totalLinkClicks} label="Clics sur liens (CTR {stats.ctr}%)" />
				<StatTile icon="Link" variant="neutral" value={stats.totalRedirectClicks} label="Clics redirections" />
				<StatTile icon="Layers" variant="primary" value={pages.length} label="Pages Plinkk" />
				<StatTile icon="Monitor" variant="neutral" value={stats.sessionCount} label="Sessions actives" />
			</div>
		</div>

	<!-- Tab: Security -->
	{:else if activeTab === 'security'}
		<div class="space-y-6 min-w-0">
			<SettingsGroup title="Confidentialité par page" description="Contrôlez la visibilité de vos Plinkks.">
				{#snippet actions()}
					{#if pages.length > 0}
						<FormSelect bind:value={selectedPrivacyPlinkkId} ariaLabel="Sélectionner un Plinkk">
							{#each pages as p (p.id)}
								<option value={p.id}>{p.name || p.slug} ({p.slug})</option>
							{/each}
						</FormSelect>
					{/if}
				{/snippet}

				{#if pages.length === 0}
					<p class="text-sm text-slate-500 p-4">Aucune page Plinkk disponible.</p>
				{:else}
					<div class={loadingPrivacy ? 'opacity-60 pointer-events-none' : ''}>
						<SettingsRow label="Page publique" description="Autoriser l'accès public à cette page Plinkk.">
							<ToggleSwitch
								checked={plinkkIsPublic}
								onToggle={togglePlinkkPublic}
								ariaLabel="Page publique"
							/>
						</SettingsRow>
						<SettingsRow label="Afficher l'e-mail sur la page" description="Rendre votre adresse publique visible aux visiteurs.">
							<ToggleSwitch
								checked={plinkkShowEmail}
								onToggle={togglePlinkkEmail}
								ariaLabel="Afficher l'e-mail sur la page"
							/>
						</SettingsRow>
					</div>
				{/if}
			</SettingsGroup>

			<SectionCard title="Double authentification (2FA)" description={u.twoFactorEnabled ? 'La protection par application TOTP est activée.' : 'Ajoutez une couche de sécurité avec une application TOTP.'}>
				{#snippet actions()}
					{#if u.twoFactorEnabled}
						<Button
							variant="danger"
							onclick={() => {
								disable2faOtp = '';
								disable2faError = null;
								disable2faOpen = true;
							}}
						>
							Désactiver la 2FA
						</Button>
					{:else}
						<Button
							variant="primary"
							loading={twoFactorBusy}
							disabled={twoFactorBusy}
							onclick={startEnable2fa}
						>
							Activer la 2FA
						</Button>
					{/if}
				{/snippet}
			</SectionCard>

			<SectionCard title="Zone dangereuse" description="Supprimer définitivement votre compte et toutes vos pages.">
				{#snippet actions()}
					<Button
						variant="danger"
						onclick={() => {
							deletePassword = '';
							deleteOtp = '';
							deleteError = null;
							deleteModalOpen = true;
						}}
					>
						Supprimer mon compte
					</Button>
				{/snippet}
			</SectionCard>
		</div>

	<!-- Tab: Settings -->
	{:else if activeTab === 'settings'}
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<SectionCard title="Adresse e-mail">
				{#snippet actions()}
					{#if !u.emailVerified}
						<Button
							variant="ghost"
							size="sm"
							loading={resendingVerify}
							disabled={resendingVerify}
							onclick={handleResendVerification}
						>
							{resendingVerify ? 'Envoi...' : 'Renvoyer la vérification'}
						</Button>
					{/if}
				{/snippet}
				<form onsubmit={handleSaveEmail} class="space-y-4">
					<div>
						<label for="acc-email" class="block text-sm text-slate-400 mb-1.5">Nouvel e-mail</label>
						<FormInput id="acc-email" type="email" bind:value={emailInput} required />
					</div>
					{#if u.hasPassword}
						<div>
							<label for="acc-email-pwd" class="block text-sm text-slate-400 mb-1.5">Mot de passe actuel</label>
							<FormInput id="acc-email-pwd" type="password" bind:value={emailPassword} required />
						</div>
					{/if}
					<Button type="submit" variant="primary" loading={savingEmail} disabled={savingEmail}>
						{savingEmail ? 'Enregistrement...' : "Mettre à jour l'e-mail"}
					</Button>
				</form>
			</SectionCard>

			<SectionCard title={u.hasPassword ? 'Changer le mot de passe' : 'Définir un mot de passe'}>
				<form onsubmit={handleSavePassword} class="space-y-4">
					{#if u.hasPassword}
						<div>
							<label for="acc-cur-pwd" class="block text-sm text-slate-400 mb-1.5">Mot de passe actuel</label>
							<FormInput id="acc-cur-pwd" type="password" bind:value={currentPassword} required />
						</div>
					{/if}
					<div>
						<label for="acc-new-pwd" class="block text-sm text-slate-400 mb-1.5">Nouveau mot de passe</label>
						<FormInput id="acc-new-pwd" type="password" bind:value={newPassword} required />
					</div>
					<div>
						<label for="acc-conf-pwd" class="block text-sm text-slate-400 mb-1.5">Confirmer</label>
						<FormInput id="acc-conf-pwd" type="password" bind:value={confirmPassword} required />
					</div>
					<Button type="submit" variant="primary" loading={savingPassword} disabled={savingPassword}>
						{savingPassword ? 'Enregistrement...' : 'Enregistrer'}
					</Button>
				</form>
			</SectionCard>
		</div>

	<!-- Tab: Preferences -->
	{:else if activeTab === 'preferences'}
		<SettingsGroup title="Interface">
			<SettingsRow
				label="Afficher les badges Premium"
				description="Affiche les indications visuelles Premium dans votre tableau de bord."
			>
				<ToggleSwitch
					checked={showPremiumUi}
					onToggle={togglePremiumUi}
					ariaLabel="Afficher les badges Premium"
				/>
			</SettingsRow>
		</SettingsGroup>

	<!-- Tab: Developer -->
	{:else if activeTab === 'developer'}
		<div class="space-y-6 min-w-0">
			<SectionCard title="Clé API">
				<div class="space-y-4">
					<div class="flex flex-col sm:flex-row gap-3">
						<FormInput
							type="text"
							readonly
							value={apiKey || 'Aucune clé générée'}
							className="flex-1 min-w-0 font-mono"
						/>
						<div class="flex flex-wrap gap-2 shrink-0">
							<Button variant="secondary" onclick={() => copyText(apiKey, 'Clé API copiée')}>
								Copier
							</Button>
							<Button variant="primary" onclick={() => (regenModalOpen = true)}>
								Générer
							</Button>
						</div>
					</div>
					<p class="text-xs text-slate-500">Cette clé donne accès complet à votre compte via l'API. Ne la partagez jamais.</p>
				</div>
			</SectionCard>

			<SectionCard title="Domaines personnalisés" description="Associez un nom de domaine à l'un de vos Plinkks.">
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
					<div>
						<label for="dom-plinkk" class="block text-xs text-slate-400 mb-1.5">Plinkk cible</label>
						<FormSelect id="dom-plinkk" bind:value={domainPlinkkId}>
							{#if pages.length === 0}
								<option value="">Aucun plinkk</option>
							{:else}
								{#each pages as p (p.id)}
									<option value={p.id}>{p.name || p.slug} ({p.slug})</option>
								{/each}
							{/if}
						</FormSelect>
					</div>

					<div>
						<label for="dom-host" class="block text-xs text-slate-400 mb-1.5">Nom de domaine</label>
						<FormInput
							id="dom-host"
							type="text"
							bind:value={domainHostname}
							placeholder="liens.mondomaine.fr"
						/>
					</div>

					<div class="md:col-span-2 flex flex-wrap gap-2">
						<Button variant="primary" size="sm" disabled={savingDomain} onclick={saveDomain}>
							Activer / Mettre à jour
						</Button>
						<Button variant="secondary" size="sm" disabled={savingDomain} onclick={verifyDomain}>
							Vérifier DNS
						</Button>
						<Button variant="danger" size="sm" disabled={savingDomain} onclick={deleteDomain}>
							Désactiver
						</Button>
					</div>

					{#if showDnsHints}
						<div class="md:col-span-2 space-y-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
							<div>
								<label for="dom-txt" class="block text-xs text-slate-400 mb-1">Enregistrement TXT (vérification)</label>
								<div class="flex flex-wrap sm:flex-nowrap gap-2">
									<FormInput id="dom-txt" readonly value={domainTxt} className="flex-1 min-w-0 font-mono" />
									<Button variant="secondary" size="sm" onclick={() => copyText(domainTxt, 'TXT copié')}>Copier</Button>
								</div>
							</div>
							<div>
								<label for="dom-cname" class="block text-xs text-slate-400 mb-1">Enregistrement CNAME</label>
								<div class="flex flex-wrap sm:flex-nowrap gap-2">
									<FormInput id="dom-cname" readonly value={domainCname} className="flex-1 min-w-0 font-mono" />
									<Button variant="secondary" size="sm" onclick={() => copyText(domainCname, 'CNAME copié')}>Copier</Button>
								</div>
							</div>
						</div>
					{/if}
				</div>
			</SectionCard>
		</div>

	<!-- Tab: Subscription -->
	{:else if activeTab === 'subscription'}
		<SectionCard title={u.isPremium ? 'Plinkk Premium actif' : 'Offre Gratuite'}>
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<p class="text-sm text-slate-400">
					{#if u.isPremium && u.premiumUntil}
						Renouvellement / fin le {new Date(u.premiumUntil).toLocaleDateString('fr-FR')}
					{:else if u.isPremium}
						Votre compte dispose des avantages Premium.
					{:else}
						Passez Premium pour débloquer plus de pages, des thèmes exclusifs et l'historique complet.
					{/if}
				</p>

				<div class="flex flex-wrap gap-3 shrink-0">
					{#if u.isPremium}
						<Button variant="danger" onclick={() => (cancelSubModalOpen = true)}>
							Annuler l'abonnement
						</Button>
					{:else}
						<Button href="/premium" variant="primary" iconRight="arrow_forward">
							Passer à Premium
						</Button>
					{/if}
				</div>
			</div>
		</SectionCard>

	<!-- Tab: Connections -->
	{:else if activeTab === 'connections'}
		<SectionCard title="Comptes liés" description="Gérez vos fournisseurs d'authentification externes.">
			{#if connections.length === 0}
				<EmptyState
					icon="Link"
					title="Aucun compte lié"
					description="Aucun compte externe lié pour le moment."
				/>
			{:else}
				<div class="divide-y divide-slate-800 rounded-2xl border border-slate-800 overflow-hidden">
					{#each connections as conn (conn.provider)}
						<div class="p-4 bg-slate-950/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
							<div class="min-w-0">
								<p class="text-sm font-semibold text-white capitalize">{conn.provider}</p>
								<p class="text-xs text-slate-400 truncate">{conn.email || conn.name || 'Connecté'}</p>
							</div>
							<Button
								variant="danger"
								size="sm"
								loading={unlinkingProvider === conn.provider}
								disabled={unlinkingProvider === conn.provider}
								onclick={() => unlinkProvider(conn.provider)}
							>
								{unlinkingProvider === conn.provider ? 'Dissociation...' : 'Délier'}
							</Button>
						</div>
					{/each}
				</div>
			{/if}
		</SectionCard>
	{/if}
</div>

<!-- Edit Profile Modal -->
<Modal bind:open={editProfileOpen} title="Modifier le nom d'utilisateur" onClose={() => !savingProfile && (editProfileOpen = false)}>
	<form onsubmit={handleSaveProfile} class="space-y-4">
		<div>
			<label for="edit-uname" class="block text-sm font-medium text-slate-300 mb-1.5">Nom d'utilisateur</label>
			<FormInput id="edit-uname" type="text" bind:value={editUsername} required />
		</div>
		<div class="flex flex-wrap justify-end gap-3 pt-2">
			<Button variant="secondary" onclick={() => (editProfileOpen = false)}>Annuler</Button>
			<Button type="submit" variant="primary" loading={savingProfile} disabled={savingProfile}>
				{savingProfile ? 'Enregistrement...' : 'Enregistrer'}
			</Button>
		</div>
	</form>
</Modal>

<!-- Regenerate API Key Modal -->
<ConfirmModal
	bind:open={regenModalOpen}
	title="Générer une nouvelle clé API"
	description="Générer une nouvelle clé invalidera immédiatement l'ancienne."
	variant="warning"
	confirmLabel={regeneratingKey ? 'Génération...' : 'Confirmer'}
	cancelLabel="Annuler"
	loading={regeneratingKey}
	onConfirm={regenerateApiKey}
	onCancel={() => (regenModalOpen = false)}
/>

<!-- Enable 2FA Modal -->
<Modal bind:open={enable2faOpen} title="Activer la 2FA" subtitle="Scannez ce QR code avec votre application d'authentification." onClose={() => !twoFactorBusy && (enable2faOpen = false)}>
	<form onsubmit={confirmEnable2fa} class="space-y-4">
		{#if twoFactorQr}
			<div class="flex justify-center p-4 bg-white rounded-2xl">
				<img src={twoFactorQr} alt="QR Code 2FA" class="w-44 h-44" />
			</div>
		{/if}
		{#if twoFactorOtpauth}
			<FormInput type="text" readonly value={twoFactorOtpauth} className="font-mono" />
		{/if}
		<div>
			<label for="confirm-2fa-otp" class="block text-sm text-slate-300 mb-1.5">Code à 6 chiffres</label>
			<FormInput
				id="confirm-2fa-otp"
				type="text"
				bind:value={twoFactorOtp}
				required
				placeholder="000000"
				className="text-center tracking-widest font-mono"
			/>
		</div>
		<div class="flex flex-wrap justify-end gap-3 pt-2">
			<Button variant="secondary" onclick={() => (enable2faOpen = false)}>Annuler</Button>
			<Button type="submit" variant="primary" loading={twoFactorBusy} disabled={twoFactorBusy}>
				{twoFactorBusy ? 'Vérification...' : 'Confirmer'}
			</Button>
		</div>
	</form>
</Modal>

<!-- Disable 2FA Modal -->
<Modal bind:open={disable2faOpen} title="Désactiver la 2FA" subtitle="Entrez un code de votre application pour confirmer." onClose={() => !twoFactorBusy && (disable2faOpen = false)}>
	<form onsubmit={confirmDisable2fa} class="space-y-4">
		{#if disable2faError}
			<InlineFeedback error={disable2faError} />
		{/if}
		<FormInput
			type="text"
			bind:value={disable2faOtp}
			required
			placeholder="000000"
			className="text-center tracking-widest font-mono"
		/>
		<div class="flex flex-wrap justify-end gap-3 pt-2">
			<Button variant="secondary" onclick={() => (disable2faOpen = false)}>Annuler</Button>
			<Button type="submit" variant="danger" loading={twoFactorBusy} disabled={twoFactorBusy}>
				{twoFactorBusy ? 'Désactivation...' : 'Désactiver'}
			</Button>
		</div>
	</form>
</Modal>

<!-- Cancel Subscription Modal -->
<ConfirmModal
	bind:open={cancelSubModalOpen}
	title="Annuler l'abonnement"
	description="Vous conserverez vos avantages jusqu'à la fin de la période en cours."
	variant="danger"
	confirmLabel={cancellingSub ? 'Annulation...' : "Confirmer l'annulation"}
	cancelLabel="Retour"
	loading={cancellingSub}
	onConfirm={handleCancelSubscription}
	onCancel={() => (cancelSubModalOpen = false)}
/>

<!-- Delete Account Modal -->
<Modal bind:open={deleteModalOpen} title="Supprimer le compte" subtitle="Cette action est définitive et irréversible." onClose={() => !deletingAccount && (deleteModalOpen = false)}>
	<form onsubmit={handleDeleteAccount} class="space-y-4">
		{#if deleteError}
			<InlineFeedback error={deleteError} />
		{/if}
		{#if u.hasPassword}
			<div>
				<label for="del-pwd" class="block text-sm text-slate-300 mb-1.5">Mot de passe</label>
				<FormInput id="del-pwd" type="password" bind:value={deletePassword} required />
			</div>
		{/if}
		<div>
			<label for="del-otp" class="block text-sm text-slate-300 mb-1.5">Code OTP</label>
			<FormInput id="del-otp" type="text" bind:value={deleteOtp} required />
		</div>
		<div class="flex flex-wrap justify-end gap-3 pt-2">
			<Button variant="secondary" onclick={() => (deleteModalOpen = false)}>Annuler</Button>
			<Button type="submit" variant="danger" loading={deletingAccount} disabled={deletingAccount}>
				{deletingAccount ? 'Suppression...' : 'Supprimer définitivement'}
			</Button>
		</div>
	</form>
</Modal>
