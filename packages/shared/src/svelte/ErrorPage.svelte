<script lang="ts">
	import { Button } from "@kotbo/ui";

	type Props = {
		status: number;
		message?: string;
		homeHref?: string;
	};

	let { status, message, homeHref = "/" }: Props = $props();

	let title = $derived(
		status === 404
			? "Page introuvable"
			: status === 403
				? "Accès refusé"
				: "Une erreur est survenue"
	);
	let description = $derived(
		status === 404
			? "Cette page n'existe pas ou n'est plus à cette adresse."
			: status >= 500
				? "Le serveur ne répond pas comme prévu. Réessayez dans un instant."
				: message || "La page demandée n'est pas disponible."
	);
</script>

<svelte:head>
	<title>{status} | {title} | Plinkk</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="error-page" aria-labelledby="error-title">
	<section class="error-card">
		<p class="error-code">{status}</p>
		<h1 id="error-title">{title}</h1>
		<p class="error-description">{description}</p>
		<Button href={homeHref} variant="primary">Retour à l’accueil</Button>
	</section>
</main>

<style>
	.error-page {
		box-sizing: border-box;
		min-height: 100svh;
		display: grid;
		place-items: center;
		padding: clamp(1rem, 5vw, 3rem);
		color: var(--text-primary, #111113);
		background-color: var(--bg-surface, #F7F7F8);
	}

	.error-card {
		box-sizing: border-box;
		width: min(100%, 34rem);
		padding: clamp(2rem, 6vw, 3.5rem);
		text-align: center;
		border: 1px solid var(--border-default, #E2E2E6);
		border-radius: 0.5rem;
		background-color: var(--bg-surface-elevated, #FFFFFF);
		box-shadow: var(--shadow-card, 0 1px 2px rgba(17, 17, 19, 0.04));
	}

	.error-code {
		margin: 0 0 0.75rem;
		color: var(--accent-text, #1D4ED8);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: clamp(3.75rem, 15vw, 5.5rem);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		line-height: 0.95;
		letter-spacing: -0.04em;
	}

	h1 {
		margin: 0;
		color: var(--text-primary, #111113);
		font-family: var(--font-display, 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
		font-size: clamp(1.35rem, 4vw, 1.75rem);
		font-weight: 700;
		letter-spacing: -0.025em;
	}

	.error-description {
		max-width: 28rem;
		margin: 0.85rem auto 2rem;
		color: var(--text-secondary, #52525B);
		font-size: 0.95rem;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	@media (forced-colors: active) {
		.error-card {
			border: 1px solid CanvasText;
		}
	}
</style>
