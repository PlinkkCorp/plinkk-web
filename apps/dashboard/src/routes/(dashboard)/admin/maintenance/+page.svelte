<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let enabled = $state(Boolean(data.maintenance.global));
	let message = $state(data.maintenance.reason || '');
	let endTime = $state(data.maintenance.scheduledEnd ? data.maintenance.scheduledEnd.slice(0, 16) : '');
	let allowedRoles = $state<string[]>([...(data.maintenance.allowedRoles || [])]);
	let allowedIps = $state<string>((data.maintenance.allowedIps || []).join(', '));
	let saving = $state(false);

	function toggleRole(roleId: string) {
		if (allowedRoles.includes(roleId)) {
			allowedRoles = allowedRoles.filter((id) => id !== roleId);
		} else {
			allowedRoles = [...allowedRoles, roleId];
		}
	}

	async function saveMaintenance(e: SubmitEvent) {
		e.preventDefault();
		saving = true;
		try {
			const ips = allowedIps
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean);
			const res = await fetch('/api/admin/maintenance', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					enabled,
					message: message.trim(),
					endTime: endTime || null,
					allowedRoles,
					allowedIps: ips
				})
			});
			if (res.ok) {
				toast.show('Configuration de maintenance enregistrée', 'success');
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
</script>

<svelte:head>
	<title>Maintenance — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Mode Maintenance"
		subtitle="Activez une page de maintenance et gérez les accès autorisés."
	>
		{#snippet actions()}
			<AdminStatusBadge
				status={enabled ? 'WARNING' : 'ACTIVE'}
				label={enabled ? 'Maintenance active' : 'Plateforme en ligne'}
				size="md"
			/>
		{/snippet}
	</PageHeader>

	<form
		onsubmit={saveMaintenance}
		class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 max-w-3xl"
	>
		<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
			<div>
				<p class="font-semibold text-white text-sm">Activer le mode maintenance</p>
				<p class="text-xs text-slate-400">Bloque l'accès public sauf pour les rôles et IPs whitelistés.</p>
			</div>
			<input type="checkbox" bind:checked={enabled} class="w-5 h-5 rounded accent-violet-600" />
		</label>

		<div>
			<label for="m-msg" class="block text-xs font-medium text-slate-400 mb-1.5">Message affiché</label>
			<textarea
				id="m-msg"
				rows="3"
				bind:value={message}
				placeholder="Maintenance en cours, nous revenons très vite !"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			></textarea>
		</div>

		<div>
			<label for="m-end" class="block text-xs font-medium text-slate-400 mb-1.5">Fin estimée (optionnel)</label>
			<input
				id="m-end"
				type="datetime-local"
				bind:value={endTime}
				class="w-full sm:w-72 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>

		<div>
			<p class="text-xs font-medium text-slate-400 mb-2">Rôles autorisés pendant la maintenance</p>
			<div class="flex flex-wrap gap-2">
				{#each data.roles as role (role.id)}
					<button
						type="button"
						onclick={() => toggleRole(role.id)}
						class="px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors {allowedRoles.includes(role.id)
							? 'bg-violet-600/20 text-violet-300 border-violet-500/40'
							: 'bg-slate-950 text-slate-400 border-slate-800'}"
					>
						{role.name}
					</button>
				{/each}
			</div>
		</div>

		<div>
			<label for="m-ips" class="block text-xs font-medium text-slate-400 mb-1.5">IPs autorisées (séparées par des virgules)</label>
			<input
				id="m-ips"
				type="text"
				bind:value={allowedIps}
				placeholder="127.0.0.1, 1.2.3.4"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono"
			/>
		</div>

		<button
			type="submit"
			disabled={saving}
			class="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
		>
			{saving ? 'Enregistrement...' : 'Enregistrer'}
		</button>
	</form>
</div>
