<script lang="ts">
	import '../app.css';
	import { page } from '$app/stores';
	import DashboardHeader from '$lib/components/DashboardHeader.svelte';
	import DashboardSidebar from '$lib/components/DashboardSidebar.svelte';
	import { ToastContainer } from '@kotbo/ui';

	export let data;

	const authPrefixes = [
		'/login',
		'/connect',
		'/register',
		'/join',
		'/forgot-password',
		'/reset-password',
		'/auth/forgot-password',
		'/auth/reset-password',
		'/verify',
		'/totp',
		'/onboarding'
	];
	$: user = data.user;
	$: isAuthPage = authPrefixes.some((prefix) => $page.url.pathname.startsWith(prefix));
</script>

<div class="min-h-screen overflow-x-clip bg-[#F7F7F8] dark:bg-[#09090B] font-['Inter',sans-serif] text-[#111113] dark:text-[#FAFAFA] antialiased selection:bg-[#2563EB]/15 dark:selection:bg-[#3B82F6]/25 selection:text-[#111113] dark:selection:text-[#FAFAFA]">
	{#if isAuthPage}
		<slot />
	{:else}
		<DashboardHeader {user} />
		
		<main class="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
			<div class="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
				<DashboardSidebar {user} />
				
				<div class="min-w-0">
					<slot />
				</div>
			</div>
		</main>
	{/if}
	<ToastContainer />
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
		background-color: var(--bg-subtle, #F7F7F8);
		color: var(--text-primary, #111113);
	}
	:global(html.dark body) {
		background-color: #09090B;
		color: #FAFAFA;
	}
	
	:global(.no-scrollbar::-webkit-scrollbar) {
		display: none;
	}
	:global(.no-scrollbar) {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
