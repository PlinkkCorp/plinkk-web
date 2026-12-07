<script lang="ts">
	import { onMount } from 'svelte';
	import { env } from '$env/dynamic/public';
	import Head from '$lib/components/Head.svelte';
	import type { PageData } from './$types.js';

	export let data: PageData;

	const dashboardUrl = env.PUBLIC_DASHBOARD_URL || 'https://dash.plinkk.fr';
	let email = '';

	const previewLinks = [
		{ title: 'Mon portfolio', subtitle: 'exemple.fr' },
		{ title: 'Dernier article', subtitle: 'blog.exemple.fr' },
		{ title: 'Prendre rendez-vous', subtitle: 'cal.exemple.fr' },
		{ title: 'Code & Open Source', subtitle: 'github.com/PlinkkCorp' }
	];

	const valueProps = [
		{
			title: 'Open Source',
			description: 'Code transparent, auditable et développé avec la communauté. Vos données restent les vôtres.'
		},
		{
			title: 'Rapide & Léger',
			description: 'Des pages livrées en quelques millisecondes, pensées pour convertir dès le premier clic sur mobile.'
		},
		{
			title: 'Sans Publicité',
			description: 'Aucun bandeau tiers, aucun traqueur intrusif. Uniquement vos liens, votre univers et vos visiteurs.'
		}
	];

	function handleSignup() {
		const target = email.trim()
			? `${dashboardUrl}/login?email=${encodeURIComponent(email.trim())}#signup`
			: `${dashboardUrl}/login#signup`;
		window.location.href = target;
	}

	onMount(() => {
		const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const counters = document.querySelectorAll<HTMLElement>('.counter');

		if (prefersReduced) {
			counters.forEach((el) => {
				const target = parseInt(el.getAttribute('data-target') || '0', 10);
				el.textContent = target.toLocaleString('fr-FR');
			});
			return;
		}

		const countObserver = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (!entry.isIntersecting) return;
					const el = entry.target as HTMLElement;
					const target = parseInt(el.getAttribute('data-target') || '0', 10);
					const duration = 900;
					const start = performance.now();

					const step = (now: number) => {
						const progress = Math.min((now - start) / duration, 1);
						const eased = 1 - Math.pow(1 - progress, 3);
						el.textContent = Math.round(target * eased).toLocaleString('fr-FR');
						if (progress < 1) {
							requestAnimationFrame(step);
						} else {
							el.textContent = target.toLocaleString('fr-FR');
						}
					};

					requestAnimationFrame(step);
					countObserver.unobserve(el);
				});
			},
			{ threshold: 0.4 }
		);

		counters.forEach((el) => countObserver.observe(el));

		return () => countObserver.disconnect();
	});
</script>

<Head
	title="Plinkk | Vos liens sur une seule page"
	description="Votre page de liens open source, prête en deux minutes et sans publicité."
/>

