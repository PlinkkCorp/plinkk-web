<script lang="ts">
	import { env } from '$env/dynamic/public';
	import Head from '$lib/components/Head.svelte';

	const dashboardUrl = env.PUBLIC_DASHBOARD_URL || 'https://dash.plinkk.fr';

	const features = [
		{
			tag: 'Identité',
			title: 'Multi-pages',
			description:
				'Créez plusieurs pages Plinkk depuis un seul compte : 1 incluse en gratuit, 2 en Premium, et ajoutez-en à la carte selon vos projets.'
		},
		{
			tag: 'Design',
			title: 'Thèmes sur mesure',
			description:
				'Ajustez palette, typographie, disposition des blocs et arrière-plans pour concevoir une page parfaitement alignée avec votre univers.'
		},
		{
			tag: 'Analytique',
			title: 'Statistiques temps réel',
			description:
				'Suivez vos vues, vos clics par lien, vos sources de trafic et vos performances quotidiennes depuis un tableau de bord clair.'
		},
		{
			tag: 'Partage',
			title: 'QR codes & Redirections',
			description:
				'Générez un QR code prêt à imprimer pour chaque page et configurez des liens courts ou des redirections directes en un clic.'
		},
		{
			tag: 'Confiance',
			title: 'Open Source & Vie privée',
			description:
				'Architecture ouverte, zéro publicité et respect strict des visiteurs : aucune revente de données ni traqueur intrusif.'
		},
		{
			tag: 'Publication',
			title: 'Liens programmés',
			description:
				'Planifiez l’affichage et l’expiration automatique de vos liens pour vos sorties, événements, lives ou campagnes limitées.'
		}
	];
</script>

<Head
	title="Fonctionnalités"
	description="Thèmes personnalisables, statistiques de clics, QR codes et redirections intégrés dans Plinkk."
	canonical="https://plinkk.fr/features"
/>

<div class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
		<!-- Hero -->
		<header class="max-w-3xl">
			<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-3">Toutes les fonctionnalités</p>
			<h1 class="text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#111113] dark:text-[#FAFAFA] sm:text-5xl lg:text-6xl">
				Tout ce qu'il faut pour
				<span class="text-[#2563EB] dark:text-[#3B82F6]">votre page de liens.</span>
			</h1>
			<p class="mt-6 text-base sm:text-lg leading-relaxed text-[#52525B] dark:text-[#A1A1AA] max-w-2xl">
				Personnalisez votre thème, organisez vos destinations et suivez vos clics et redirections depuis un tableau de bord épuré.
			</p>
			<div class="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
				<a
					href="{dashboardUrl}/login#signup"
					class="rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-6 py-3 text-center text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
				>
					Commencer gratuitement
				</a>
				<a
					href="/pricing"
					class="rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] px-6 py-3 text-center text-sm font-semibold text-[#111113] dark:text-[#FAFAFA] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#202026] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
				>
					Voir les tarifs
				</a>
			</div>
		</header>

		<!-- Architectural Grid -->
		<section class="mt-16 sm:mt-24 pt-12 border-t border-[#ECECEF] dark:border-[#1F1F24]">
			<div class="mb-10">
				<h2 class="text-2xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA] sm:text-3xl">
					Votre page, votre identité
				</h2>
				<p class="mt-2 text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-xl">
					Adaptez les couleurs, la mise en page et les outils de partage à votre projet.
				</p>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
				{#each features as feature (feature.title)}
					<article class="feat-card flex flex-col justify-between rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-6 sm:p-7 hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]">
						<div>
							<span class="inline-flex items-center rounded-md bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
								{feature.tag}
							</span>
							<h3 class="mt-4 text-lg font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">{feature.title}</h3>
							<p class="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
								{feature.description}
							</p>
						</div>
					</article>
				{/each}
			</div>
		</section>

		<!-- Bottom CTA Panel -->
		<section class="mt-16 sm:mt-24 rounded-lg bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
			<div class="max-w-xl">
				<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">Prêt en deux minutes</p>
				<h2 class="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">
					Lancez votre page Plinkk dès aujourd'hui.
				</h2>
				<p class="mt-2.5 text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA]">
					Gratuit, sans carte bancaire et personnalisable immédiatement depuis votre navigateur.
				</p>
			</div>
			<div class="flex flex-col sm:flex-row gap-3 shrink-0">
				<a
					href="{dashboardUrl}/login#signup"
					class="rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-6 py-3 text-center text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]"
				>
					Créer mon Plinkk
				</a>
				<a
					href="/docs"
					class="rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] px-6 py-3 text-center text-sm font-medium text-[#111113] dark:text-[#FAFAFA] transition-colors hover:bg-[#F1F1F4] dark:hover:bg-[#202026]"
				>
					Lire la documentation
				</a>
			</div>
		</section>
	</div>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.feat-card {
			transition: transform 200ms ease, border-color 200ms ease;
		}
		.feat-card:hover {
			transform: translateY(-2px);
		}
	}
</style>
