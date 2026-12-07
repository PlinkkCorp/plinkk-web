<script lang="ts">
	import { Button } from "@kotbo/ui";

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
			note: "4,16 €/mois, 2 mois offerts",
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
			features: ["Tout inclus à vie", "Futures fonctionnalités", "Aucun renouvellement"]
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
			description: "Gérez plusieurs projets ou marques avec des pages supplémentaires."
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
			description: "Générez des QR codes personnalisés pour vos cartes et affiches."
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
				"Nous conservons vos pages et redirections existantes. Vous ne pourrez plus en créer de nouvelles tant que vous dépassez les limites du plan gratuit."
		},
		{
			question: "Quels moyens de paiement acceptez-vous ?",
			answer: "Nous acceptons les cartes bancaires (Visa, Mastercard) et PayPal. Chaque transaction passe par un paiement chiffré."
		}
	];
</script>

<div class="pricing-page">
	<section class="plans" id="plans" aria-labelledby="plans-title">
		<header class="section-heading">
			<p class="eyebrow">Tarifs</p>
			<h2 id="plans-title">Choisissez votre formule</h2>
			<p>Un plan gratuit pour démarrer, des formules Premium selon vos besoins.</p>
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
					<Button
						href={`${dashboardBase}${plan.tone === "free" ? "/login#signup" : "/premium/configure"}`}
						variant={plan.tone === "monthly" ? "primary" : "secondary"}
						fullWidth
					>
						{plan.tone === "free" ? "Commencer" : "Choisir ce plan"}
					</Button>
				</article>
			{/each}
		</div>
	</section>

	<section class="panel comparison-panel" aria-labelledby="comparison-title">
		<header class="panel-heading">
			<h2 id="comparison-title">Comparaison détaillée</h2>
			<p>Comparez les limites et options des deux offres.</p>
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
									<span class="numeric-cell">{row.free}</span>
								{/if}
							</td>
							<td class="premium-column">
								{#if row.premium === "yes"}
									<span class="included" aria-label="Inclus">✓</span>
								{:else}
									<span class="numeric-cell">{row.premium}</span>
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
			<Button href={`${dashboardBase}/premium/configure`} variant="primary">
				Débloquer le Premium
			</Button>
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
		gap: clamp(2rem, 5vw, 3.5rem);
		width: 100%;
		min-width: 0;
		color: var(--text-primary, #111113);
	}

	.plans {
		min-width: 0;
		padding: clamp(1.5rem, 4vw, 2.5rem);
		border: 1px solid var(--border-subtle, #ECECEF);
		border-radius: 0.5rem;
		background-color: var(--bg-surface, #F7F7F8);
	}

	.panel,
	.extension-card {
		min-width: 0;
		border: 1px solid var(--border-default, #E2E2E6);
		border-radius: 0.5rem;
		background-color: var(--bg-surface-elevated, #FFFFFF);
		box-shadow: var(--shadow-card, 0 1px 2px rgba(17, 17, 19, 0.04));
	}

	.section-heading {
		max-width: 40rem;
		margin: 0 auto clamp(2rem, 5vw, 3rem);
		text-align: center;
	}

	.eyebrow {
		margin: 0 0 0.5rem;
		color: var(--accent-text, #1D4ED8);
		font-size: 0.875rem;
		font-weight: 600;
	}

	.section-heading h2 {
		margin: 0;
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: clamp(1.85rem, 4vw, 2.5rem);
		font-weight: 700;
		line-height: 1.12;
		letter-spacing: -0.025em;
	}

	.section-heading > p:last-child,
	.panel-heading p {
		margin: 0.75rem 0 0;
		color: var(--text-secondary, #52525B);
		font-size: 0.95rem;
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
		border: 1px solid var(--border-default, #E2E2E6);
		border-radius: 0.5rem;
		background-color: var(--bg-surface-elevated, #FFFFFF);
		box-shadow: var(--shadow-card, 0 1px 2px rgba(17, 17, 19, 0.04));
	}

	@media (prefers-reduced-motion: no-preference) {
		.plan-card {
			transition: border-color 180ms ease, box-shadow 180ms ease;
		}
	}

	.plan-card:hover {
		border-color: var(--border-strong, #D4D4D8);
	}

	.plan-card--monthly {
		border: 1.5px solid var(--accent, #2563EB);
		box-shadow: 0 4px 16px rgba(37, 99, 235, 0.10);
	}

	.plan-card--monthly:hover {
		border-color: var(--accent-hover, #1D4ED8);
	}

	.plan-badge {
		position: absolute;
		top: -0.7rem;
		left: 1.5rem;
		max-width: calc(100% - 3rem);
		padding: 0.2rem 0.6rem;
		border-radius: 0.375rem;
		color: var(--on-accent, #FFFFFF);
		background-color: var(--accent, #2563EB);
		font-size: 0.75rem;
		font-weight: 600;
		white-space: nowrap;
	}

	.plan-card--yearly .plan-badge {
		color: var(--success-text, #15803D);
		background-color: var(--success-soft, #F0FDF4);
		border: 1px solid var(--success-border, #BBF7D0);
	}

	.plan-card--lifetime .plan-badge {
		color: var(--warning-text, #B45309);
		background-color: var(--warning-soft, #FFFBEB);
		border: 1px solid var(--warning-border, #FDE68A);
	}

	.plan-title {
		margin: 0.35rem 0 1rem;
	}

	.plan-title h3 {
		margin: 0;
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: 1.05rem;
		font-weight: 700;
		letter-spacing: -0.015em;
	}

	.plan-price {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem;
		margin: 0 0 0.5rem;
	}

	.plan-price strong {
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: clamp(1.75rem, 3.5vw, 2.1rem);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.03em;
		line-height: 1.1;
	}

	.plan-price span {
		color: var(--text-muted, #71717A);
		font-size: 0.85rem;
	}

	.plan-note {
		min-height: 1.25rem;
		margin: 0 0 0.75rem;
		color: var(--success-text, #15803D);
		font-size: 0.82rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.plan-card--lifetime .plan-note {
		color: var(--warning-text, #B45309);
	}

	.plan-card ul {
		display: grid;
		gap: 0.7rem;
		flex: 1;
		margin: 1rem 0 1.5rem;
		padding: 1rem 0 0;
		border-top: 1px solid var(--border-subtle, #ECECEF);
		color: var(--text-secondary, #52525B);
		font-size: 0.875rem;
		line-height: 1.45;
		list-style: none;
	}

	.plan-card li {
		display: flex;
		gap: 0.55rem;
		align-items: flex-start;
	}

	.plan-card li span {
		flex: 0 0 auto;
		color: var(--text-muted, #71717A);
		font-weight: 600;
	}

	.plan-card--monthly li span {
		color: var(--accent-text, #1D4ED8);
	}

	.plan-card--yearly li span {
		color: var(--success-text, #15803D);
	}

	.plan-card--lifetime li span {
		color: var(--warning-text, #B45309);
	}

	.panel {
		overflow: hidden;
	}

	.panel-heading,
	.faq-panel {
		padding: clamp(1.25rem, 4vw, 2rem);
	}

	.panel-heading {
		border-bottom: 1px solid var(--border-subtle, #ECECEF);
	}

	.panel-heading h2,
	.faq-panel h2 {
		margin: 0;
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: clamp(1.35rem, 3vw, 1.65rem);
		font-weight: 700;
		letter-spacing: -0.025em;
	}

	.table-scroll {
		max-width: 100%;
		overflow-x: auto;
		overscroll-behavior-inline: contain;
		scrollbar-color: var(--border-strong, #D4D4D8) transparent;
	}

	.table-scroll:focus-visible {
		outline: 2px solid var(--accent, #2563EB);
		outline-offset: -2px;
	}

	table {
		width: 100%;
		min-width: 36rem;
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
		padding: 0.85rem clamp(0.75rem, 2vw, 1.5rem);
		border-bottom: 1px solid var(--border-subtle, #ECECEF);
		text-align: left;
	}

	thead th {
		background-color: var(--bg-surface, #F7F7F8);
		color: var(--text-secondary, #52525B);
		font-size: 0.8rem;
		font-weight: 600;
	}

	tbody th {
		color: var(--text-primary, #111113);
		font-weight: 500;
	}

	td {
		color: var(--text-secondary, #52525B);
		text-align: center;
	}

	.numeric-cell {
		font-variant-numeric: tabular-nums;
	}

	.premium-column {
		color: var(--text-primary, #111113);
		background-color: var(--accent-soft, #EFF6FF);
		text-align: center;
	}

	thead .premium-column {
		color: var(--accent-text, #1D4ED8);
		background-color: var(--accent-soft, #EFF6FF);
	}

	.included {
		color: var(--accent-text, #1D4ED8);
		font-weight: 700;
	}

	.not-included {
		color: var(--text-muted, #71717A);
	}

	.comparison-note {
		margin: 0;
		padding: 1.25rem clamp(1rem, 4vw, 2rem);
		border-top: 1px solid var(--border-subtle, #ECECEF);
		color: var(--text-secondary, #52525B);
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.comparison-note strong {
		color: var(--text-primary, #111113);
	}

	.comparison-action {
		display: flex;
		justify-content: center;
		padding: 1.5rem;
		border-top: 1px solid var(--border-subtle, #ECECEF);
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
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: -0.015em;
	}

	.extension-card p {
		margin: 0.75rem 0 0;
		color: var(--text-secondary, #52525B);
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.extension-card .extension-detail {
		margin-top: 0.25rem;
		color: var(--text-muted, #71717A);
		font-size: 0.8rem;
	}

	.extension-card .extension-price {
		color: var(--text-secondary, #52525B);
	}

	.extension-price strong {
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: 1.5rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.025em;
	}

	.faq-list {
		display: grid;
		gap: 0.65rem;
		margin-top: 1.25rem;
	}

	details {
		border: 1px solid var(--border-default, #E2E2E6);
		border-radius: 0.5rem;
		background-color: var(--bg-surface, #F7F7F8);
	}

	summary {
		padding: 1rem 1.15rem;
		color: var(--text-primary, #111113);
		font-weight: 500;
		line-height: 1.5;
		cursor: pointer;
	}

	summary:focus-visible {
		outline: 2px solid var(--accent, #2563EB);
		outline-offset: 2px;
	}

	.faq-list details p {
		margin: 0;
		padding: 0 1.15rem 1.15rem;
		color: var(--text-secondary, #52525B);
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

	@media (forced-colors: active) {
		.plans,
		.panel,
		.extension-card,
		.plan-card,
		details {
			border: 1px solid CanvasText;
		}

		.plan-card--monthly {
			border: 2px solid Highlight;
		}

		.table-scroll:focus-visible,
		summary:focus-visible {
			outline: 2px solid Highlight;
		}
	}
</style>
