<script lang="ts">
	import EmailVerificationBanner from '$lib/components/EmailVerificationBanner.svelte';
	import OnboardingModal from '$lib/components/OnboardingModal.svelte';

	export let data;

	$: ({ user, plinkk, stats, links, frontendUrl } = data);

	const fmt = new Intl.NumberFormat('fr-FR');
</script>

<OnboardingModal {user} plinkkUrl="{frontendUrl}/p/{plinkk?.slug || user?.id}" />

<div class="space-y-8 min-w-0">
	<EmailVerificationBanner {user} />

	{#if !user.isPremium}
		<div class="rounded-lg border border-[#BFDBFE] dark:border-[#3B82F6]/30 bg-[#EFF6FF] dark:bg-[#3B82F6]/14 p-5">
			<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
				<div class="flex items-center gap-4">
					<div class="w-10 h-10 rounded-md bg-[#FFFFFF] dark:bg-[#16161A] border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
						<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
							<path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
						</svg>
					</div>
					<div>
						<p class="text-sm font-semibold text-[#111113] dark:text-[#FAFAFA]">Passez à Plinkk Premium</p>
						<p class="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">Plus de pages, des thèmes exclusifs et des stats avancées dès 4,99 €/mois.</p>
					</div>
				</div>
				<div class="flex items-center gap-3 shrink-0">
					<a href="/premium" class="px-4 py-2.5 rounded-md bg-[#111113] hover:bg-[#27272A] text-[#FFFFFF] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] dark:text-[#09090B] text-sm font-semibold transition-colors whitespace-nowrap">
						Passer à Premium →
					</a>
				</div>
			</div>
		</div>
	{/if}

	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF] dark:bg-[#16161A] p-5 sm:p-7 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
		<div class="min-w-0">
			<h1 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-2xl sm:text-3xl font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA] mb-1.5 break-words">Bonjour, <span class="text-[#1D4ED8] dark:text-[#60A5FA]">{user?.userName || 'Créateur'}</span></h1>
			<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm sm:text-base">Consultez vos statistiques et gérez vos liens.</p>
		</div>
		<div class="flex flex-wrap gap-2.5">
			<a href="/p/{plinkk?.slug || user?.id}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#16161A] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] text-[#111113] dark:text-[#FAFAFA] text-sm font-medium rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] transition-colors flex items-center gap-2">
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
					<polyline points="15 3 21 3 21 9"></polyline>
					<line x1="10" y1="14" x2="21" y2="3"></line>
				</svg>
				Voir ma page
			</a>
			<button on:click={() => navigator.clipboard.writeText(`${frontendUrl}/p/${plinkk?.slug || user?.id}`)} class="px-4 py-2.5 bg-[#111113] hover:bg-[#27272A] text-[#FFFFFF] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] dark:text-[#09090B] text-sm font-semibold rounded-md transition-colors flex items-center gap-2">
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
					<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
				</svg>
				Copier le lien
			</button>
		</div>
	</div>

	<div class="grid grid-cols-1 xl:grid-cols-2 gap-8">
		<div class="space-y-8 min-w-0">
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
				<div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] p-5 sm:p-6 rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
					<div class="flex items-center justify-between mb-4">
						<div class="p-2.5 bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] rounded-md text-[#52525B] dark:text-[#A1A1AA]">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
								<circle cx="12" cy="12" r="3"></circle>
							</svg>
						</div>
					</div>
					<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm font-medium">Vues totales</p>
					<h3 class="tabular-nums text-2xl sm:text-3xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-tight mt-1">{fmt.format(stats?.views ?? "0")}</h3>
				</div>
				<div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] p-5 sm:p-6 rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
					<div class="flex items-center justify-between mb-4">
						<div class="p-2.5 bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] rounded-md text-[#52525B] dark:text-[#A1A1AA]">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
								<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
							</svg>
						</div>
					</div>
					<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm font-medium">Clics totaux</p>
					<h3 class="tabular-nums text-2xl sm:text-3xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-tight mt-1">{fmt.format(stats?.clicks ?? "0")}</h3>
				</div>
				<div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] p-5 sm:p-6 rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
					<div class="flex items-center justify-between mb-4">
						<div class="p-2.5 bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] rounded-md text-[#52525B] dark:text-[#A1A1AA]">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M12 20v-6M6 20V10M18 20V4"></path>
							</svg>
						</div>
					</div>
					<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm font-medium">Taux de clic (CTR)</p>
					<h3 class="tabular-nums text-2xl sm:text-3xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-tight mt-1">{stats?.ctr}</h3>
				</div>
			</div>

			<div>
				<h2 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-base font-semibold text-[#111113] dark:text-[#FAFAFA] mb-3.5">Actions rapides</h2>
				<div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
					<a href="/edit" class="group flex flex-col items-center justify-center p-5 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:border-[#BFDBFE] dark:hover:border-[#3B82F6]/30 transition-colors cursor-pointer">
						<div class="w-11 h-11 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] text-[#52525B] dark:text-[#A1A1AA] group-hover:bg-[#EFF6FF] dark:group-hover:bg-[#3B82F6]/14 group-hover:border-[#BFDBFE] dark:group-hover:border-[#3B82F6]/30 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] flex items-center justify-center mb-3 transition-colors">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M5 12h14"></path>
								<path d="M12 5v14"></path>
							</svg>
						</div>
						<span class="text-sm text-center font-medium text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#111113] dark:group-hover:text-[#FAFAFA] transition-colors">Ajouter un lien</span>
					</a>
					<a href="/edit?tab=appearance" class="group flex flex-col items-center justify-center p-5 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:border-[#BFDBFE] dark:hover:border-[#3B82F6]/30 transition-colors cursor-pointer">
						<div class="w-11 h-11 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] text-[#52525B] dark:text-[#A1A1AA] group-hover:bg-[#EFF6FF] dark:group-hover:bg-[#3B82F6]/14 group-hover:border-[#BFDBFE] dark:group-hover:border-[#3B82F6]/30 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] flex items-center justify-center mb-3 transition-colors">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
							</svg>
						</div>
						<span class="text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#111113] dark:group-hover:text-[#FAFAFA] transition-colors">Apparence</span>
					</a>
					<a href="/stats" class="group flex flex-col items-center justify-center p-5 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:border-[#BFDBFE] dark:hover:border-[#3B82F6]/30 transition-colors cursor-pointer">
						<div class="w-11 h-11 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] text-[#52525B] dark:text-[#A1A1AA] group-hover:bg-[#EFF6FF] dark:group-hover:bg-[#3B82F6]/14 group-hover:border-[#BFDBFE] dark:group-hover:border-[#3B82F6]/30 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] flex items-center justify-center mb-3 transition-colors">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<line x1="18" y1="20" x2="18" y2="10"></line>
								<line x1="12" y1="20" x2="12" y2="4"></line>
								<line x1="6" y1="20" x2="6" y2="14"></line>
							</svg>
						</div>
						<span class="text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#111113] dark:group-hover:text-[#FAFAFA] transition-colors">Statistiques</span>
					</a>
					<a href="/account" class="group flex flex-col items-center justify-center p-5 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:border-[#BFDBFE] dark:hover:border-[#3B82F6]/30 transition-colors cursor-pointer">
						<div class="w-11 h-11 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] text-[#52525B] dark:text-[#A1A1AA] group-hover:bg-[#EFF6FF] dark:group-hover:bg-[#3B82F6]/14 group-hover:border-[#BFDBFE] dark:group-hover:border-[#3B82F6]/30 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] flex items-center justify-center mb-3 transition-colors">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
								<circle cx="12" cy="12" r="3"></circle>
							</svg>
						</div>
						<span class="text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#111113] dark:group-hover:text-[#FAFAFA] transition-colors">Paramètres</span>
					</a>
				</div>
			</div>

			<div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] overflow-hidden">
				<div class="p-4 sm:p-5 border-b border-[#ECECEF] dark:border-[#1F1F24] flex flex-wrap justify-between items-center gap-3">
					<h3 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] font-semibold text-[#111113] dark:text-[#FAFAFA] text-base">Vos liens performants</h3>
					<a href="/edit" class="text-sm text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] font-medium transition-colors">Voir tout →</a>
				</div>
				<div class="overflow-x-auto">
					<table class="w-full text-left">
						<thead class="bg-[#F7F7F8] dark:bg-[#111114] text-xs font-semibold text-[#71717A] border-b border-[#ECECEF] dark:border-[#1F1F24]">
							<tr>
								<th class="px-5 py-3">Titre</th>
								<th class="px-5 py-3">Lien</th>
								<th class="px-5 py-3 text-right">Clics</th>
								<th class="px-5 py-3 text-right">Statut</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[#ECECEF] dark:divide-[#1F1F24] text-sm">
							{#each links as link}
								<tr class="hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors">
									<td class="px-5 py-3.5 font-medium text-[#111113] dark:text-[#FAFAFA]">{link.text || 'Sans titre'}</td>
									<td class="px-5 py-3.5 text-[#52525B] dark:text-[#A1A1AA] text-xs truncate max-w-50">{link.url}</td>
									<td class="px-5 py-3.5 text-right text-[#111113] dark:text-[#FAFAFA] tabular-nums font-medium">{link.clicks || 0}</td>
									<td class="px-5 py-3.5 text-right">
										<span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#F0FDF4] dark:bg-[#22C55E]/12 text-[#15803D] dark:text-[#4ADE80] border border-[#BBF7D0] dark:border-[#22C55E]/28">Actif</span>
									</td>
								</tr>
							{:else}
								<tr>
									<td colspan="4" class="px-5 py-12 text-center text-[#71717A]">
										<div class="flex flex-col items-center justify-center">
											<div class="w-11 h-11 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] flex items-center justify-center mb-3 text-[#71717A]">
												<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
													<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
													<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
												</svg>
											</div>
											<p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">Aucun lien pour le moment.</p>
											<a href="/edit" class="mt-2 text-sm text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-medium">Ajouter votre premier lien</a>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		</div>

		<div class="min-w-0">
			<div class="sticky top-8">
				<div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-5 sm:p-6 shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
					<div class="flex items-center justify-between mb-6">
						<h3 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-base font-semibold text-[#111113] dark:text-[#FAFAFA]">Aperçu mobile</h3>
						<a href="/p/{plinkk?.slug || user?.id}" target="_blank" rel="noopener noreferrer" class="p-2 bg-[#F7F7F8] dark:bg-[#111114] hover:bg-[#F1F1F4] dark:hover:bg-[#202026] border border-[#E4E4E7] dark:border-[#27272D] rounded-md text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors" aria-label="Aller sur la page">
							<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
								<polyline points="15 3 21 3 21 9"></polyline>
								<line x1="10" y1="14" x2="21" y2="3"></line>
							</svg>
						</a>
					</div>

					<div class="relative mx-auto border-[#111113] bg-[#111113] dark:border-[#27272D] dark:bg-[#09090B] border-10 rounded-[2.75rem] h-135 sm:h-150 w-full max-w-75 shadow-lg shadow-black/10 dark:shadow-black/50 ring-1 ring-[#E4E4E7] dark:ring-[#27272D]">
						<div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-1/3 h-6 bg-[#111113] dark:bg-[#09090B] rounded-b-2xl z-20"></div>

						<div class="w-full h-full rounded-[2.15rem] overflow-hidden bg-white relative z-10">
							<iframe src="{frontendUrl}/p/{plinkk?.slug || user?.id}?preview=1" class="w-full h-full border-0 no-scrollbar" title="Preview"></iframe>
						</div>
					</div>

					<div class="mt-5 text-center">
						<p class="text-xs text-[#71717A]">L'aperçu se met à jour automatiquement</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>