<div class="bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<!-- Asymmetric Swiss Hero -->
	<section class="border-b border-[#ECECEF] dark:border-[#1F1F24]">
		<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
			<div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
				<!-- Left Column: Copy & Signup -->
				<div class="lg:col-span-7 space-y-6">
					<h1 class="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#111113] dark:text-[#FAFAFA]">
						Tous vos liens sur une seule page.
						<span class="block mt-1 text-[#2563EB] dark:text-[#3B82F6]">
							Rapide et à votre image.
						</span>
					</h1>

					<p class="max-w-xl text-base sm:text-lg leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
						Rassemblez vos réseaux, vos créations et vos projets sur une page légère, élégante et simple à personnaliser — prête en deux minutes.
					</p>

					<!-- Clean Signup Form -->
					<form on:submit|preventDefault={handleSignup} class="max-w-lg pt-2">
						<div class="flex flex-col sm:flex-row gap-2 p-1.5 rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] border border-[#D4D4D8] dark:border-[#3F3F46] shadow-[0_1px_2px_rgba(17,17,19,0.04)] focus-within:border-[#2563EB] dark:focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#EFF6FF] dark:focus-within:ring-[#3B82F6]/20 transition-all">
							<label for="hero-email" class="sr-only">Adresse e-mail</label>
							<input
								id="hero-email"
								type="email"
								bind:value={email}
								required
								placeholder="vous@exemple.com"
								class="flex-1 min-w-0 rounded-md bg-transparent px-3.5 py-2.5 text-sm text-[#111113] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
							/>
							<button
								type="submit"
								class="shrink-0 rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] cursor-pointer"
							>
								Créer mon Plinkk
							</button>
						</div>
					</form>

					<!-- Clean Inter Sans Trust Items -->
					<div class="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-[#52525B] dark:text-[#A1A1AA]">
						<span class="inline-flex items-center gap-2">
							<svg class="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
								<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
							</svg>
							Gratuit pour commencer
						</span>
						<span class="inline-flex items-center gap-2">
							<svg class="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
								<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
							</svg>
							Prêt en 2 minutes
						</span>
						<span class="inline-flex items-center gap-2">
							<svg class="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
								<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
							</svg>
							Open source
						</span>
					</div>
				</div>

				<!-- Right Column: Clean Floating Mobile Creator Card on Soft Neutral Surface -->
				<div class="lg:col-span-5">
					<div class="rounded-lg bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#1F1F24] p-5 sm:p-8">
						<div class="mx-auto max-w-sm rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_8px_30px_rgba(17,17,19,0.06)] dark:shadow-none p-6">
							<div class="flex flex-col items-center text-center">
								<div class="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-lg font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
									PD
								</div>
								<h2 class="mt-3.5 text-lg font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">Plinkk Démo</h2>
								<p class="text-xs font-medium text-[#71717A]">plinkk.fr/demo</p>
								<p class="mt-2.5 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
									Page de démonstration — tous vos liens au même endroit.
								</p>
							</div>

							<div class="mt-6 space-y-2.5">
								{#each previewLinks as item (item.title)}
									<div class="preview-row flex items-center justify-between gap-3 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#27272D] px-4 py-3 hover:bg-[#F1F1F4] dark:hover:bg-[#202026] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]">
										<div class="min-w-0 text-left">
											<p class="text-sm font-semibold text-[#111113] dark:text-[#FAFAFA] truncate">{item.title}</p>
											<p class="text-xs text-[#71717A] truncate">{item.subtitle}</p>
										</div>
										<svg class="h-4 w-4 shrink-0 text-[#71717A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
											<path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M17 7H8M17 7v9" />
										</svg>
									</div>
								{/each}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Architectural Stats Strip -->
	<section class="border-b border-[#ECECEF] dark:border-[#1F1F24] bg-[#F7F7F8] dark:bg-[#111114]">
		<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E2E6] dark:divide-[#1F1F24]">
				<div class="py-10 sm:py-12 md:pr-8">
					<p class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Communauté</p>
					<p
						class="mt-2.5 text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#111113] dark:text-[#FAFAFA] counter"
						data-target={data.userCount}
					>
						{(data.userCount ?? 0).toLocaleString('fr-FR')}
					</p>
					<p class="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">Créateurs actifs</p>
				</div>

				<div class="py-10 sm:py-12 md:px-8">
					<p class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Contenu</p>
					<p
						class="mt-2.5 text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#111113] dark:text-[#FAFAFA] counter"
						data-target={data.linkCount}
					>
						{(data.linkCount ?? 0).toLocaleString('fr-FR')}
					</p>
					<p class="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">Liens partagés</p>
				</div>

				<div class="py-10 sm:py-12 md:pl-8">
					<p class="text-xs font-semibold uppercase tracking-wider text-[#71717A]">Audience</p>
					<p
						class="mt-2.5 text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#111113] dark:text-[#FAFAFA] counter"
						data-target={data.totalViews}
					>
						{(data.totalViews ?? 0).toLocaleString('fr-FR')}
					</p>
					<p class="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">Vues totales</p>
				</div>
			</div>
		</div>
	</section>

	<!-- 3-Card Value Proposition Strip -->
	<section class="py-16 sm:py-24 bg-[#FFFFFF] dark:bg-[#09090B]">
		<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
				<div>
					<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">Pourquoi Plinkk</p>
					<h2 class="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">
						Conçu pour durer, pensé pour la vitesse.
					</h2>
				</div>
				<a
					href="/features"
					class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors"
				>
					<span>Explorer les fonctionnalités</span>
					<span aria-hidden="true">→</span>
				</a>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-3 gap-5">
				{#each valueProps as item (item.title)}
					<div class="rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-6 sm:p-8 hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
						<h3 class="text-lg font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">{item.title}</h3>
						<p class="mt-2.5 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">{item.description}</p>
					</div>
				{/each}
			</div>
		</div>
	</section>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.preview-row {
			transition: border-color 180ms ease, background-color 180ms ease, transform 180ms ease;
		}
		.preview-row:hover {
			transform: translateY(-1px);
		}
	}
</style>
