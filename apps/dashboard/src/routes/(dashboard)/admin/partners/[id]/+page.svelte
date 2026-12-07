<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import {
		Button,
		FormInput,
		FormSelect,
		FormTextarea,
		SectionCard,
		ToggleSwitch
	} from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader title={data.partner.name} subtitle="Configuration du partenaire et des quêtes.">
		{#snippet actions()}
			<Button href="/admin/partners" variant="secondary" size="sm" icon="arrow-left">
				Retour
			</Button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
		<div class="min-w-0">
			<SectionCard title="Informations générales">
			<form onsubmit={savePartner} class="space-y-4">
				<div>
					<label for="p-name" class="block text-xs font-medium text-slate-400 mb-1">Nom</label>
					<FormInput id="p-name" type="text" required bind:value={name} />
				</div>
				<div>
					<label for="p-desc" class="block text-xs font-medium text-slate-400 mb-1">Description</label>
					<FormTextarea id="p-desc" rows={3} bind:value={description} />
				</div>
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					<div>
						<label for="p-web" class="block text-xs font-medium text-slate-400 mb-1">Site web</label>
						<FormInput id="p-web" type="url" bind:value={websiteUrl} />
					</div>
					<div>
						<label for="p-order" class="block text-xs font-medium text-slate-400 mb-1">Ordre</label>
						<FormInput id="p-order" type="number" bind:value={order} />
					</div>
				</div>
				<div>
					<label for="p-user" class="block text-xs font-medium text-slate-400 mb-1">Utilisateur lié</label>
					<FormSelect id="p-user" bind:value={userId}>
						<option value="">Aucun</option>
						{#each data.partnerUsers as pu (pu.id)}
							<option value={pu.id}>{pu.name || pu.email} ({pu.email})</option>
						{/each}
					</FormSelect>
				</div>
				<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
					<ToggleSwitch checked={isActive} onToggle={(v) => (isActive = v)} size="sm" ariaLabel="Partenaire actif" />
					Partenaire actif
				</label>
				<Button type="submit" variant="primary" loading={saving}>
					{saving ? 'Enregistrement...' : 'Enregistrer'}
				</Button>
			</form>
		</SectionCard>
		</div>

		<div class="min-w-0">
			<SectionCard title="Quêtes ({data.partner.quests.length})">
				<div class="space-y-5">
					<form onsubmit={addQuest} class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
						<h3 class="text-xs font-semibold text-slate-300 uppercase tracking-wider">Ajouter une quête</h3>
						<FormInput type="text" required bind:value={questTitle} placeholder="Titre de la quête" ariaLabel="Titre de la quête" />
						<FormInput type="text" bind:value={questDesc} placeholder="Description" ariaLabel="Description" />
						<div class="flex flex-col sm:flex-row sm:items-center gap-3">
							<div class="flex-1 min-w-0">
								<FormInput type="text" bind:value={questReward} placeholder="Récompense" ariaLabel="Récompense" />
							</div>
							<Button type="submit" variant="primary" size="sm" loading={creatingQuest}>
								Ajouter
							</Button>
						</div>
					</form>

					<div class="divide-y divide-slate-800">
						{#if data.partner.quests.length === 0}
							<p class="text-sm text-slate-400 py-4 text-center">Aucune quête.</p>
						{:else}
							{#each data.partner.quests as q (q.id)}
								<div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-center gap-2">
											<p class="text-sm font-medium text-white truncate">{q.title}</p>
											<AdminStatusBadge status={q.isActive ? 'ACTIVE' : 'INACTIVE'} />
										</div>
										{#if q.description}
											<p class="text-xs text-slate-400 truncate">{q.description}</p>
										{/if}
									</div>
									<div class="shrink-0">
										<Button variant="danger" size="sm" onclick={() => deleteQuest(q.id)}>
											Supprimer
										</Button>
									</div>
								</div>
							{/each}
						{/if}
					</div>
				</div>
			</SectionCard>
		</div>
	</div>
</div>
