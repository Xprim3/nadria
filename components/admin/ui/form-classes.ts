const controlBase =
  "w-full rounded-control border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none transition placeholder:text-ink-subtle admin-focus-ring focus:border-admin-accent focus:ring-2 focus:ring-admin-accent/20 sm:py-2 sm:text-admin-body touch-manipulation";

export const inputClass = `${controlBase} min-h-[44px]`;
export const textareaClass = `${controlBase} min-h-[120px] resize-y`;
export const selectClass = `${controlBase} min-h-[44px] appearance-none bg-[length:1.25rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-10`;

export const labelClass = "block text-admin-body font-medium text-ink";

export const selectChevronStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2378716c'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
};

export const fieldErrorClass = "border-status-danger-border focus:border-status-danger-text focus:ring-status-danger-border/30";

export const fileInputClass =
  "file:mr-3 file:min-h-[38px] file:rounded-control file:border file:border-border file:bg-surface-subtle file:px-3 file:py-1.5 file:text-admin-body file:font-medium file:text-ink hover:file:border-border-strong";