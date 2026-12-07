<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, RefreshButton, SectionCard, StatTile } from '@kotbo/ui';
	import { toast } from '$lib/stores/toast.svelte';

	interface SystemStats {
		uptime: number;
		memory: { rss: number; heapTotal: number; heapUsed: number };
		os: { freemem: number; totalmem: number; loadavg: number[] };
		nodeVersion: string;
	}

	const SCRIPTS = [
		{ id: 'check-avatars.mjs', label: 'Vérifier les avatars' },
		{ id: 'delete_inactive_user.js', label: 'Nettoyer comptes inactifs' },
		{ id: 'check_public_endpoints.mjs', label: 'Vérifier endpoints publics' },
		{ id: 'check-bans.js', label: 'Vérifier bannissements' }
	];

	let stats = $state<SystemStats | null>(null);
	let loading = $state(true);
	let runningScript = $state<string | null>(null);
	let scriptOutput = $state<{ script: string; ok: boolean; stdout: string; stderr: string; error: string | null } | null>(null);

	let { data } = $props();
	const perms = $derived(new Set(data.permissions));
	const canRunTasks = $derived(perms.has('RUN_SYSTEM_TASKS'));

	async function fetchStats() {
		loading = true;
		try {
			const res = await fetch('/admin/system/api');
			if (res.ok) {
				stats = await res.json();
			} else {
				toast.show('Impossible de récupérer les métriques système', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchStats();
	});

	async function runScript(script: string) {
		runningScript = script;
		try {
			const res = await fetch('/admin/system/tasks/run', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ script })
			});
			const json = await res.json();
			scriptOutput = { script, ...json };
			toast.show(json.ok ? 'Script exécuté' : 'Script terminé avec erreur', json.ok ? 'success' : 'error');
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			runningScript = null;
		}
	}

	function formatBytes(bytes: number) {
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	}

	function formatUptime(sec: number) {
		const h = Math.floor(sec / 3600);
		const m = Math.floor((sec % 3600) / 60);
		return `${h}h ${m}m`;
	}
</script>

<svelte:head>
	<title>Système — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6 min-w-0">
	<PageHeader title="Santé du système" subtitle="Métriques serveur et tâches de maintenance.">
		{#snippet actions()}
			<RefreshButton {loading} onClick={fetchStats} ariaLabel="Actualiser" />
		{/snippet}
	</PageHeader>

	{#if loading && !stats}
		<div class="p-10 text-center text-slate-400">Chargement des métriques...</div>
	{:else if stats}
		<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
			<StatTile icon="clock" variant="primary" label="Uptime ({stats.nodeVersion})" value={formatUptime(stats.uptime)} />
			<StatTile icon="cpu" variant="warning" label="Heap utilisé (/{formatBytes(stats.memory.heapTotal)})" value={formatBytes(stats.memory.heapUsed)} />
			<StatTile icon="database" variant="neutral" label="Mémoire RSS" value={formatBytes(stats.memory.rss)} />
			<StatTile icon="hard-drive" variant="success" label="RAM OS libre (/{formatBytes(stats.os.totalmem)})" value={formatBytes(stats.os.freemem)} />
		</div>
	{/if}

	{#if canRunTasks}
		<SectionCard title="Tâches système" icon="terminal">
			<div class="space-y-4">
				<div class="flex flex-wrap gap-3">
					{#each SCRIPTS as s (s.id)}
						<Button
							variant="secondary"
							size="sm"
							loading={runningScript === s.id}
							disabled={runningScript !== null}
							onclick={() => runScript(s.id)}
						>
							{runningScript === s.id ? 'Exécution...' : s.label}
						</Button>
					{/each}
				</div>

				{#if scriptOutput}
					<div class="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 min-w-0">
						<p class="text-xs font-mono text-slate-400">
							Résultat : <strong class="text-white">{scriptOutput.script}</strong>
						</p>
						{#if scriptOutput.stdout}
							<pre class="text-xs text-emerald-300 overflow-x-auto max-w-full">{scriptOutput.stdout}</pre>
						{/if}
						{#if scriptOutput.stderr || scriptOutput.error}
							<pre class="text-xs text-rose-400 overflow-x-auto max-w-full">{scriptOutput.stderr || scriptOutput.error}</pre>
						{/if}
					</div>
				{/if}
			</div>
		</SectionCard>
	{/if}
</div>
