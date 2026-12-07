<script lang="ts">
	import { Callout, Button } from '@kotbo/ui';

	export let user: any;
	export let onVerify: () => void = () => {};

	$: showBanner = user && user.emailVerified === false;
</script>

{#if showBanner}
	<Callout variant="danger" class="relative z-40">
		Votre adresse email (<strong class="text-[#7F1D1D] dark:text-[#FAFAFA] break-all">{user.email}</strong>) n'a pas encore été vérifiée. Certaines fonctionnalités peuvent être limitées.
		{#snippet actions()}
			<Button variant="danger" size="sm" onclick={onVerify} class="w-full sm:w-auto whitespace-nowrap">
				Vérifier mon compte
			</Button>
		{/snippet}
	</Callout>
{/if}
