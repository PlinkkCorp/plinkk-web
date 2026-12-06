<script lang="ts">
	import { page } from "$app/state";
	import ErrorPage from "@plinkk/shared/svelte/ErrorPage.svelte";

	let status = $derived(page.status);
	let message = $derived(page.error?.message);
</script>

<ErrorPage {status} {message} />
