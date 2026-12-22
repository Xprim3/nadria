"use client";

import { createPromoPosterFromForm } from "@/app/admin/actions";
import {
  AdminButton,
  AdminCheckbox,
  AdminField,
  AdminInput,
  fileInputClass,
} from "@/components/admin/ui";
import {
  promoPosterSelectionErrors,
  promoUploadProgressLabel,
} from "@/lib/promo-poster-upload";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function AddPromoPosterForm() {
  const router = useRouter();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const files = formData
      .getAll("promo_image")
      .filter((entry): entry is File => entry instanceof File);
    const problems = promoPosterSelectionErrors(files);

    setFormError(null);
    setFileErrors(problems);
    if (problems.length > 0) return;

    submitting.current = true;
    setPending(true);
    setProgress(promoUploadProgressLabel(files.length, files.length));

    try {
      const result = await createPromoPosterFromForm(formData);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      form.reset();
      router.refresh();
    } catch (error) {
      unstable_rethrow(error);
      setFormError(
        error instanceof Error ? error.message : "Could not save posters.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
      setProgress(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <AdminField
        label="Upload posters"
        hint="Images only, up to 10 MB each. Select up to 10. Vertical or square photos work best."
        id="promo-upload"
      >
        <AdminInput
          id="promo-upload"
          className={fileInputClass}
          name="promo_image"
          type="file"
          accept="image/*"
          multiple
          required
          disabled={pending}
        />
      </AdminField>
      <AdminField
        label="Optional link"
        hint="If set, tapping these posters opens the URL in a new tab."
        id="promo-link"
      >
        <AdminInput
          id="promo-link"
          name="link_url"
          type="url"
          placeholder="https://example.com"
          disabled={pending}
        />
      </AdminField>
      {fileErrors.length > 0 ? (
        <ul className="space-y-1" role="alert">
          {fileErrors.map((message, index) => (
            <li
              key={`${message}-${index}`}
              className="text-admin-body text-status-danger-text"
            >
              {message}
            </li>
          ))}
        </ul>
      ) : null}
      {formError ? (
        <p
          className="rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-admin-body text-status-danger-text"
          role="alert"
        >
          {formError}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <AdminCheckbox
          name="is_active"
          label="Active"
          defaultChecked
          disabled={pending}
        />
        <AdminButton
          type="submit"
          variant="primary"
          pending={pending}
          aria-live="polite"
        >
          {pending ? (progress ?? "Uploading…") : "Add posters"}
        </AdminButton>
      </div>
    </form>
  );
}