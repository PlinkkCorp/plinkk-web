<script lang="ts">
	import { Button, FormInput, Modal } from '@kotbo/ui';
	import IconPicker from './IconPicker.svelte';

	export let show = false;
	export let icon: any = null;
	export let userEmail = '';
	export let onsave: (data: any) => void = () => {};
	export let onclose: () => void = () => {};

	let showIconPicker = false;
	let iconName = '';
	let url = '';

	$: if (show && icon) {
		iconName = icon.icon || '';
		url = icon.url || '';
	} else if (show && !icon) {
		iconName = '';
		url = '';
	}

	function handleSave() {
		onsave({
			id: icon?.id,
			icon: iconName,
			url: url
		});
		close();
	}

	function close() {
		show = false;
		onclose();
	}

	function handleIconSelect(url: string) {
		iconName = url;
		showIconPicker = false;
	}
</script>

<Modal
	bind:open={show}
	title={icon ? 'Modifier le réseau social' : 'Ajouter un réseau social'}
	size="sm"
	onClose={close}
>
	<div class="space-y-6">
		<!-- ICON SELECTION -->
		<div class="space-y-1.5">
			<span class="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1 block">Icône</span>
			<div class="flex items-center gap-3 min-w-0">
				<div class="size-16 rounded-2xl bg-slate-950 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
					{#if iconName}
						<img 
							src={iconName.startsWith('http') || iconName.startsWith('/') ? iconName : `https://cdn.plinkk.fr/plinkk-image/icons/${iconName}.svg`} 
							alt="Selected icon" 
							class="size-8 object-contain" 
						/>
					{:else}
						<div class="size-8 rounded-full bg-slate-800"></div>
					{/if}
				</div>
				<div class="flex-1 min-w-0 flex flex-col justify-center gap-2">
					<Button variant="secondary" size="sm" onclick={() => showIconPicker = true}>
						{iconName ? 'Changer d\'icône' : 'Choisir une icône'}
					</Button>
					<p class="text-[10px] text-slate-500 text-center">Recommandé: icônes monochromes</p>
				</div>
			</div>
		</div>

		<!-- URL -->
		<div class="space-y-1.5">
			<label for="url" class="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Lien du profil</label>
			<FormInput
				id="url"
				type="text"
				bind:value={url}
				placeholder="https://instagram.com/username"
			/>
		</div>
	</div>

	{#snippet footer()}
		<div class="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 w-full">
			<Button variant="secondary" fullWidth onclick={close}>
				Annuler
			</Button>
			<Button variant="primary" fullWidth disabled={!iconName || !url} onclick={handleSave}>
				Enregistrer
			</Button>
		</div>
	{/snippet}
</Modal>

<IconPicker 
	bind:show={showIconPicker} 
	email={userEmail}
	onselect={handleIconSelect}
	onclose={() => (showIconPicker = false)}
/>
