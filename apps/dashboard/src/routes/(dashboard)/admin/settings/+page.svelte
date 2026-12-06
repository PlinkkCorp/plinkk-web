<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let webhookPatchnotes = $state(data.settings.discord_webhook_patchnotes || '');
	let webhookQuota = $state(data.settings.discord_webhook_quota_alerts || '');
	let discordAlertsEnabled = $state(data.settings.discord_alerts_enabled !== 'false');
	let emailEconomyMode = $state(data.settings.email_economy_mode_enabled === 'true');
	let saving = $state(false);
	let testing = $state<string | null>(null);

	async function updateSetting(key: string, value: string) {
		saving = true;
		try {
			const res = await fetch('/admin/settings/update', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ key, value })
			});
			if (res.ok) {
				toast.show('Paramètre enregistré', 'success');
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la sauvegarde', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			saving = false;
		}
	}

	async function testWebhook(webhookUrl: string, type: 'patchnotes' | 'quota') {
		if (!webhookUrl.trim()) {
			toast.show('URL webhook requise', 'error');
			return;
		}
		testing = type;
		try {
			const res = await fetch('/admin/settings/test-webhook', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ webhookUrl: webhookUrl.trim(), type })
			});
			if (res.ok) {
				toast.show('Message test envoyé sur Discord !', 'success');
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Échec du test webhook', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			testing = null;
		}
	}
</script>

<svelte:head>
	<title>Paramètres du site — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Paramètres du site"
		subtitle="Configurez les webhooks Discord et les options globales."
	/>

	<div class="space-y-6 max-w-3xl">
		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
			<h2 class="font-bold text-white text-lg">Webhooks Discord</h2>

			<div class="space-y-2">
				<label for="wh-pn" class="block text-xs font-medium text-slate-400">Webhook Patchnotes</label>
				<div class="flex flex-col sm:flex-row gap-2">
					<input
						id="wh-pn"
						type="url"
						bind:value={webhookPatchnotes}
						placeholder="https://discord.com/api/webhooks/..."
						class="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					/>
					<button
						type="button"
						disabled={saving}
						onclick={() => updateSetting('discord_webhook_patchnotes', webhookPatchnotes)}
						class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
					>
						Enregistrer
					</button>
					<button
						type="button"
						disabled={testing === 'patchnotes'}
						onclick={() => testWebhook(webhookPatchnotes, 'patchnotes')}
						class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
					>
						{testing === 'patchnotes' ? 'Test...' : 'Tester'}
					</button>
				</div>
			</div>

			<div class="space-y-2">
				<label for="wh-quota" class="block text-xs font-medium text-slate-400">Webhook Alertes Quota</label>
				<div class="flex flex-col sm:flex-row gap-2">
					<input
						id="wh-quota"
						type="url"
						bind:value={webhookQuota}
						placeholder="https://discord.com/api/webhooks/..."
						class="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					/>
					<button
						type="button"
						disabled={saving}
						onclick={() => updateSetting('discord_webhook_quota_alerts', webhookQuota)}
						class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
					>
						Enregistrer
					</button>
					<button
						type="button"
						disabled={testing === 'quota'}
						onclick={() => testWebhook(webhookQuota, 'quota')}
						class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
					>
						{testing === 'quota' ? 'Test...' : 'Tester'}
					</button>
				</div>
			</div>
		</div>

		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
			<h2 class="font-bold text-white text-lg">Options globales</h2>

			<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
				<div>
					<p class="text-sm font-semibold text-white">Alertes Discord activées</p>
					<p class="text-xs text-slate-400">Envoie les alertes système et quota sur Discord.</p>
				</div>
				<input
					type="checkbox"
					bind:checked={discordAlertsEnabled}
					onchange={() => updateSetting('discord_alerts_enabled', String(discordAlertsEnabled))}
					class="w-5 h-5 rounded accent-violet-600"
				/>
			</label>

			<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
				<div>
					<p class="text-sm font-semibold text-white">Mode économie d'emails</p>
					<p class="text-xs text-slate-400">Réduit les envois d'emails non essentiels pour préserver le quota.</p>
				</div>
				<input
					type="checkbox"
					bind:checked={emailEconomyMode}
					onchange={() => updateSetting('email_economy_mode_enabled', String(emailEconomyMode))}
					class="w-5 h-5 rounded accent-violet-600"
				/>
			</label>
		</div>
	</div>
</div>
