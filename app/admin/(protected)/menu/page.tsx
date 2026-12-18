import { MenuManager } from "@/components/admin/MenuManager";
import { MenuModifiersPanel } from "@/components/admin/MenuModifiersPanel";
import { MenuPdfsPanel } from "@/components/admin/MenuPdfsPanel";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  getCategories,
  getMenuItemModifierMap,
  getMenuItems,
  getModifierGroups,
} from "@/lib/admin/data";

export const metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const [
    categories,
    { items },
    modifierGroups,
    itemModifierMap,
  ] = await Promise.all([
    getCategories(),
    getMenuItems(),
    getModifierGroups(),
    getMenuItemModifierMap(),
  ]);

  const itemModifierGroupIds = Object.fromEntries(itemModifierMap.entries());

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Menu"
        description="Categories, dishes, modifiers, and PDF menus for the public site and /bestellen."
      />
      <MenuManager
        initial={{
          categories,
          items,
          modifierGroups: modifierGroups.map((g) => ({
            id: g.id,
            name: g.name,
          })),
          itemModifierGroupIds,
        }}
        modifiersPanel={
          <MenuModifiersPanel modifierGroups={modifierGroups} />
        }
        pdfsPanel={<MenuPdfsPanel />}
      />
    </div>
  );
}