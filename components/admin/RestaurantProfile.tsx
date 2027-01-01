"use client";
import { createContext, useContext, type ReactNode } from "react";
import {
  restaurantProfile,
  type RestaurantProfile,
} from "@/lib/restaurant-profile";
const Context = createContext(restaurantProfile());
export function RestaurantProvider({
  value,
  children,
}: {
  value: RestaurantProfile;
  children: ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useRestaurantProfile() {
  return useContext(Context);
}
