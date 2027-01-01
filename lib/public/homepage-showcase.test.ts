import assert from "node:assert/strict";
import test from "node:test";
import {
  galleryDishesForHomepage,
  menuCategoryCards,
} from "@/lib/public/homepage-showcase";

test("galleryDishesForHomepage dedupes captions and skips hero assets", () => {
  const dishes = galleryDishesForHomepage([
    {
      id: "1",
      caption: "Pizza Speziale",
      sort_order: 1,
      storage_path: "hero/main.jpg",
      imageUrl: "/hero.jpg",
    },
    {
      id: "2",
      caption: "Pizza Speziale",
      sort_order: 2,
      storage_path: "static/a.jpg",
      imageUrl: "/a.jpg",
    },
    {
      id: "3",
      caption: "Gambas al Aglio",
      sort_order: 3,
      storage_path: "static/b.jpg",
      imageUrl: "/b.jpg",
    },
  ]);

  assert.equal(dishes.length, 2);
  assert.equal(dishes[0]?.title, "Pizza Speziale");
  assert.equal(dishes[1]?.category, "Fisch");
  assert.equal(dishes[0]?.description, null);
});

test("galleryDishesForHomepage attaches menu descriptions by exact name match", () => {
  const dishes = galleryDishesForHomepage(
    [
      {
        id: "1",
        caption: "Pizza Speziale",
        sort_order: 1,
        storage_path: "static/a.jpg",
        imageUrl: "/a.jpg",
      },
    ],
    [
      {
        name: "Pizza Speziale",
        description: "  Tomaten, Mozzarella, Schinken  ",
      },
    ],
  );
  assert.equal(dishes[0]?.description, "Tomaten, Mozzarella, Schinken");
});

test("menuCategoryCards returns six categories linking to menu PDF", () => {
  const cards = menuCategoryCards("/menus/dine-in-menu.pdf");
  assert.equal(cards.length, 6);
  assert.ok(cards.every((c) => c.href === "/menus/dine-in-menu.pdf"));
  assert.equal(cards[0]?.name, "Pizza");
});

test("menuCategoryCards uses dish fallbacks for Antipasti and Fleisch", () => {
  const cards = menuCategoryCards("/menus/dine-in-menu.pdf");
  const antipasti = cards.find((c) => c.name === "Antipasti");
  const fleisch = cards.find((c) => c.name === "Fleisch");
  assert.equal(antipasti?.imageSrc, "/images/menu/carpaccio.jpg");
  assert.equal(fleisch?.imageSrc, "/images/menu/tagliata-manzo.jpg");
});

test("menuCategoryCards prefers gallery dish photos per category", () => {
  const cards = menuCategoryCards("/menus/dine-in-menu.pdf", [
    {
      id: "a",
      caption: "Carpaccio di Manzo",
      sort_order: 1,
      storage_path: "static/carpaccio.jpg",
      imageUrl: "https://example.test/carpaccio.jpg",
    },
    {
      id: "b",
      caption: "Tagliata de Manzo e Rucola",
      sort_order: 2,
      storage_path: "static/tagliata.jpg",
      imageUrl: "https://example.test/tagliata.jpg",
    },
  ]);
  assert.equal(
    cards.find((c) => c.name === "Antipasti")?.imageSrc,
    "https://example.test/carpaccio.jpg",
  );
  assert.equal(
    cards.find((c) => c.name === "Fleisch")?.imageSrc,
    "https://example.test/tagliata.jpg",
  );
});
test("About photos stay separate from carousel dishes, including legacy static images", () => {
  const dishes = galleryDishesForHomepage([
    {id:"about",storage_path:"story/2/room.jpg",caption:"Terrace",sort_order:2,imageUrl:"/room.jpg"},
    {id:"dish",storage_path:"static/old.jpg",caption:"Pizza",sort_order:3,imageUrl:"/pizza.jpg"},
  ]);
  assert.deepEqual(dishes.map(d=>d.title),["Pizza"]);
});
