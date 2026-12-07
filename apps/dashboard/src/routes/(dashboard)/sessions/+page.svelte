<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { Button, EmptyState, Modal, SectionCard } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let sessionToRevoke = $state<string | null>(null);
	let revoking = $state(false);

	const sessions = $derived(data.sessions);
	const currentSessionId = $derived(data.currentSessionId);

	function formatDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString('fr-FR', {
			dateStyle: 'medium',
			timeStyle: 'short'
		});
	}
</script>

<svelte:head>
	<title>Mes Sessions — Plinkk</title>
</svelte:head>

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Mes Sessions"
		subtitle="Gérez les appareils connectés à votre compte."
	/>

	<SectionCard title="Sessions Actives" flush>
		{#snippet actions()}
			<span class="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-medium border border-slate-700">
				{sessions.length} {sessions.length > 1 ? 'appareils' : 'appareil'}
			</span>
		{/snippet}

		{#if sessions.length === 0}
			<EmptyState
				icon="Monitor"
				title="Aucune session active"
				description="Aucune session active trouvée."
			/>
		{:else}
			<!-- Mobile Card View -->
			<div class="divide-y divide-slate-800 md:hidden">
				{#each sessions as session (session.id)}
					{@const isCurrent = session.id === currentSessionId}
					<div class="p-4 space-y-3">
						<div class="flex items-start justify-between gap-3">
							<div class="flex items-center gap-3 min-w-0">
								<div class="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
									<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
										<line x1="8" y1="21" x2="16" y2="21" />
										<line x1="12" y1="17" x2="12" y2="21" />
									</svg>
								</div>
								<div class="min-w-0 flex-1">
									<div class="flex items-center gap-2 flex-wrap">
										<span class="text-sm font-medium text-white truncate max-w-full" title={session.userAgent || 'Inconnu'}>
											{session.userAgent || 'Inconnu'}
										</span>
										{#if isCurrent}
											<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/20 shrink-0">
												Actuelle
											</span>
										{/if}
									</div>
									<div class="text-xs text-slate-500 font-mono mt-0.5 truncate">{session.ip || 'IP inconnue'}</div>
								</div>
							</div>

							{#if !isCurrent}
								<Button
									variant="ghost"
									size="sm"
									icon="delete"
									title="Révoquer"
									aria-label="Révoquer"
									onclick={() => (sessionToRevoke = session.id)}
								/>
							{/if}
						</div>

						<div class="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-1">
							<div>
								<span class="text-slate-500 block">Dernière activité</span>
								<span class="text-slate-300">{formatDate(session.lastActiveAt || session.createdAt)}</span>
							</div>
							<div>
								<span class="text-slate-500 block">Expiration</span>
								<span class="text-slate-300">{formatDate(session.expiresAt)}</span>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<!-- Desktop Table View -->
			<div class="hidden md:block overflow-x-auto">
				<table class="w-full text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/50">
							<th class="p-4 font-medium">Appareil / IP</th>
							<th class="p-4 font-medium">Dernière activité</th>
							<th class="p-4 font-medium">Expiration</th>
							<th class="p-4 font-medium text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-800">
						{#each sessions as session (session.id)}
							{@const isCurrent = session.id === currentSessionId}
							<tr class="hover:bg-slate-800/30 transition-colors">
								<td class="p-4 max-w-md">
									<div class="flex items-center gap-3 min-w-0">
										<div class="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
											<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
												<line x1="8" y1="21" x2="16" y2="21" />
												<line x1="12" y1="17" x2="12" y2="21" />
											</svg>
										</div>
										<div class="min-w-0 flex-1">
											<div class="text-sm font-medium text-white flex items-center gap-2">
												<span class="truncate" title={session.userAgent || 'Inconnu'}>
													{session.userAgent || 'Inconnu'}
												</span>
												{#if isCurrent}
													<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/20 shrink-0">
														Actuelle
													</span>
												{/if}
											</div>
											<div class="text-xs text-slate-500 font-mono mt-0.5 truncate">{session.ip || 'IP inconnue'}</div>
										</div>
									</div>
								</td>
								<td class="p-4 text-sm text-slate-300 whitespace-nowrap">
									{formatDate(session.lastActiveAt || session.createdAt)}
								</td>
								<td class="p-4 text-sm text-slate-300 whitespace-nowrap">
									{formatDate(session.expiresAt)}
								</td>
								<td class="p-4 text-right whitespace-nowrap">
									{#if !isCurrent}
										<Button
											variant="ghost"
											size="sm"
											icon="delete"
											title="Révoquer"
											aria-label="Révoquer"
											onclick={() => (sessionToRevoke = session.id)}
										/>
									{:else}
										<span class="text-xs text-slate-600">—</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</SectionCard>
</div>

<Modal
	open={sessionToRevoke !== null}
	title="Révoquer la session"
	subtitle="Êtes-vous sûr de vouloir déconnecter cet appareil ? Cette action est irréversible."
	onClose={() => {
		if (!revoking) sessionToRevoke = null;
	}}
>
	<form
		method="POST"
		action="?/revoke"
		use:enhance={() => {
			revoking = true;
			return async ({ result }) => {
				revoking = false;
				if (result.type === 'success') {
					toast.show('Session révoquée', 'success');
					sessionToRevoke = null;
					await invalidateAll();
				} else if (result.type === 'failure') {
					toast.show(String(result.data?.error || 'Erreur lors de la révocation'), 'error');
				} else {
					toast.show('Erreur réseau', 'error');
				}
			};
		}}
	>
		<input type="hidden" name="sessionId" value={sessionToRevoke || ''} />
		<div class="flex flex-wrap items-center justify-end gap-3 pt-2">
			<Button
				variant="secondary"
				disabled={revoking}
				onclick={() => (sessionToRevoke = null)}
			>
				Annuler
			</Button>
			<Button
				type="submit"
				variant="danger"
				loading={revoking}
				disabled={revoking}
			>
				{revoking ? 'Déconnexion...' : 'Déconnecter'}
			</Button>
		</div>
	</form>
</Modal>
