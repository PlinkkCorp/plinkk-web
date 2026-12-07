<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormInput, FormTextarea, SectionCard, ToggleSwitch } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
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

	<div class="max-w-3xl min-w-0">
		<SectionCard title="Configuration" icon="wrench">
			<form onsubmit={saveMaintenance} class="space-y-6">
				<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
					<div class="min-w-0">
						<p class="font-semibold text-white text-sm">Activer le mode maintenance</p>
						<p class="text-xs text-slate-400">Bloque l'accès public sauf pour les rôles et IPs whitelistés.</p>
					</div>
					<ToggleSwitch checked={enabled} onToggle={(v) => (enabled = v)} ariaLabel="Activer le mode maintenance" />
				</label>

				<div>
					<label for="m-msg" class="block text-xs font-medium text-slate-400 mb-1.5">Message affiché</label>
					<FormTextarea
						id="m-msg"
						rows={3}
						bind:value={message}
						placeholder="Maintenance en cours, nous revenons très vite !"
					/>
				</div>

				<div>
					<label for="m-end" class="block text-xs font-medium text-slate-400 mb-1.5">Fin estimée (optionnel)</label>
					<div class="sm:w-72">
						<FormInput id="m-end" type="datetime-local" bind:value={endTime} />
					</div>
				</div>

				<div>
					<p class="text-xs font-medium text-slate-400 mb-2">Rôles autorisés pendant la maintenance</p>
					<div class="flex flex-wrap gap-2">
						{#each data.roles as role (role.id)}
							<Button
								variant={allowedRoles.includes(role.id) ? 'primary' : 'secondary'}
								size="sm"
								onclick={() => toggleRole(role.id)}
							>
								{role.name}
							</Button>
						{/each}
					</div>
				</div>

				<div>
					<label for="m-ips" class="block text-xs font-medium text-slate-400 mb-1.5">IPs autorisées (séparées par des virgules)</label>
					<FormInput
						id="m-ips"
						type="text"
						bind:value={allowedIps}
						placeholder="127.0.0.1, 1.2.3.4"
						className="font-mono"
					/>
				</div>

				<Button type="submit" variant="primary" loading={saving}>
					{saving ? 'Enregistrement...' : 'Enregistrer'}
				</Button>
			</form>
		</SectionCard>
	</div>
</div>
