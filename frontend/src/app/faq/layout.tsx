import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة ومركز المساعدة",
  description:
    "إجابات وافية حول حجز الحصص المباشرة، نظام محفظة الضمان المالي (Escrow)، الفصول الافتراضية الذكية، وتوثيق المعلمين في منصة تاج التعليمية.",
  alternates: {
    canonical: "/faq",
  },
};

export default function FAQLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
