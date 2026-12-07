import { toast as kotboToast, type ToastType } from '@kotbo/ui';

export type { ToastType };

export const toast = {
	get items() {
		return kotboToast.toasts;
	},
	show(message: string, type: ToastType = 'info', timeout = 3500) {
		kotboToast.add(message, type, timeout);
	},
	add: kotboToast.add.bind(kotboToast),
	success: kotboToast.success.bind(kotboToast),
	error: kotboToast.error.bind(kotboToast),
	info: kotboToast.info.bind(kotboToast),
	warning: kotboToast.warning.bind(kotboToast),
	remove: kotboToast.remove.bind(kotboToast),
	dismiss: kotboToast.remove.bind(kotboToast),
	undoable: kotboToast.undoable.bind(kotboToast)
};
