import { MainLayout } from "@/components/layout/MainLayout";

export default function DisclaimerPage() {
  return (
    <MainLayout>
      <div className="py-16 lg:py-24">
        <div className="oxy-container max-w-3xl">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            Disclaimer
          </h1>
          <p className="text-sm text-oxy-muted">
            Last Updated: December 18, 2024
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
