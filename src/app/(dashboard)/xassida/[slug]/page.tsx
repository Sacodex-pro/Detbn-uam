import { redirect } from "next/navigation";

export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export default async function XassidaSlugRedirect({ params }: Props) {
  const { slug } = await params;
  redirect(`/apprentissage/${slug}`);
}
