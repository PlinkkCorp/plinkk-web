<script lang="ts">
	export let user: any;
	export let onVerify: () => void = () => {};

	$: showBanner = user && user.emailVerified === false;
</script>

{#if showBanner}
	<div class="rounded-lg bg-[#FEF2F2] dark:bg-[#EF4444]/12 border border-[#FECACA] dark:border-[#EF4444]/28 px-4 py-3.5 sm:px-5 relative z-40">
		<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
			<div class="flex items-start sm:items-center gap-3 min-w-0 w-full sm:w-auto">
				<div class="p-2 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#FECACA] dark:border-[#EF4444]/28 rounded-md text-[#B91C1C] dark:text-[#F87171] shrink-0">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
						<line x1="12" y1="9" x2="12" y2="13"></line>
						<line x1="12" y1="17" x2="12.01" y2="17"></line>
					</svg>
				</div>
				<p class="text-sm font-medium text-[#B91C1C] dark:text-[#F87171] min-w-0 break-words">
					Votre adresse email (<strong class="text-[#7F1D1D] dark:text-[#FAFAFA] break-all">{user.email}</strong>) n'a pas encore été vérifiée. Certaines fonctionnalités peuvent être limitées.
				</p>
			</div>
			<button onclick={onVerify} class="w-full sm:w-auto shrink-0 px-4 py-2 rounded-md bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#EF4444] dark:hover:bg-[#DC2626] text-[#FFFFFF] text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
				Vérifier mon compte
			</button>
		</div>
	</div>
{/if}
