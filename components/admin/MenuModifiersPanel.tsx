import {
  createModifierGroup,
  createModifierOption,
  deleteModifierGroup,
  deleteModifierOption,
  updateModifierGroup,
  updateModifierOption,
} from "@/app/admin/actions";
import {
  AdminCheckbox,
  AdminEmptyState,
  AdminExpandableRow,
  AdminField,
  AdminInput,
  AdminInsetDividers,
  AdminSection,
  AdminSubmitButton,
  adminFormActions,
  adminFormGrid,
} from "@/components/admin/ui";
import { centsToEuroInput } from "@/lib/admin/euro";
import type { ModifierGroup } from "@/lib/admin/data";

export function MenuModifiersPanel({
  modifierGroups,
}: {
  modifierGroups: ModifierGroup[];
}) {
  return (
    <AdminSection
      title="Extras & options"
      description='For example "Extra toppings", pasta swaps, or sides with a surcharge.'
    >
      <AdminInsetDividers>
        <AdminExpandableRow
          defaultOpen
          summary={
            <p className="font-semibold text-ink">New modifier group</p>
          }
        >
          <form
            action={createModifierGroup}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AdminField label="Group name" id="new-mod-group-name">
              <AdminInput
                id="new-mod-group-name"
                name="name"
                required
                placeholder="Extra toppings"
              />
            </AdminField>
            <AdminField label="Description" id="new-mod-group-desc">
              <AdminInput id="new-mod-group-desc" name="description" />
            </AdminField>
            <AdminField label="Min select" id="new-mod-group-min">
              <AdminInput
                id="new-mod-group-min"
                name="min_select"
                type="number"
                min={0}
                defaultValue={0}
              />
            </AdminField>
            <AdminField label="Max select" id="new-mod-group-max">
              <AdminInput
                id="new-mod-group-max"
                name="max_select"
                type="number"
                min={0}
                defaultValue={1}
              />
            </AdminField>
            <AdminField label="Order" id="new-mod-group-order">
              <AdminInput
                id="new-mod-group-order"
                name="sort_order"
                type="number"
                defaultValue={modifierGroups.length + 1}
              />
            </AdminField>
            <div className="flex flex-col justify-end gap-3 sm:col-span-2 lg:col-span-3">
              <AdminCheckbox name="is_required" label="Required selection" />
              <AdminSubmitButton>Add group</AdminSubmitButton>
            </div>
          </form>
        </AdminExpandableRow>

        {modifierGroups.map((group) => (
          <AdminExpandableRow
            key={group.id}
            summary={
              <div>
                <p className="font-semibold text-ink">{group.name}</p>
                <p className="text-admin-body text-ink-muted">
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
                <AdminField label="Name" id={`mod-name-${group.id}`}>
                  <AdminInput
                    id={`mod-name-${group.id}`}
                    name="name"
                    required
                    defaultValue={group.name}
                  />
                </AdminField>
                <AdminField label="Description" id={`mod-desc-${group.id}`}>
                  <AdminInput
                    id={`mod-desc-${group.id}`}
                    name="description"
                    defaultValue={group.description ?? ""}
                  />
                </AdminField>
                <AdminField label="Min" id={`mod-min-${group.id}`}>
                  <AdminInput
                    id={`mod-min-${group.id}`}
                    name="min_select"
                    type="number"
                    defaultValue={group.min_select}
                  />
                </AdminField>
                <AdminField label="Max" id={`mod-max-${group.id}`}>
                  <AdminInput
                    id={`mod-max-${group.id}`}
                    name="max_select"
                    type="number"
                    defaultValue={group.max_select}
                  />
                </AdminField>
                <AdminField label="Order" id={`mod-order-${group.id}`}>
                  <AdminInput
                    id={`mod-order-${group.id}`}
                    name="sort_order"
                    type="number"
                    defaultValue={group.sort_order}
                  />
                </AdminField>
                <AdminCheckbox
                  name="is_required"
                  label="Required"
                  defaultChecked={group.is_required}
                />
              </div>
              <div className={adminFormActions}>
                <AdminSubmitButton variant="secondary">Save group</AdminSubmitButton>
                <AdminSubmitButton variant="danger" formAction={deleteModifierGroup}>
                  Delete group
                </AdminSubmitButton>
              </div>
            </form>

            <div className="mt-6 border-t border-border pt-4">
              <p className="text-admin-body font-semibold text-ink">Options</p>
              <div className="mt-3 divide-y divide-border">
                {group.options.map((option) => (
                  <AdminExpandableRow
                    key={option.id}
                    className="px-0 sm:px-0"
                    summary={
                      <p className="text-admin-body font-medium text-ink">
                        {option.name}{" "}
                        <span className="tabular-nums text-ink-muted">
                          +{centsToEuroInput(option.price_cents)} €
                        </span>
                      </p>
                    }
                  >
                    <form action={updateModifierOption} className="space-y-4">
                      <input type="hidden" name="id" value={option.id} />
                      <ModifierOptionFields option={option} />
                      <div className={adminFormActions}>
                        <AdminSubmitButton variant="secondary">
                          Save option
                        </AdminSubmitButton>
                        <AdminSubmitButton
                          variant="danger"
                          formAction={deleteModifierOption}
                        >
                          Delete
                        </AdminSubmitButton>
                      </div>
                    </form>
                  </AdminExpandableRow>
                ))}
              </div>
              <div className="border-t border-border pt-4">
                <p className="mb-3 text-admin-body font-medium text-ink-muted">
                  New option
                </p>
                <form action={createModifierOption} className="space-y-4">
                  <input type="hidden" name="group_id" value={group.id} />
                  <ModifierNewOptionFields
                    groupId={group.id}
                    optionCount={group.options.length}
                  />
                  <AdminSubmitButton>Add option</AdminSubmitButton>
                </form>
              </div>
            </div>
          </AdminExpandableRow>
        ))}
      </AdminInsetDividers>
      {modifierGroups.length === 0 ? (
        <div className="mt-4">
          <AdminEmptyState
            title="No modifier groups yet"
            description="Create groups, then assign them to menu items."
          />
        </div>
      ) : null}
    </AdminSection>
  );
}

function ModifierOptionFields({
  option,
}: {
  option: ModifierGroup["options"][number];
}) {
  return (
    <div className={adminFormGrid}>
      <AdminField label="Option" id={`opt-name-${option.id}`}>
        <AdminInput
          id={`opt-name-${option.id}`}
          name="name"
          required
          defaultValue={option.name}
        />
      </AdminField>
      <AdminField label="Extra price (EUR)" id={`opt-price-${option.id}`}>
        <AdminInput
          id={`opt-price-${option.id}`}
          name="price"
          defaultValue={centsToEuroInput(option.price_cents)}
        />
      </AdminField>
      <AdminField label="Order" id={`opt-order-${option.id}`}>
        <AdminInput
          id={`opt-order-${option.id}`}
          name="sort_order"
          type="number"
          defaultValue={option.sort_order}
        />
      </AdminField>
      <AdminCheckbox
        name="is_available"
        label="Available"
        defaultChecked={option.is_available}
      />
    </div>
  );
}

function ModifierNewOptionFields({
  groupId,
  optionCount,
}: {
  groupId: string;
  optionCount: number;
}) {
  return (
    <div className={adminFormGrid}>
      <AdminField label="Name" id={`opt-new-name-${groupId}`}>
        <AdminInput id={`opt-new-name-${groupId}`} name="name" required />
      </AdminField>
      <AdminField label="Extra price (EUR)" id={`opt-new-price-${groupId}`}>
        <AdminInput
          id={`opt-new-price-${groupId}`}
          name="price"
          defaultValue="0.00"
        />
      </AdminField>
      <AdminField label="Order" id={`opt-new-order-${groupId}`}>
        <AdminInput
          id={`opt-new-order-${groupId}`}
          name="sort_order"
          type="number"
          defaultValue={optionCount + 1}
        />
      </AdminField>
      <AdminCheckbox name="is_available" label="Available" defaultChecked />
    </div>
  );
}