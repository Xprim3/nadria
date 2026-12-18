import {
  createModifierGroup,
  createModifierOption,
  deleteModifierGroup,
  deleteModifierOption,
  updateModifierGroup,
  updateModifierOption,
} from "@/app/admin/actions";
import {
  AdminExpandableRow,
  AdminInsetDividers,
  AdminPanel,
  EmptyState,
  Field,
  adminFormActions,
  adminFormGrid,
  inputClass,
} from "@/components/admin/AdminUi";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { centsToEuroInput } from "@/lib/admin/euro";
import type { ModifierGroup } from "@/lib/admin/data";

export function MenuModifiersPanel({
  modifierGroups,
}: {
  modifierGroups: ModifierGroup[];
}) {
  return (
    <AdminPanel
      title="Extras & options"
      description='For example "Extra toppings", pasta swaps, or sides with a surcharge.'
    >
      <AdminInsetDividers>
        <AdminExpandableRow
          defaultOpen
          summary={
            <p className="font-semibold text-[#1c1917]">New modifier group</p>
          }
        >
          <form
            action={createModifierGroup}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Field label="Group name">
              <input
                className={inputClass}
                name="name"
                required
                placeholder="Extra toppings"
              />
            </Field>
            <Field label="Description">
              <input className={inputClass} name="description" />
            </Field>
            <Field label="Min select">
              <input
                className={inputClass}
                name="min_select"
                type="number"
                min={0}
                defaultValue={0}
              />
            </Field>
            <Field label="Max select">
              <input
                className={inputClass}
                name="max_select"
                type="number"
                min={0}
                defaultValue={1}
              />
            </Field>
            <Field label="Order">
              <input
                className={inputClass}
                name="sort_order"
                type="number"
                defaultValue={modifierGroups.length + 1}
              />
            </Field>
            <div className="flex flex-col justify-end gap-3 sm:col-span-2 lg:col-span-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                <input name="is_required" type="checkbox" />
                Required selection
              </label>
              <SubmitButton>Add group</SubmitButton>
            </div>
          </form>
        </AdminExpandableRow>

        {modifierGroups.map((group) => (
          <AdminExpandableRow
            key={group.id}
            summary={
              <div>
                <p className="font-semibold text-[#1c1917]">{group.name}</p>
                <p className="text-sm text-[#57534e]">
                  {group.options.length} option
                  {group.options.length === 1 ? "" : "s"}
                  {group.is_required ? " · Required" : ""}
                </p>
              </div>
            }
          >
            <form action={updateModifierGroup} className="space-y-4">
              <input type="hidden" name="id" value={group.id} />
              <div className={adminFormGrid}>
                <Field label="Name">
                  <input
                    className={inputClass}
                    name="name"
                    required
                    defaultValue={group.name}
                  />
                </Field>
                <Field label="Description">
                  <input
                    className={inputClass}
                    name="description"
                    defaultValue={group.description ?? ""}
                  />
                </Field>
                <Field label="Min">
                  <input
                    className={inputClass}
                    name="min_select"
                    type="number"
                    defaultValue={group.min_select}
                  />
                </Field>
                <Field label="Max">
                  <input
                    className={inputClass}
                    name="max_select"
                    type="number"
                    defaultValue={group.max_select}
                  />
                </Field>
                <Field label="Order">
                  <input
                    className={inputClass}
                    name="sort_order"
                    type="number"
                    defaultValue={group.sort_order}
                  />
                </Field>
                <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
                  <input
                    name="is_required"
                    type="checkbox"
                    defaultChecked={group.is_required}
                  />
                  Required
                </label>
              </div>
              <div className={adminFormActions}>
                <SubmitButton variant="secondary">Save group</SubmitButton>
                <SubmitButton variant="danger" formAction={deleteModifierGroup}>
                  Delete group
                </SubmitButton>
              </div>
            </form>

            <div className="mt-6 border-t border-[#e7e5e4] pt-4">
              <p className="text-sm font-semibold text-[#1c1917]">Options</p>
              <div className="mt-3 divide-y divide-[#e7e5e4]">
                {group.options.map((option) => (
                  <AdminExpandableRow
                    key={option.id}
                    className="px-0 sm:px-0"
                    summary={
                      <p className="text-sm font-medium text-[#1c1917]">
                        {option.name}{" "}
                        <span className="tabular-nums text-[#57534e]">
                          +{centsToEuroInput(option.price_cents)} €
                        </span>
                      </p>
                    }
                  >
                    <form action={updateModifierOption} className="space-y-4">
                      <input type="hidden" name="id" value={option.id} />
                      <ModifierOptionFields option={option} />
                      <div className={adminFormActions}>
                        <SubmitButton variant="secondary">Save option</SubmitButton>
                        <SubmitButton
                          variant="danger"
                          formAction={deleteModifierOption}
                        >
                          Delete
                        </SubmitButton>
                      </div>
                    </form>
                  </AdminExpandableRow>
                ))}
              </div>
              <div className="border-t border-[#e7e5e4] pt-4">
                <p className="mb-3 text-sm font-medium text-[#57534e]">
                  New option
                </p>
                <form action={createModifierOption} className="space-y-4">
                  <input type="hidden" name="group_id" value={group.id} />
                  <ModifierNewOptionFields optionCount={group.options.length} />
                  <SubmitButton>Add option</SubmitButton>
                </form>
              </div>
            </div>
          </AdminExpandableRow>
        ))}
      </AdminInsetDividers>
      {modifierGroups.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No modifier groups yet"
            description="Create groups, then assign them to menu items."
          />
        </div>
      ) : null}
    </AdminPanel>
  );
}

function ModifierOptionFields({
  option,
}: {
  option: ModifierGroup["options"][number];
}) {
  return (
    <div className={adminFormGrid}>
      <Field label="Option">
        <input
          className={inputClass}
          name="name"
          required
          defaultValue={option.name}
        />
      </Field>
      <Field label="Extra price (EUR)">
        <input
          className={inputClass}
          name="price"
          defaultValue={centsToEuroInput(option.price_cents)}
        />
      </Field>
      <Field label="Order">
        <input
          className={inputClass}
          name="sort_order"
          type="number"
          defaultValue={option.sort_order}
        />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
        <input
          name="is_available"
          type="checkbox"
          defaultChecked={option.is_available}
        />
        Available
      </label>
    </div>
  );
}

function ModifierNewOptionFields({ optionCount }: { optionCount: number }) {
  return (
    <div className={adminFormGrid}>
      <Field label="Name">
        <input className={inputClass} name="name" required />
      </Field>
      <Field label="Extra price (EUR)">
        <input className={inputClass} name="price" defaultValue="0.00" />
      </Field>
      <Field label="Order">
        <input
          className={inputClass}
          name="sort_order"
          type="number"
          defaultValue={optionCount + 1}
        />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#57534e]">
        <input name="is_available" type="checkbox" defaultChecked />
        Available
      </label>
    </div>
  );
}