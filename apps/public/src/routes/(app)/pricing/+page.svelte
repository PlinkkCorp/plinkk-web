<script lang="ts">
	import Head from '$lib/components/Head.svelte';
	import PricingPage from '@plinkk/shared/svelte/PricingPage.svelte';
	import { env } from "$env/dynamic/public";
	const dashboardUrl = env.PUBLIC_DASHBOARD_URL || "https://dash.plinkk.fr";
</script>

<Head 
	title="Tarifs" 
	description="Comparez les offres Plinkk : un plan gratuit pour démarrer et les formules Premium."
/>

<main class="max-w-7xl mx-auto px-4 py-16 sm:py-24 sm:px-6 lg:px-8">
	<PricingPage {dashboardUrl} />
</main>
