<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormInput, SectionCard, ToggleSwitch } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Paramètres du site"
		subtitle="Configurez les webhooks Discord et les options globales."
	/>

	<div class="space-y-6 max-w-3xl min-w-0">
		<SectionCard title="Webhooks Discord" icon="webhook">
			<div class="space-y-4">
				<div class="space-y-2">
					<label for="wh-pn" class="block text-xs font-medium text-slate-400">Webhook Patchnotes</label>
					<div class="flex flex-col sm:flex-row gap-2">
						<div class="flex-1 min-w-0">
							<FormInput
								id="wh-pn"
								type="url"
								bind:value={webhookPatchnotes}
								placeholder="https://discord.com/api/webhooks/..."
							/>
						</div>
						<div class="flex items-center gap-2 shrink-0">
							<Button
								variant="primary"
								size="sm"
								disabled={saving}
								onclick={() => updateSetting('discord_webhook_patchnotes', webhookPatchnotes)}
							>
								Enregistrer
							</Button>
							<Button
								variant="secondary"
								size="sm"
								loading={testing === 'patchnotes'}
								onclick={() => testWebhook(webhookPatchnotes, 'patchnotes')}
							>
								{testing === 'patchnotes' ? 'Test...' : 'Tester'}
							</Button>
						</div>
					</div>
				</div>

				<div class="space-y-2">
					<label for="wh-quota" class="block text-xs font-medium text-slate-400">Webhook Alertes Quota</label>
					<div class="flex flex-col sm:flex-row gap-2">
						<div class="flex-1 min-w-0">
							<FormInput
								id="wh-quota"
								type="url"
								bind:value={webhookQuota}
								placeholder="https://discord.com/api/webhooks/..."
							/>
						</div>
						<div class="flex items-center gap-2 shrink-0">
							<Button
								variant="primary"
								size="sm"
								disabled={saving}
								onclick={() => updateSetting('discord_webhook_quota_alerts', webhookQuota)}
							>
								Enregistrer
							</Button>
							<Button
								variant="secondary"
								size="sm"
								loading={testing === 'quota'}
								onclick={() => testWebhook(webhookQuota, 'quota')}
							>
								{testing === 'quota' ? 'Test...' : 'Tester'}
							</Button>
						</div>
					</div>
				</div>
			</div>
		</SectionCard>

		<SectionCard title="Options globales" icon="settings">
			<div class="space-y-4">
				<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
					<div class="min-w-0">
						<p class="text-sm font-semibold text-white">Alertes Discord activées</p>
						<p class="text-xs text-slate-400">Envoie les alertes système et quota sur Discord.</p>
					</div>
					<ToggleSwitch
						checked={discordAlertsEnabled}
						onToggle={(v) => {
							discordAlertsEnabled = v;
							updateSetting('discord_alerts_enabled', String(v));
						}}
						ariaLabel="Alertes Discord activées"
					/>
				</label>

				<label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 cursor-pointer">
					<div class="min-w-0">
						<p class="text-sm font-semibold text-white">Mode économie d'emails</p>
						<p class="text-xs text-slate-400">Réduit les envois d'emails non essentiels pour préserver le quota.</p>
					</div>
					<ToggleSwitch
						checked={emailEconomyMode}
						onToggle={(v) => {
							emailEconomyMode = v;
							updateSetting('email_economy_mode_enabled', String(v));
						}}
						ariaLabel="Mode économie d'emails"
					/>
				</label>
			</div>
		</SectionCard>
	</div>
</div>
