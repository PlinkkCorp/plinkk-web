<script lang="ts">
	import { Button, Callout, EmptyState } from '@kotbo/ui';
	import Head from '$lib/components/Head.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	let loading = false;
	let plinkkGems = data.plinkkGems;

	async function completeQuest(questId: string, actionUrl: string) {
		loading = true;
		try {
			const res = await fetch(`/api/quests/${questId}/complete`, {
				method: 'POST'
			});
			const result = await res.json();

			if (res.ok) {
				if (!result.alreadyCompleted) {
					plinkkGems += result.rewardGems;
				}
				const targetUrl = String(result.actionUrl || actionUrl || '').trim();
				if (/^https?:\/\//i.test(targetUrl)) {
					window.open(targetUrl, '_blank', 'noopener,noreferrer');
				}
			} else {
				alert(result.message || 'Erreur lors de la quête.');
			}
		} catch (err) {
			alert('Erreur réseau');
		} finally {
			loading = false;
		}
	}
</script>

<Head
	title="Partenaires & Plinkk Gems"
	description="Découvrez nos partenaires et gagnez des Plinkk Gems !"
/>

<div class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="max-w-7xl mx-auto pt-16 sm:pt-24 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8">
		<header class="text-center mb-12 sm:mb-16">
			<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-3">Partenaires & Récompenses</p>
			<h1 class="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#111113] dark:text-[#FAFAFA] mb-5 tracking-[-0.03em] leading-[1.08]">
				Soutenez nos
				<span class="text-[#2563EB] dark:text-[#3B82F6]">partenaires</span>
			</h1>
			<p class="text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] max-w-2xl mx-auto leading-relaxed">
				Remplissez des quêtes avec nos partenaires pour gagner des
				<strong class="text-[#111113] dark:text-[#FAFAFA] font-semibold">Plinkk Gems</strong>.
			</p>
		</header>

		{#if data.error}
			<div class="py-12">
				<Callout variant="danger">{data.error}</Callout>
			</div>
		{:else if data.partners.length === 0}
			<EmptyState
				title="Aucun partenaire"
				description="Revenez plus tard pour découvrir de nouvelles quêtes !"
				reason="accumulating"
			/>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{#each data.partners as partner (partner.id || partner.name)}
					<div class="min-w-0 bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] overflow-hidden flex flex-col group transition-colors hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]">
						<!-- Banner & Logo -->
						<div class="h-36 relative bg-[#F7F7F8] dark:bg-[#111114]">
							<div class="absolute inset-0 overflow-hidden">
								{#if partner.bannerUrl}
									<img
										src={partner.bannerUrl}
										alt="Banner"
										class="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-300"
									/>
								{:else}
									<div class="w-full h-full bg-[#F7F7F8] dark:bg-[#111114]"></div>
								{/if}
								<div class="absolute inset-0 bg-gradient-to-t from-[#FFFFFF] via-[#FFFFFF]/30 dark:from-[#16161A] dark:via-[#16161A]/35 to-transparent"></div>
							</div>

							<div class="absolute -bottom-6 left-6 z-10">
								<div class="partner-logo w-16 h-16 rounded-lg bg-[#FFFFFF] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272D] shadow-sm overflow-hidden flex items-center justify-center">
									{#if partner.logoUrl}
										<img src={partner.logoUrl} alt="Logo" class="w-full h-full object-contain p-2" />
									{:else}
										<span class="text-2xl font-bold text-[#71717A]">
											{partner.name.charAt(0).toUpperCase()}
										</span>
									{/if}
								</div>
							</div>
						</div>

						<div class="p-5 sm:p-6 pt-10 flex-1 flex flex-col relative text-[#111113] dark:text-[#FAFAFA] min-w-0">
							<h3 class="text-xl font-bold mb-2 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors break-words">
								{partner.name}
							</h3>
							<p class="text-sm text-[#52525B] dark:text-[#A1A1AA] mb-6 flex-1 leading-relaxed break-words">
								{partner.description || ''}
							</p>

							<div class="border-t border-[#ECECEF] dark:border-[#1F1F24] pt-4">
								<div class="space-y-2.5">
									{#each partner.quests as quest (quest.id)}
										{@const completed = data.userQuests.includes(quest.id)}
										<div class="p-3 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#27272D] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
											<div class="flex-1 min-w-0 text-left">
												<h4 class="text-sm font-medium text-[#111113] dark:text-[#FAFAFA] truncate">{quest.title}</h4>
											</div>
											<Button
												variant={completed ? 'secondary' : 'primary'}
												size="sm"
												disabled={completed || loading}
												onclick={() => !completed && completeQuest(quest.id, quest.actionUrl)}
											>
												{completed ? '✓ Quête accomplie' : `+${quest.rewardGems} Gems`}
											</Button>
										</div>
									{/each}
								</div>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.partner-logo {
			transition: transform 200ms ease;
		}
		.group:hover .partner-logo {
			transform: translateY(-2px);
		}
	}
</style>
