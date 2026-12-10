export const packingCategories = [
  "Clothing", "Toiletries", "Accessories", "Electronics", "Documents", "Medication", "Footwear", "Other",
] as const;

export type PackingItem = {
  id: string;
  name: string;
  category: (typeof packingCategories)[number];
  quantity: number;
  notes: string;
  important: boolean;
  packed: boolean;
};

export type PackingTemplate = {
  name: string;
  items: Omit<PackingItem, "id" | "packed">[];
};
