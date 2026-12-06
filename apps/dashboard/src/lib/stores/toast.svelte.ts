export type ToastType = 'info' | 'success' | 'error' | 'warning';

export interface ToastItem {
	id: string;
	message: string;
	type: ToastType;
}

class ToastStore {
	items = $state<ToastItem[]>([]);

	show(message: string, type: ToastType = 'info', timeout = 3500) {
		const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		this.items = [...this.items, { id, message, type }];
		if (timeout > 0 && typeof window !== 'undefined') {
			setTimeout(() => {
				this.dismiss(id);
			}, timeout);
		}
		return id;
	}

	dismiss(id: string) {
		this.items = this.items.filter((t) => t.id !== id);
	}
}

export const toast = new ToastStore();
