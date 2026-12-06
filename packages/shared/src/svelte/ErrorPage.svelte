<script lang="ts">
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
			? "La page demandée n'existe pas ou a été déplacée."
			: status >= 500
				? "Le service rencontre un problème. Réessayez dans quelques instants."
				: message || "La page demandée n'est pas disponible."
	);
</script>

<svelte:head>
	<title>{status} — {title} | Plinkk</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="error-page" aria-labelledby="error-title">
	<section class="error-card">
		<p class="error-code">{status}</p>
		<h1 id="error-title">{title}</h1>
		<p class="error-description">{description}</p>
		<a class="home-link" href={homeHref}>Retour à l’accueil</a>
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

	.home-link {
		display: inline-flex;
		min-height: 2.75rem;
		align-items: center;
		justify-content: center;
		padding: 0.7rem 1.25rem;
		border-radius: 0.75rem;
		color: #fff;
		font-weight: 600;
		text-decoration: none;
		background: linear-gradient(110deg, #7c3aed, #c026d3);
		transition: filter 150ms ease, transform 150ms ease;
	}

	.home-link:hover {
		filter: brightness(1.12);
		transform: translateY(-1px);
	}

	.home-link:focus-visible {
		outline: 3px solid #c4b5fd;
		outline-offset: 3px;
	}
</style>
