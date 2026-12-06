<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let name = $state(data.partner.name);
	let description = $state(data.partner.description || '');
	let websiteUrl = $state(data.partner.url || '');
	let order = $state(data.partner.order);
	let isActive = $state(data.partner.isActive);
	let userId = $state(data.partner.userId || '');
	let saving = $state(false);

	// New quest form
	let questTitle = $state('');
	let questDesc = $state('');
	let questReward = $state('');
	let questActive = $state(true);
	let creatingQuest = $state(false);

	async function savePartner(e: SubmitEvent) {
		e.preventDefault();
		saving = true;
		try {
			const res = await fetch(`/api/admin/partners/${encodeURIComponent(data.partner.id)}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: name.trim(),
					description: description.trim(),
					url: websiteUrl.trim(),
					order: Number(order) || 0,
					isActive,
					userId: userId || null
				})
			});
			if (res.ok) {
				toast.show('Partenaire mis à jour', 'success');
				await invalidateAll();
			} else {
				toast.show('Erreur lors de la sauvegarde', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			saving = false;
		}
	}

	async function addQuest(e: SubmitEvent) {
		e.preventDefault();
		if (!questTitle.trim()) return;
		creatingQuest = true;
		try {
			const res = await fetch(
				`/api/admin/partners/${encodeURIComponent(data.partner.id)}/quests`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						title: questTitle.trim(),
						description: questDesc.trim(),
						reward: questReward.trim(),
						isActive: questActive
					})
				}
			);
			if (res.ok) {
				toast.show('Quête ajoutée', 'success');
				questTitle = '';
				questDesc = '';
				questReward = '';
				await invalidateAll();
			} else {
				toast.show("Erreur lors de l'ajout", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			creatingQuest = false;
		}
	}

	async function deleteQuest(questId: string) {
		try {
			const res = await fetch(
				`/api/admin/partners/${encodeURIComponent(data.partner.id)}/quests/${encodeURIComponent(questId)}`,
				{ method: 'DELETE' }
			);
			if (res.ok) {
				toast.show('Quête supprimée', 'success');
				await invalidateAll();
			} else {
				toast.show('Erreur lors de la suppression', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		}
	}
</script>

<svelte:head>
	<title>{data.partner.name} — Partenaire Admin</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader title={data.partner.name} subtitle="Configuration du partenaire et des quêtes.">
		{#snippet actions()}
			<a
				href="/admin/partners"
				class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
			>
				← Retour
			</a>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<form
			onsubmit={savePartner}
			class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4"
		>
			<h2 class="font-bold text-white text-lg">Informations générales</h2>
			<div>
				<label for="p-name" class="block text-xs font-medium text-slate-400 mb-1">Nom</label>
				<input
					id="p-name"
					type="text"
					required
					bind:value={name}
					class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				/>
			</div>
			<div>
				<label for="p-desc" class="block text-xs font-medium text-slate-400 mb-1">Description</label>
				<textarea
					id="p-desc"
					rows="3"
					bind:value={description}
					class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				></textarea>
			</div>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="p-web" class="block text-xs font-medium text-slate-400 mb-1">Site web</label>
					<input
						id="p-web"
						type="url"
						bind:value={websiteUrl}
						class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					/>
				</div>
				<div>
					<label for="p-order" class="block text-xs font-medium text-slate-400 mb-1">Ordre</label>
					<input
						id="p-order"
						type="number"
						bind:value={order}
						class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					/>
				</div>
			</div>
			<div>
				<label for="p-user" class="block text-xs font-medium text-slate-400 mb-1">Utilisateur lié</label>
				<select
					id="p-user"
					bind:value={userId}
					class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				>
					<option value="">Aucun</option>
					{#each data.partnerUsers as pu (pu.id)}
						<option value={pu.id}>{pu.name || pu.email} ({pu.email})</option>
					{/each}
				</select>
			</div>
			<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
				<input type="checkbox" bind:checked={isActive} class="rounded" />
				Partenaire actif
			</label>
			<button
				type="submit"
				disabled={saving}
				class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{saving ? 'Enregistrement...' : 'Enregistrer'}
			</button>
		</form>

		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
			<h2 class="font-bold text-white text-lg">Quêtes ({data.partner.quests.length})</h2>

			<form onsubmit={addQuest} class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
				<h3 class="text-xs font-semibold text-slate-300 uppercase tracking-wider">Ajouter une quête</h3>
				<input
					type="text"
					required
					bind:value={questTitle}
					placeholder="Titre de la quête"
					class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
				/>
				<input
					type="text"
					bind:value={questDesc}
					placeholder="Description"
					class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
				/>
				<div class="flex items-center gap-3">
					<input
						type="text"
						bind:value={questReward}
						placeholder="Récompense"
						class="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
					/>
					<button
						type="submit"
						disabled={creatingQuest}
						class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0"
					>
						Ajouter
					</button>
				</div>
			</form>

			<div class="divide-y divide-slate-800">
				{#if data.partner.quests.length === 0}
					<p class="text-sm text-slate-400 py-4 text-center">Aucune quête.</p>
				{:else}
					{#each data.partner.quests as q (q.id)}
						<div class="py-3 flex items-center justify-between gap-3">
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<p class="text-sm font-medium text-white truncate">{q.title}</p>
									<AdminStatusBadge status={q.isActive ? 'ACTIVE' : 'INACTIVE'} />
								</div>
								{#if q.description}
									<p class="text-xs text-slate-400 truncate">{q.description}</p>
								{/if}
							</div>
							<button
								type="button"
								onclick={() => deleteQuest(q.id)}
								class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs"
							>
								Supprimer
							</button>
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</div>
</div>
