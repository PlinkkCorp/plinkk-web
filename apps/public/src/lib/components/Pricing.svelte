<script lang="ts">
	import PricingPage from "@plinkk/shared/svelte/PricingPage.svelte";

	type Props = {
		dashboardUrl?: string;
	};

	let { dashboardUrl = "https://dash.plinkk.fr" }: Props = $props();
</script>

<PricingPage {dashboardUrl} />
