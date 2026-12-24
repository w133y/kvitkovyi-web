import { redirect } from "next/navigation";
import { WIKI_SECTIONS } from "@/components/wiki/sections/markup";

export default function WikiIndexPage() {
  redirect(`/wiki/${WIKI_SECTIONS[0].slug}`);
}
