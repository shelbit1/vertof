export default function WidgetLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-[500px] min-h-[400px] flex flex-col bg-white rounded-xl overflow-hidden">
      {children}
    </div>
  );
}
