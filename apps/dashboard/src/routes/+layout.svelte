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

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
	<!-- <link rel="stylesheet" href="style.css"> -->
	<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
</svelte:head>

<div class="min-h-screen overflow-x-clip bg-[#0B1020] font-['Inter',sans-serif] text-slate-200 selection:bg-violet-500/30">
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
		background-color: #0B1020;
	}
	
	:global(.no-scrollbar::-webkit-scrollbar) {
		display: none;
	}
	:global(.no-scrollbar) {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
