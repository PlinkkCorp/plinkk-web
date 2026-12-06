<script lang="ts">
	type Props = {
		dashboardUrl?: string;
	};

	type Plan = {
		name: string;
		price: string;
		period: string;
		note?: string;
		badge?: string;
		tone: "free" | "monthly" | "yearly" | "lifetime";
		features: string[];
	};

	let { dashboardUrl = "https://dash.plinkk.fr" }: Props = $props();
	let dashboardBase = $derived(dashboardUrl.replace(/\/+$/, ""));

	const plans: Plan[] = [
		{
			name: "Gratuit",
			price: "0 €",
			period: "toujours",
			tone: "free",
			features: ["1 page Plinkk", "Liens illimités", "Thèmes de base", "Stats 7 jours", "1 redirection"]
		},
		{
			name: "Mensuel",
			price: "4,99 €",
			period: "mois",
			badge: "Populaire",
			tone: "monthly",
			features: [
				"5 pages Plinkk",
				"10 redirections",
				"Tous les thèmes",
				"Stats 365 jours",
				"Stats avancées et précision fine",
				"Extensions modulables",
				"Badge Premium"
			]
		},
		{
			name: "Annuel",
			price: "49,90 €",
			period: "an",
			note: "Environ 4,16 €/mois — 2 mois offerts",
			badge: "-17 %",
			tone: "yearly",
			features: ["Tout le plan Mensuel", "Extensions incluses", "Support prioritaire"]
		},
		{
			name: "Lifetime",
			price: "75 €",
			period: "une fois",
			note: "Paiement unique, accès à vie",
			badge: "À vie",
			tone: "lifetime",
			features: ["Tout inclus, pour toujours", "Futures fonctionnalités", "Aucun renouvellement"]
		}
	];

	const comparison: { feature: string; free: string; premium: string }[] = [
		{ feature: "Pages Plinkk", free: "1", premium: "2" },
		{ feature: "Redirections", free: "5", premium: "10" },
		{ feature: "QR codes personnalisés", free: "10", premium: "20" },
		{ feature: "Statistiques en temps réel", free: "30 jours", premium: "365 jours" },
		{ feature: "Tendances détaillées et exports", free: "no", premium: "yes" },
		{ feature: "Précision avancée", free: "no", premium: "yes" },
		{ feature: "Sélecteur de dates avancé", free: "no", premium: "yes" },
		{ feature: "Création de thèmes personnalisés", free: "10", premium: "20" },
		{ feature: "Cosmétiques : bannières GIF / image", free: "no", premium: "yes" },
		{ feature: "Plinkk protégé par mot de passe", free: "no", premium: "yes" },
		{ feature: "Liens programmés", free: "yes", premium: "yes" },
		{ feature: "Export CSV", free: "no", premium: "yes" },
		{ feature: "Support prioritaire", free: "no", premium: "yes" }
	];

	const extensions = [
		{
			title: "Pages Plinkk supplémentaires",
			detail: "Ajoutez autant de pages que vous voulez.",
			price: "1 €",
			unit: "par page et par mois",
			description: "Gérez plusieurs projets, marques ou identités avec des pages supplémentaires."
		},
		{
			title: "Packs de redirections",
			detail: "Par packs de 5 redirections.",
			price: "1 €",
			unit: "par pack et par mois",
			description: "Raccourcissez encore plus de liens pour partager vos contenus."
		},
		{
			title: "Packs de QR codes",
			detail: "Par packs de 5 QR codes.",
			price: "1 €",
			unit: "par pack et par mois",
			description: "Créez des QR codes personnalisés pour vos supports physiques et vos partages."
		}
	];

	const questions = [
		{
			question: "Puis-je annuler à tout moment ?",
			answer:
				"Oui. Vous pouvez résilier votre abonnement Premium à tout moment. Vous conserverez l'accès aux fonctionnalités Premium jusqu'à la fin de votre période de facturation."
		},
		{
			question: "Que se passe-t-il si je dépasse les limites après résiliation ?",
			answer:
				"Vos pages et redirections existantes ne seront pas supprimées. Vous ne pourrez simplement plus en créer de nouvelles jusqu'à repasser sous les limites du plan gratuit."
		},
		{
			question: "Quels moyens de paiement acceptez-vous ?",
			answer: "Nous acceptons les cartes bancaires (Visa, Mastercard) et PayPal. Le paiement est sécurisé et chiffré."
		}
	];
