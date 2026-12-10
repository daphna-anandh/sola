"use client";

import type { PackingTemplate } from "@/types/packing";

const KEY = "sola.packingTemplates.v1";

export function readTemplates(): PackingTemplate[] {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function writeTemplates(templates: PackingTemplate[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(templates));
  } catch {
    throw new Error("Couldn't save the template. Browser storage may be full or blocked.");
  }
}
