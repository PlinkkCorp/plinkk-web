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
		color: #f8fafc;
		background:
			radial-gradient(ellipse at 50% 0%, rgb(139 92 246 / 16%), transparent 58%),
			#0b1020;
	}

	.error-card {
		box-sizing: border-box;
		width: min(100%, 38rem);
		padding: clamp(1.5rem, 6vw, 3.5rem);
		text-align: center;
		border: 1px solid rgb(148 163 184 / 20%);
		border-radius: 1.5rem;
		background: rgb(15 23 42 / 82%);
		box-shadow: 0 1.5rem 5rem rgb(0 0 0 / 28%);
	}

	.error-code {
		margin: 0 0 1rem;
		color: #c4b5fd;
		font-size: clamp(4rem, 20vw, 7rem);
		font-weight: 800;
		line-height: 0.9;
		letter-spacing: -0.07em;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.5rem, 5vw, 2rem);
		font-weight: 700;
	}

	.error-description {
		max-width: 32rem;
		margin: 1rem auto 1.75rem;
		color: #cbd5e1;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}
</style>