</script>

<div class="pricing-page">
	<section class="plans" id="plans" aria-labelledby="plans-title">
		<header class="section-heading">
			<p class="eyebrow">Tarifs</p>
			<h2 id="plans-title">Choisissez votre formule</h2>
			<p>Un plan gratuit pour démarrer, des options Premium pour aller plus loin.</p>
		</header>

		<div class="plan-grid">
			{#each plans as plan (plan.name)}
				<article class={`plan-card plan-card--${plan.tone}`}>
					{#if plan.badge}
						<span class="plan-badge">{plan.badge}</span>
					{/if}
					<div class="plan-title">
						<h3>{plan.name}</h3>
					</div>
					<p class="plan-price">
						<strong>{plan.price}</strong>
						<span>/ {plan.period}</span>
					</p>
					{#if plan.note}
						<p class="plan-note">{plan.note}</p>
					{/if}
					<ul>
						{#each plan.features as feature (feature)}
							<li><span aria-hidden="true">✓</span>{feature}</li>
						{/each}
					</ul>
					<a
						class="plan-action"
						href={`${dashboardBase}${plan.tone === "free" ? "/login#signup" : "/premium/configure"}`}
					>
						{plan.tone === "free" ? "Commencer" : "Choisir ce plan"}
					</a>
				</article>
			{/each}
		</div>
	</section>

	<section class="panel comparison-panel" aria-labelledby="comparison-title">
		<header class="panel-heading">
			<h2 id="comparison-title">Comparaison détaillée</h2>
			<p>Découvrez tout ce qui est inclus dans chaque offre.</p>
		</header>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keep the overflow area keyboard-scrollable) -->
		<div
			class="table-scroll"
			role="region"
			tabindex="0"
			aria-label="Tableau des fonctionnalités, défilable horizontalement"
		>
			<table>
				<caption>Fonctionnalités incluses dans les plans Gratuit et Premium</caption>
				<thead>
					<tr>
						<th scope="col">Fonctionnalité</th>
						<th scope="col">Gratuit</th>
						<th scope="col" class="premium-column">Premium</th>
					</tr>
				</thead>
				<tbody>
					{#each comparison as row (row.feature)}
						<tr>
							<th scope="row">{row.feature}</th>
							<td>
								{#if row.free === "yes"}
									<span class="included" aria-label="Inclus">✓</span>
								{:else if row.free === "no"}
									<span class="not-included" aria-label="Non inclus">—</span>
								{:else}
									{row.free}
								{/if}
							</td>
							<td class="premium-column">
								{#if row.premium === "yes"}
									<span class="included" aria-label="Inclus">✓</span>
								{:else}
									{row.premium}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="comparison-note">
			<strong>Besoin de plus ?</strong> Avec Premium, ajoutez des pages Plinkk supplémentaires (1 €/page/mois)
			et des packs de 5 redirections (1 €/pack/mois).
		</p>
		<div class="comparison-action">
			<a href={`${dashboardBase}/premium/configure`}>Débloquer le Premium</a>
		</div>
	</section>

	<section class="extension-grid" aria-label="Extensions disponibles">
		{#each extensions as extension (extension.title)}
			<article class="extension-card">
				<h2>{extension.title}</h2>
				<p class="extension-detail">{extension.detail}</p>
				<p class="extension-price"><strong>{extension.price}</strong> {extension.unit}</p>
				<p>{extension.description}</p>
			</article>
		{/each}
	</section>

	<section class="panel faq-panel" aria-labelledby="faq-title">
		<h2 id="faq-title">Questions fréquentes</h2>
		<div class="faq-list">
			{#each questions as item (item.question)}
				<details>
					<summary>{item.question}</summary>
					<p>{item.answer}</p>
				</details>
			{/each}
		</div>
	</section>
</div>

<style>
	.pricing-page {
		display: grid;
		gap: clamp(2.5rem, 6vw, 5rem);
		width: 100%;
		min-width: 0;
		color: #f8fafc;
	}

	.plans,
	.panel,
	.extension-card {
		min-width: 0;
		border: 1px solid rgb(255 255 255 / 8%);
		border-radius: 1.5rem;
		background: rgb(15 23 42 / 42%);
		backdrop-filter: blur(1rem);
	}

	.plans {
		padding: clamp(1.25rem, 4vw, 2rem);
	}

	.section-heading {
		max-width: 42rem;
		margin: 0 auto clamp(2rem, 5vw, 3.5rem);
		text-align: center;
	}

	.eyebrow {
		display: inline-flex;
		margin: 0 0 1rem;
		padding: 0.4rem 0.85rem;
		border: 1px solid rgb(139 92 246 / 25%);
		border-radius: 999px;
		color: #c4b5fd;
		background: rgb(139 92 246 / 10%);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.section-heading h2 {
		margin: 0;
		font-size: clamp(1.8rem, 4vw, 2.5rem);
		font-weight: 800;
		line-height: 1.15;
	}

	.section-heading > p:last-child,
	.panel-heading p {
		margin: 0.75rem 0 0;
		color: #94a3b8;
		line-height: 1.6;
	}

	.plan-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		max-width: 74rem;
		margin: 0 auto;
	}

	.plan-card {
		position: relative;
		display: flex;
		min-width: 0;
		flex-direction: column;
		padding: 1.5rem;
		border: 1px solid rgb(255 255 255 / 9%);
		border-radius: 1.25rem;
		background: rgb(255 255 255 / 2%);
		transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
	}

	.plan-card:hover {
		transform: translateY(-3px);
	}

	.plan-card--monthly {
		border-color: rgb(139 92 246 / 45%);
		background: linear-gradient(180deg, rgb(139 92 246 / 10%), rgb(15 23 42 / 35%));
	}

	.plan-card--yearly {
		border-color: rgb(16 185 129 / 30%);
	}

	.plan-card--lifetime {
		border-color: rgb(245 158 11 / 30%);
	}

	.plan-badge {
		position: absolute;
		top: -0.75rem;
		left: 50%;
		max-width: calc(100% - 1.5rem);
		padding: 0.3rem 0.75rem;
		transform: translateX(-50%);
		border-radius: 999px;
		color: #fff;
		background: linear-gradient(110deg, #7c3aed, #c026d3);
		font-size: 0.65rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-align: center;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.plan-card--yearly .plan-badge {
		background: #059669;
	}

	.plan-card--lifetime .plan-badge {
		background: linear-gradient(110deg, #d97706, #ea580c);
	}

	.plan-title {
		margin: 0.25rem 0 1.25rem;
	}

	.plan-title h3 {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 700;
	}

	.plan-price {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
		margin: 0 0 0.5rem;
	}

	.plan-price strong {
		font-size: clamp(1.65rem, 4vw, 2rem);
		line-height: 1.15;
	}

	.plan-price span,
	.plan-note {
		color: #94a3b8;
		font-size: 0.85rem;
	}

	.plan-note {
		min-height: 1.25rem;
		margin: 0 0 1rem;
		color: #6ee7b7;
	}

	.plan-card--lifetime .plan-note {
		color: #fbbf24;
	}

	.plan-card ul {
		display: grid;
		gap: 0.8rem;
		flex: 1;
		margin: 1rem 0 1.5rem;
		padding: 0;
		color: #cbd5e1;
		font-size: 0.875rem;
		line-height: 1.45;
		list-style: none;
	}

	.plan-card li {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
	}

	.plan-card li span {
		flex: 0 0 auto;
		color: #a78bfa;
		font-weight: 800;
	}

	.plan-card--free li span,
	.plan-card--yearly li span {
		color: #34d399;
	}

	.plan-card--lifetime li span {
		color: #fbbf24;
	}

	.plan-action,
	.comparison-action a {
		display: flex;
		min-height: 2.85rem;
		align-items: center;
		justify-content: center;
		padding: 0.7rem 1rem;
		border: 1px solid #475569;
		border-radius: 0.75rem;
		color: #e2e8f0;
		font-size: 0.875rem;
		font-weight: 700;
		text-align: center;
		text-decoration: none;
		transition: filter 150ms ease, transform 150ms ease;
	}

	.plan-action:hover,
	.comparison-action a:hover {
		filter: brightness(1.15);
		transform: translateY(-1px);
	}

	.plan-card--monthly .plan-action,
	.comparison-action a {
		border-color: transparent;
		color: #fff;
		background: linear-gradient(110deg, #7c3aed, #c026d3);
	}

	.plan-card--yearly .plan-action {
		border-color: transparent;
		color: #fff;
		background: #059669;
	}

	.plan-card--lifetime .plan-action {
		border-color: transparent;
		color: #fff;
		background: linear-gradient(110deg, #d97706, #ea580c);
	}

	.plan-action:focus-visible,
	.comparison-action a:focus-visible {
		outline: 3px solid #c4b5fd;
		outline-offset: 3px;
	}

	.panel {
		overflow: hidden;
	}

	.panel-heading,
	.faq-panel {
		padding: clamp(1.25rem, 4vw, 2rem);
	}

	.panel-heading {
		border-bottom: 1px solid rgb(255 255 255 / 7%);
	}

	.panel-heading h2,
	.faq-panel h2 {
		margin: 0;
		font-size: clamp(1.2rem, 3vw, 1.5rem);
		font-weight: 750;
	}

	.table-scroll {
		max-width: 100%;
		overflow-x: auto;
		overscroll-behavior-inline: contain;
		scrollbar-color: #475569 transparent;
	}

	.table-scroll:focus-visible {
		outline: 2px solid #a78bfa;
		outline-offset: -2px;
	}

	table {
		width: 100%;
		min-width: 38rem;
		border-collapse: collapse;
		font-size: 0.875rem;
	}

	caption {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}

	th,
	td {
		padding: 0.9rem clamp(0.75rem, 2vw, 1.5rem);
		border-bottom: 1px solid rgb(255 255 255 / 6%);
		text-align: left;
	}

	thead th {
		color: #94a3b8;
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	tbody th {
		color: #e2e8f0;
		font-weight: 500;
	}

	td {
		color: #cbd5e1;
		text-align: center;
	}

	.premium-column {
		color: #e9d5ff;
		background: rgb(139 92 246 / 8%);
		text-align: center;
	}

	.included {
		color: #c4b5fd;
		font-weight: 800;
	}

	.not-included {
		color: #64748b;
	}

	.comparison-note {
		margin: 0;
		padding: 1.25rem clamp(1rem, 4vw, 2rem);
		border-top: 1px solid rgb(255 255 255 / 6%);
		color: #94a3b8;
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.comparison-note strong {
		color: #f8fafc;
	}

	.comparison-action {
		display: flex;
		justify-content: center;
		padding: 1.5rem;
		border-top: 1px solid rgb(255 255 255 / 6%);
	}

	.comparison-action a {
		width: min(100%, 20rem);
	}

	.extension-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}

	.extension-card {
		padding: clamp(1.25rem, 4vw, 1.75rem);
		overflow-wrap: anywhere;
	}

	.extension-card h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
	}

	.extension-card p {
		margin: 0.85rem 0 0;
		color: #94a3b8;
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.extension-card .extension-detail {
		margin-top: 0.3rem;
		color: #64748b;
		font-size: 0.75rem;
	}

	.extension-card .extension-price {
		color: #cbd5e1;
	}

	.extension-price strong {
		color: #fff;
		font-size: 1.5rem;
	}

	.faq-list {
		display: grid;
		gap: 0.6rem;
		margin-top: 1.25rem;
	}

	details {
		border: 1px solid rgb(255 255 255 / 8%);
		border-radius: 0.85rem;
		background: rgb(255 255 255 / 2%);
	}

	summary {
		padding: 1rem 1.1rem;
		color: #e2e8f0;
		font-weight: 600;
		line-height: 1.5;
		cursor: pointer;
	}

	summary:focus-visible {
		outline: 2px solid #a78bfa;
		outline-offset: 2px;
	}

	.faq-list details p {
		margin: 0;
		padding: 0 1.1rem 1.1rem;
		color: #94a3b8;
		font-size: 0.9rem;
		line-height: 1.65;
	}

	@media (min-width: 42rem) {
		.plan-grid,
		.extension-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 70rem) {
		.plan-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.extension-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plan-card,
		.plan-action,
		.comparison-action a {
			transition: none;
		}

		.plan-card:hover,
		.plan-action:hover,
		.comparison-action a:hover {
			transform: none;
		}
	}
</style>
