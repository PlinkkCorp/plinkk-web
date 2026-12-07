<script lang="ts">
	import '../../app.css';
	import { page } from '$app/stores';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import type { LayoutData } from './$types.js';

	export let data: LayoutData;
</script>

<div class="min-h-screen overflow-x-clip bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] selection:bg-[#EFF6FF] selection:text-[#1D4ED8] dark:selection:bg-[#3B82F6]/20 dark:selection:text-[#60A5FA] flex flex-col transition-colors">
	<Header user={data.user} currentPath={$page.url.pathname} />
	<main class="grow min-w-0">
		<slot />
	</main>
	<Footer />
</div>
