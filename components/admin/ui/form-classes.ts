const controlBase =
  "w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-subtle focus:border-admin-accent touch-manipulation";

export const inputClass = `${controlBase} min-h-9`;
export const textareaClass = `${controlBase} min-h-[84px] py-2 resize-y`;
export const selectClass = `${controlBase} min-h-9 appearance-none bg-[length:1.1rem] bg-[position:right_0.6rem_center] bg-no-repeat pr-8`;

export const labelClass = "block text-admin-body font-medium text-ink";

export const selectChevronStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2378716c'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
};

export const fieldErrorClass =
  "border-status-danger-border focus:border-status-danger-text";

export const fileInputClass =
  "file:mr-3 file:min-h-8 file:rounded-lg file:border file:border-border file:bg-surface-subtle file:px-3 file:py-1 file:text-admin-body file:font-medium file:text-ink hover:file:border-border-strong";