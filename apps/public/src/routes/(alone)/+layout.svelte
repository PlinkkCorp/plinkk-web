<script lang="ts">
	import type { Snippet } from 'svelte';
	import '../../app.css';
	import '../../public/css/styles.css';
	import '../../public/css/button.css';

	let { children }: { children?: Snippet } = $props();
</script>

<div class="content px-3 pb-20">
	{@render children?.()}
</div>
